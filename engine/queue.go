package main

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/anacrolix/torrent"
	"github.com/anacrolix/torrent/metainfo"
)

// Как часто планировщик пересчитывает раздачи без событий: докачанный выбор
// освобождает место в очереди, а раздача без потоков перестаёт быть нужной
const scheduleInterval = time.Second

// Отданное за всё время пишется в сессию не чаще раза в минуту
const uploadedFlushEvery = 60

// Минимум при равном делении, даже если общий предел мал
const minConnsShare = 2

// Что планировщик уже применил к раздаче. Ключ — сама раздача, а не hash:
// переоткрытая раздача (перенос) начинает с приоритетов по умолчанию
type applied struct {
	files  string
	upload bool
	conns  int
}

// Отданное раздачей к моменту последней записи в сессию
type uploadMark struct {
	t       *torrent.Torrent
	counter int64
}

type scheduler struct {
	// Пересчёты идут по одному: иначе устаревший набор перезаписал бы свежий
	mu      sync.Mutex
	applied map[*torrent.Torrent]applied

	stateMu sync.Mutex
	queued  map[metainfo.Hash]bool
	high    map[metainfo.Hash][]int
	marks   map[metainfo.Hash]uploadMark

	kick chan struct{}
}

func newScheduler() *scheduler {
	return &scheduler{
		applied: map[*torrent.Torrent]applied{},
		queued:  map[metainfo.Hash]bool{},
		high:    map[metainfo.Hash][]int{},
		marks:   map[metainfo.Hash]uploadMark{},
		kick:    make(chan struct{}, 1),
	}
}

// Пересчитать в фоне: колбэки лимитов и окон не должны ждать клиента
func (s *scheduler) poke() {
	select {
	case s.kick <- struct{}{}:
	default:
	}
}

func (s *scheduler) isQueued(hash metainfo.Hash) bool {
	s.stateMu.Lock()
	defer s.stateMu.Unlock()

	return s.queued[hash]
}

func (s *scheduler) highOf(hash metainfo.Hash) []int {
	s.stateMu.Lock()
	defer s.stateMu.Unlock()

	return s.high[hash]
}

// Выбор применён мимо планировщика (пауза): следующий пересчёт применит его заново
func (s *scheduler) forget(t *torrent.Torrent) {
	s.mu.Lock()
	defer s.mu.Unlock()

	delete(s.applied, t)
}

func filesKey(files []int) string {
	if len(files) == 0 {
		return ""
	}

	return strings.Trim(fmt.Sprint(files), "[]")
}

type connPriority uint8

const (
	connBackground connPriority = iota
	connDownload
	connStream
)

// Поток получает полный предел. Закачки делят остаток, оставляя фону
// хотя бы по одному соединению. Фон поровну делит то, что осталось.
func connCaps(perTorrent, total int, priorities []connPriority) []int {
	shares := [...]int{connBackground: perTorrent, connDownload: perTorrent, connStream: perTorrent}
	if total > 0 {
		var counts [len(shares)]int
		for _, priority := range priorities {
			counts[priority]++
		}

		downloads, background := counts[connDownload], counts[connBackground]
		floor := min(minConnsShare, perTorrent)
		available := total - counts[connStream]*perTorrent
		// При тесном лимите сохраняем прежний общий запас на минимальные доли.
		remaining := max(available, (downloads+background)*floor)
		if downloads > 0 {
			downloadCap := max(floor, available/downloads)
			shares[connDownload] = min(perTorrent, downloadCap, (remaining-background)/downloads)
			remaining -= shares[connDownload] * downloads
		}
		if background > 0 {
			shares[connBackground] = min(shares[connDownload], remaining/background)
		}
	}

	caps := make([]int, len(priorities))
	for index, priority := range priorities {
		caps[index] = shares[priority]
	}

	return caps
}

type planned struct {
	t        *torrent.Torrent
	saved    savedTorrent
	complete bool
}

