package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"io"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
	"time"

	"github.com/anacrolix/torrent"
	"github.com/anacrolix/torrent/bencode"
	"github.com/anacrolix/torrent/metainfo"
)

// Раздача добавлена без выбора и подключена к сидеру: качают только потоки
func streamFixture(t *testing.T) (*api, *torrent.Torrent, fixture) {
	t.Helper()

	// Окна в куски, а не в мегабайты: раздача в тестах — 13 кусков по 256 КиБ
	readahead := streamReadahead
	streamReadahead = 256 << 10
	t.Cleanup(func() { streamReadahead = readahead })

	fx := newFixture(t)
	engine, server := newTestEngine(t, t.TempDir())

	if response := post(t, server.URL+"/torrents", fx.raw); response.StatusCode != 200 {
		t.Fatalf("add: status %d", response.StatusCode)
	}

	added, _ := engine.client.Torrent(fx.meta.HashInfoBytes())
	added.AddClientPeer(fx.seeder)

	return engine, added, fx
}

func completePieces(added *torrent.Torrent) (count int, last int) {
	last = -1
	for index := range added.NumPieces() {
		if added.Piece(index).State().Complete {
			count++
			last = index
		}
	}

	return count, last
}

func TestStreamDownloadsOnlyTheWindowAhead(t *testing.T) {
	engine, added, fx := streamFixture(t)
	file := added.Files()[0]
	pieceLength := added.Info().PieceLength

	reader := engine.windows.open(added, file, newStreamReader(context.Background(), file), 2*pieceLength)

	buf := make([]byte, 1000)
	if _, err := io.ReadFull(reader, buf); err != nil {
		t.Fatal(err)
	}

	// Окно — куски 0 и 1, readahead — тоже; больше качать нечего
	waitFor(t, 30*time.Second, func() bool {
		count, _ := completePieces(added)
		return count >= 2
	})
	time.Sleep(2 * windowRefresh)

	if count, last := completePieces(added); last > 2 {
		t.Fatalf("downloaded beyond the window: %d pieces, last %d", count, last)
	}

	// Позиция ушла вперёд — окно за ней
	if _, err := reader.Seek(8*pieceLength, io.SeekStart); err != nil {
		t.Fatal(err)
	}
	if _, err := io.ReadFull(reader, buf); err != nil {
		t.Fatal(err)
	}

	waitFor(t, 30*time.Second, func() bool {
		return added.Piece(9).State().Complete
	})
	time.Sleep(2 * windowRefresh)

	if _, last := completePieces(added); last > 10 {
		t.Fatalf("downloaded beyond the moved window: last piece %d of %d", last, added.NumPieces())
	}

	if file.BytesCompleted() >= int64(len(fx.content)) {
		t.Fatal("the whole file was downloaded by a stream")
	}
}

// Окно другого файла не уступает фоновой серии с High, а позиция
// чтения получает срочный приоритет ридера поверх обоих.
func TestStreamWindowKeepsUpWithFirstFile(t *testing.T) {
	fx, _, _ := newTwoFileFixture(t)
	engine, server := newTestEngine(t, t.TempDir())
	post(t, server.URL+"/torrents?files=0,1", fx.raw).Body.Close()
	added, _ := engine.client.Torrent(fx.meta.HashInfoBytes())
	file := added.Files()[1]
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	reader := newStreamReader(ctx, file)
	reader.SetReadahead(1)
	window := engine.windows.open(added, file, reader, file.Length())
	defer window.Close()
	done := make(chan struct{})
	go func() {
		_, _ = window.Read(make([]byte, 1))
		close(done)
	}()
	defer func() {
		cancel()
		<-done
	}()

	// Последний кусок второго файла вне readahead и не пересекается с первым.
	// Срочный приоритет ридера появляется только после входа горутины в Read.
	waitFor(t, 5*time.Second, func() bool {
		return added.Piece(added.NumPieces()-1).State().Priority == torrent.PiecePriorityHigh &&
			added.Piece(int(file.Offset()/added.Info().PieceLength)).State().Priority > torrent.PiecePriorityHigh
	})
	last := added.Piece(added.NumPieces() - 1).State().Priority
	if last != torrent.PiecePriorityHigh {
		t.Fatalf("stream window priority %v, want High", last)
	}
	position := added.Piece(int(file.Offset() / added.Info().PieceLength)).State().Priority
	if position <= torrent.PiecePriorityHigh {
		t.Fatalf("reader priority %v does not beat the background file", position)
	}
}

func TestClosedStreamStopsDownloading(t *testing.T) {
	engine, added, _ := streamFixture(t)
	file := added.Files()[0]
	pieceLength := added.Info().PieceLength

	reader := engine.windows.open(added, file, newStreamReader(context.Background(), file), 6*pieceLength)

	buf := make([]byte, 1000)
	if _, err := io.ReadFull(reader, buf); err != nil {
		t.Fatal(err)
	}

	if err := reader.Close(); err != nil {
		t.Fatal(err)
	}

	for index := range added.NumPieces() {
		state := added.Piece(index).State()
		if !state.Complete && state.Priority != torrent.PiecePriorityNone {
			t.Fatalf("piece %d still wanted after the stream closed: priority %v", index, state.Priority)
		}
	}
}

func TestTwoStreamReadersKeepIndependentPositionsAndLifetime(t *testing.T) {
	engine, added, fx := streamFixture(t)
	file := added.Files()[0]
	pieceLength := added.Info().PieceLength
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	first := engine.windows.open(added, file, newStreamReader(ctx, file), 2*pieceLength)
	second := engine.windows.open(added, file, newStreamReader(ctx, file), 2*pieceLength)
	firstClosed, secondClosed := false, false
	defer func() {
		if !firstClosed {
			first.Close()
		}
		if !secondClosed {
			second.Close()
		}
	}()
	if _, err := second.Seek(6*pieceLength, io.SeekStart); err != nil {
		t.Fatal(err)
	}
	readAt := func(reader torrent.Reader, position int64) {
		t.Helper()
		data := make([]byte, 4096)
		if _, err := io.ReadFull(reader, data); err != nil {
			t.Fatal(err)
		}
		if !bytes.Equal(data, fx.content[position:position+int64(len(data))]) {
			t.Fatalf("reader returned data from another position, want %d", position)
		}
	}
	readAt(first, 0)
	readAt(second, 6*pieceLength)
	// Перемотка A не меняет текущую позицию B.
	if _, err := first.Seek(10*pieceLength, io.SeekStart); err != nil {
		t.Fatal(err)
	}
	readAt(first, 10*pieceLength)
	readAt(second, 6*pieceLength+4096)
	if err := first.Close(); err != nil {
		t.Fatal(err)
	}
	firstClosed = true
	if !engine.windows.streaming(added.InfoHash()) {
		t.Fatal("closing one reader released the other stream")
	}
	// После закрытия A второй ридер продолжает читать, а затем получает
	// новые куски за пределами своего прежнего окна.
	readAt(second, 6*pieceLength+8192)
	if added.Piece(4).State().Complete {
		t.Fatal("the piece outside both reader windows was already downloaded")
	}
	if _, err := second.Seek(4*pieceLength, io.SeekStart); err != nil {
		t.Fatal(err)
	}
	readAt(second, 4*pieceLength)
	waitFor(t, 5*time.Second, func() bool {
		return added.Piece(4).State().Complete
	})
	if err := second.Close(); err != nil {
		t.Fatal(err)
	}
	secondClosed = true
	if engine.windows.streaming(added.InfoHash()) {
		t.Fatal("the last reader did not release the stream")
	}
}

// Проба и субтитры читают без окна: куски окна не помечаются, но поток
// считается открытым — лимит загрузки его не касается
func TestStreamWithoutWindowKeepsOnlyReadahead(t *testing.T) {
	engine, added, _ := streamFixture(t)
	file := added.Files()[0]
	hash := added.InfoHash()

	reader := engine.windows.open(added, file, newStreamReader(context.Background(), file), 0)

	if _, err := io.ReadFull(reader, make([]byte, 4096)); err != nil {
		t.Fatal(err)
	}

	if !engine.windows.streaming(hash) {
		t.Fatal("a stream without a window must count as open")
	}

	engine.windows.mu.Lock()
	tw := engine.windows.byTorrent[hash]
	engine.windows.mu.Unlock()

	tw.updating.Lock()
	marked := len(tw.marked)
	tw.updating.Unlock()

	if marked != 0 {
		t.Fatalf("a stream without a window marked %d pieces", marked)
	}

	reader.Close()

	if engine.windows.streaming(hash) {
		t.Fatal("a closed stream still counts as open")
	}
}