// Приоритет файла, в отличие от DownloadAll, подчиняется очереди и паузе.
func effectiveSelection(t *torrent.Torrent, saved savedTorrent, selected []int) (files, low []int) {
	if !saved.Private {
		return selected, saved.Low
	}
	files = append([]int(nil), selected...)
	low = append([]int(nil), saved.Low...)
	wanted := make(map[int]bool, len(selected))
	for _, index := range selected {
		wanted[index] = true
	}
	for index := range t.Files() {
		if !wanted[index] {
			files = append(files, index)
			low = append(low, index)
		}
	}
	return
}

func selectionComplete(t *torrent.Torrent, selected []int) bool {
	files := t.Files()

	for _, index := range selected {
		if index < len(files) && files[index].BytesCompleted() < files[index].Length() {
			return false
		}
	}

	return true
}

// Что из выбора качается первым: недокачанные файлы из `first`, а без них —
// первый недокачанный среднего уровня, затем низкого, по порядку выбора
// (сервер присылает выбор по порядку серий). При одном приоритете библиотека берёт редкие куски первыми по всем
// файлам сразу, и серии сезона докачивались бы почти одновременно. Кусков
// первого файла ни у кого нет — библиотека запрашивает остальные, закачка не встаёт
func highFiles(t *torrent.Torrent, selected, first, low []int) []int {
	files := t.Files()
	undone := func(index int) bool {
		return index >= 0 && index < len(files) && files[index].BytesCompleted() < files[index].Length()
	}

	var high []int
	for _, index := range first {
		if slices.Contains(selected, index) && undone(index) {
			high = append(high, index)
		}
	}
	if len(high) > 0 {
		return high
	}

	for _, index := range selected {
		if !slices.Contains(low, index) && undone(index) {
			return []int{index}
		}
	}

	for _, index := range selected {
		if undone(index) {
			return []int{index}
		}
	}

	return nil
}

// Что из выбора качается сейчас, кому разрешена отдача и сколько соединений
// у раздачи. Раздачи на паузе не трогаем: их приоритеты расставляет
// `setPaused` (см. обход паники библиотеки там)
func (a *api) reschedule() {
	a.maintenance.mu.Lock()
	defer a.maintenance.mu.Unlock()
	a.sched.mu.Lock()
	defer a.sched.mu.Unlock()

	settings := a.limits.current()
	held := a.limits.isHeld()
	live := map[*torrent.Torrent]bool{}

	var managed []planned
	var waiting []planned
	var connected []*torrent.Torrent

	for _, t := range a.client.Torrents() {
		if t.Info() == nil {
			continue
		}

		live[t] = true
		hash := t.InfoHash()

		if a.isMoving(hash) || a.maintenance.blocked(hash.HexString(), nil) {
			continue
		}

		saved, known := a.session.lookup(hash)
		if known && saved.paused() {
			continue
		}

		connected = append(connected, t)

		if !known {
			continue
		}

		complete := selectionComplete(t, saved.Selected)
		if saved.Private {
			complete = t.Complete().Bool()
		}
		item := planned{t: t, saved: saved, complete: complete}
		managed = append(managed, item)

		if !item.complete {
			waiting = append(waiting, item)
		}
	}

	slices.SortStableFunc(waiting, func(x, y planned) int {
		if x.saved.QueuedAt != y.saved.QueuedAt {
			return int(x.saved.QueuedAt - y.saved.QueuedAt)
		}

		return strings.Compare(x.t.InfoHash().HexString(), y.t.InfoHash().HexString())
	})

	queued := map[metainfo.Hash]bool{}
	highs := map[metainfo.Hash][]int{}
	downloading := map[metainfo.Hash]bool{}
	for index, item := range waiting {
		hash := item.t.InfoHash()
		if settings.ActiveDownloads > 0 && index >= settings.ActiveDownloads {
			queued[hash] = true
		} else {
			// Короткая пауза привратника не должна сбрасывать соединения.
			downloading[hash] = true
		}
	}

	for _, item := range managed {
		hash := item.t.InfoHash()
		state, seen := a.sched.applied[item.t]

		files, low := effectiveSelection(item.t, item.saved, item.saved.Selected)
		if !item.complete && (queued[hash] || held) {
			files = nil
		}

		var high []int
		if len(files) > 0 && !item.complete {
			high = highFiles(item.t, files, item.saved.First, low)
			highs[hash] = high
		}

		if key := filesKey(files) + "/" + filesKey(high) + "/" + filesKey(low); key != state.files || !seen {
			if err := setFiles(item.t, files, high, low); err != nil {
				a.logger.Warn("schedule files", "infoHash", hash.HexString(), "err", err)
			}
			state.files = key
		}

		// Пока раздача качает выбор или её смотрят, отдача нужна всегда: без
		// неё пиры душат закачку. Правило раздачи — про то, что потом
		upload := item.saved.Seed == nil || *item.saved.Seed || !item.complete || a.windows.streaming(hash)
		if upload != state.upload || !seen {
			if upload {
				item.t.AllowDataUpload()
			} else {
				item.t.DisallowDataUpload()
			}
			state.upload = upload
		}

		a.sched.applied[item.t] = state
	}

	priorities := make([]connPriority, len(connected))
	for index, t := range connected {
		hash := t.InfoHash()
		switch {
		case a.windows.streamConnActive(hash):
			priorities[index] = connStream
		case downloading[hash]:
			priorities[index] = connDownload
		}
	}

	for index, limit := range connCaps(settings.ConnsPerTorrent, settings.ConnsTotal, priorities) {
		t := connected[index]
		state := a.sched.applied[t]
		if state.conns != limit {
			t.SetMaxEstablishedConns(limit)
			state.conns = limit
		}
		a.sched.applied[t] = state
	}

	for t := range a.sched.applied {
		if !live[t] {
			delete(a.sched.applied, t)
		}
	}

	a.sched.stateMu.Lock()
	a.sched.queued = queued
	a.sched.high = highs
	a.sched.stateMu.Unlock()
}