func TestStreamWindowUsesTieredPriorities(t *testing.T) {
	const pieceSize = 256 << 10
	prevReadahead := streamReadahead
	streamReadahead = 2 * pieceSize
	t.Cleanup(func() { streamReadahead = prevReadahead })

	fx := newNamedFixture(t, "Tiered.mkv", 12*pieceSize)
	engine, server := newTestEngine(t, t.TempDir())
	post(t, server.URL+"/torrents", fx.raw).Body.Close()

	added, _ := engine.client.Torrent(fx.meta.HashInfoBytes())
	waitFor(t, 5*time.Second, func() bool {
		for index := range added.NumPieces() {
			if !added.Piece(index).State().Ok {
				return false
			}
		}
		return true
	})
	file := added.Files()[0]
	reader := newStreamReader(context.Background(), file)
	reader.SetReadahead(0)

	window := engine.windows.open(added, file, reader, file.Length())
	defer window.Close()

	// Куски 0..1 — зона streamReadahead, 2..5 — windowHighPieces (4) сразу за ней.
	for index := range 2 + windowHighPieces {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityHigh {
			t.Fatalf("near piece %d priority %v, want High", index, got)
		}
	}
	for index := 2 + windowHighPieces; index < added.NumPieces(); index++ {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityNormal {
			t.Fatalf("far piece %d priority %v, want Normal", index, got)
		}
	}

	pieceLength := added.Info().PieceLength
	if _, err := window.Seek(3*pieceLength, io.SeekStart); err != nil {
		t.Fatal(err)
	}
	for index := range 3 {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityNone {
			t.Fatalf("piece %d behind window priority %v, want None", index, got)
		}
	}
	// После Seek(3): readahead покрывает 3..4, затем 4 куска High (5..8), дальше Normal (9..11).
	for index := 3; index < 3+2+windowHighPieces; index++ {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityHigh {
			t.Fatalf("promoted piece %d priority %v, want High", index, got)
		}
	}
	for index := 3 + 2 + windowHighPieces; index < added.NumPieces(); index++ {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityNormal {
			t.Fatalf("far piece %d priority %v, want Normal", index, got)
		}
	}
}

func TestStreamWindowHighBeyondReadaheadKeepsUpWithFirstFile(t *testing.T) {
	const pieceSize = 256 << 10
	prevReadahead := streamReadahead
	streamReadahead = 2 * pieceSize
	t.Cleanup(func() { streamReadahead = prevReadahead })

	root := t.TempDir()
	dir := filepath.Join(root, "LongShow")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	first := make([]byte, 3*pieceSize)
	second := make([]byte, 10*pieceSize)
	_, _ = rand.Read(first)
	_, _ = rand.Read(second)
	if err := os.WriteFile(filepath.Join(dir, "E01.mkv"), first, 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "E02.mkv"), second, 0o644); err != nil {
		t.Fatal(err)
	}
	info := metainfo.Info{PieceLength: pieceSize}
	if err := info.BuildFromFilePath(dir); err != nil {
		t.Fatal(err)
	}
	infoBytes, err := bencode.Marshal(info)
	if err != nil {
		t.Fatal(err)
	}
	meta := &metainfo.MetaInfo{InfoBytes: infoBytes}
	var raw bytes.Buffer
	if err := meta.Write(&raw); err != nil {
		t.Fatal(err)
	}

	engine, server := newTestEngine(t, t.TempDir())
	post(t, server.URL+"/torrents?files=0,1", raw.Bytes()).Body.Close()

	added, _ := engine.client.Torrent(meta.HashInfoBytes())
	waitFor(t, 5*time.Second, func() bool {
		for index := range added.NumPieces() {
			if !added.Piece(index).State().Ok {
				return false
			}
		}
		return true
	})
	file := added.Files()[1]
	reader := newStreamReader(context.Background(), file)
	reader.SetReadahead(0)

	window := engine.windows.open(added, file, reader, file.Length())
	defer window.Close()

	// Файл 1 начинается с куска 3; readahead покрывает 3..4, затем 4 куска High (5..8), дальше Normal (9..12).
	start := int(file.Offset() / pieceSize)
	for index := start; index < start+2+windowHighPieces; index++ {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityHigh {
			t.Fatalf("piece %d priority %v, want High", index, got)
		}
	}
	for index := start + 2 + windowHighPieces; index < added.NumPieces(); index++ {
		if got := added.Piece(index).State().Priority; got != torrent.PiecePriorityNormal {
			t.Fatalf("far piece %d priority %v, want Normal", index, got)
		}
	}
}

func TestStreamGraceKeepsConnPriorityAndClearsOnExpiry(t *testing.T) {
	prevGrace := streamConnGrace
	streamConnGrace = 150 * time.Millisecond
	t.Cleanup(func() { streamConnGrace = prevGrace })

	engine, server := newTestEngine(t, t.TempDir())
	engine.restore(context.Background())
	prevExpired := engine.windows.graceExpired
	var expiredCalled atomic.Bool
	engine.windows.graceExpired = func() {
		expiredCalled.Store(true)
		if prevExpired != nil {
			prevExpired()
		}
	}
	putSettings(t, server.URL, liveSettings{ConnsPerTorrent: 50, ConnsTotal: 60})

	add := func(name string) *torrent.Torrent {
		t.Helper()
		fx := newNamedFixture(t, name, 256<<10)
		response := post(t, server.URL+"/torrents", fx.raw)
		response.Body.Close()
		if response.StatusCode != 200 {
			t.Fatalf("add %s: status %d", name, response.StatusCode)
		}
		added, _ := engine.client.Torrent(fx.meta.HashInfoBytes())
		return added
	}

	streamed := add("Streamed.mkv")
	for _, name := range []string{"Bg1.mkv", "Bg2.mkv", "Bg3.mkv", "Bg4.mkv"} {
		add(name)
	}
	hash := streamed.InfoHash()
	file := streamed.Files()[0]

	reader := engine.windows.open(streamed, file, newStreamReader(context.Background(), file), file.Length())
	engine.reschedule()

	engine.sched.mu.Lock()
	openCap := engine.sched.applied[streamed].conns
	engine.sched.mu.Unlock()
	if openCap != 50 {
		t.Fatalf("open stream cap %d, want 50", openCap)
	}

	if err := reader.Close(); err != nil {
		t.Fatal(err)
	}
	if engine.windows.streaming(hash) {
		t.Fatal("closed stream must not report active streaming")
	}
	if !engine.windows.streamConnActive(hash) {
		t.Fatal("closed stream lost connStream grace immediately")
	}
	for index := range streamed.NumPieces() {
		if got := streamed.Piece(index).State().Priority; got != torrent.PiecePriorityNone {
			t.Fatalf("piece %d priority %v after close, want None", index, got)
		}
	}

	engine.reschedule()
	engine.sched.mu.Lock()
	graceCap := engine.sched.applied[streamed].conns
	engine.sched.mu.Unlock()
	if graceCap != 50 {
		t.Fatalf("grace stream cap %d, want 50", graceCap)
	}

	// Проверяем сквозной путь: таймер сам вызывает graceExpired -> sched.poke -> reschedule
	waitFor(t, 2*time.Second, func() bool {
		if !expiredCalled.Load() || engine.windows.streamConnActive(hash) {
			return false
		}
		engine.sched.mu.Lock()
		got := engine.sched.applied[streamed].conns
		engine.sched.mu.Unlock()
		return got == 12
	})
}

func TestProbeStreamUsesShorterGrace(t *testing.T) {
	prevProbe := probeConnGrace
	prevStream := streamConnGrace
	probeConnGrace = 80 * time.Millisecond
	streamConnGrace = 2 * time.Second
	t.Cleanup(func() {
		probeConnGrace = prevProbe
		streamConnGrace = prevStream
	})

	engine, added, _ := streamFixture(t)
	hash := added.InfoHash()
	file := added.Files()[0]

	probe := engine.windows.open(added, file, newStreamReader(context.Background(), file), 0)
	if err := probe.Close(); err != nil {
		t.Fatal(err)
	}
	if !engine.windows.streamConnActive(hash) {
		t.Fatal("probe stream did not start short grace")
	}
	waitFor(t, 500*time.Millisecond, func() bool {
		return !engine.windows.streamConnActive(hash)
	})

	windowed := engine.windows.open(added, file, newStreamReader(context.Background(), file), file.Length())
	if err := windowed.Close(); err != nil {
		t.Fatal(err)
	}
	time.Sleep(160 * time.Millisecond)
	if !engine.windows.streamConnActive(hash) {
		t.Fatal("windowed stream used probeConnGrace instead of streamConnGrace")
	}
}

func TestStreamGraceClearedByForgetAndRelease(t *testing.T) {
	prevGrace := streamConnGrace
	streamConnGrace = time.Second
	t.Cleanup(func() { streamConnGrace = prevGrace })

	engine, added, _ := streamFixture(t)
	hash := added.InfoHash()
	file := added.Files()[0]

	reader := engine.windows.open(added, file, newStreamReader(context.Background(), file), file.Length())
	if err := reader.Close(); err != nil {
		t.Fatal(err)
	}
	if !engine.windows.streamConnActive(hash) {
		t.Fatal("expected active grace after close")
	}

	engine.windows.release(hash)
	if engine.windows.streamConnActive(hash) {
		t.Fatal("release did not clear grace")
	}

	reader = engine.windows.open(added, file, newStreamReader(context.Background(), file), file.Length())
	if err := reader.Close(); err != nil {
		t.Fatal(err)
	}
	if !engine.windows.streamConnActive(hash) {
		t.Fatal("expected active grace after second close")
	}

	engine.windows.forget(hash)
	if engine.windows.streamConnActive(hash) {
		t.Fatal("forget did not clear grace")
	}
}