// Отдано за всё время: записанное в сессию и счётчик раздачи с тех пор
func (a *api) uploadedOf(t *torrent.Torrent, saved savedTorrent) int64 {
	stats := t.Stats()
	counter := stats.BytesWrittenData.Int64()

	a.sched.stateMu.Lock()
	mark, ok := a.sched.marks[t.InfoHash()]
	a.sched.stateMu.Unlock()

	if ok && mark.t == t {
		counter -= mark.counter
	}

	return saved.Uploaded + counter
}

// Дописывает в сессию отданное с прошлой записи. Перед `Drop` и при
// остановке: счётчик раздачи живёт, пока она в клиенте
func (a *api) flushUploaded(t *torrent.Torrent) {
	hash := t.InfoHash()
	stats := t.Stats()
	counter := stats.BytesWrittenData.Int64()

	a.sched.stateMu.Lock()
	defer a.sched.stateMu.Unlock()

	mark, ok := a.sched.marks[hash]
	delta := counter
	if ok && mark.t == t {
		delta -= mark.counter
	}

	if delta <= 0 {
		return
	}

	if _, known := a.session.lookup(hash); !known {
		return
	}

	err := a.session.update(hash, func(saved *savedTorrent) { saved.Uploaded += delta })
	if err != nil {
		a.logger.Warn("save uploaded", "infoHash", hash.HexString(), "err", err)
		return
	}

	a.sched.marks[hash] = uploadMark{t: t, counter: counter}
}

func (a *api) flushAllUploaded() {
	for _, t := range a.client.Torrents() {
		if t.Info() != nil && !a.isMoving(t.InfoHash()) {
			a.flushUploaded(t)
		}
	}
}

// Фон планировщика: пересчёт по событиям и раз в секунду, запись отданного
// раз в минуту. До конца `restore` не работает: раздачи ещё добавляются
func (a *api) schedule(ctx context.Context) {
	ticker := time.NewTicker(scheduleInterval)
	defer ticker.Stop()

	ticks := 0

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			ticks++
		case <-a.sched.kick:
		}

		if !a.restored.Load() {
			continue
		}

		a.reschedule()
		a.tickPrivateTrackers()

		if ticks >= uploadedFlushEvery {
			ticks = 0
			a.flushAllUploaded()
		}
	}
}
