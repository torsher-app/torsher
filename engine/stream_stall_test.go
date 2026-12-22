package main

import (
	"bytes"
	"context"
	"io"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/anacrolix/generics"
	"github.com/anacrolix/torrent"
	"github.com/anacrolix/torrent/metainfo"
	"github.com/anacrolix/torrent/storage"
	"golang.org/x/time/rate"
)

func addAdditionalSeeder(t *testing.T, meta *metainfo.MetaInfo, name string, content []byte, uploadLimit rate.Limit) *torrent.Client {
	t.Helper()

	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, name), content, 0o644); err != nil {
		t.Fatal(err)
	}

	cfg := peerConfig()
	cfg.Seed = true
	cfg.DataDir = dir
	cfg.DefaultStorage = storage.NewFileOpts(storage.NewFileClientOpts{
		ClientBaseDir: dir,
		UsePartFiles:  generics.Some(false),
	})
	if uploadLimit > 0 {
		cfg.UploadRateLimiter = rate.NewLimiter(uploadLimit, 16<<10)
	}

	seeder, err := torrent.NewClient(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { seeder.Close() })

	st, err := seeder.AddTorrent(meta)
	if err != nil {
		t.Fatal(err)
	}
	if err := st.VerifyData(); err != nil {
		t.Fatal(err)
	}
	for index := range st.NumPieces() {
		waitPieceSettled(st.Piece(index))
	}

	return seeder
}

// Проверяет завершение чтения потока без гонок при одном лимитированном сидере
// и двух быстрых; зависший пир с удержанием чанков (head-of-line в anacrolix
// v1.61.0) этот тест не эмулирует
func TestStreamReadsWithSlowAndFastSeeders(t *testing.T) {
	fx := newNamedFixture(t, "StallCheck.mkv", 12*(256<<10))
	engine, server := newTestEngine(t, t.TempDir())
	response := post(t, server.URL+"/torrents", fx.raw)
	response.Body.Close()
	if response.StatusCode != 200 {
		t.Fatalf("add: status %d", response.StatusCode)
	}

	added, ok := engine.client.Torrent(fx.meta.HashInfoBytes())
	if !ok {
		t.Fatal("torrent missing")
	}

	slow := addAdditionalSeeder(t, fx.meta, "StallCheck.mkv", fx.content, rate.Limit(16<<10))
	fast := addAdditionalSeeder(t, fx.meta, "StallCheck.mkv", fx.content, 0)
	added.AddClientPeer(slow)
	added.AddClientPeer(fx.seeder)
	added.AddClientPeer(fast)

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	file := added.Files()[0]
	reader := engine.windows.open(added, file, newStreamReader(ctx, file), file.Length())
	defer reader.Close()

	got, err := io.ReadAll(reader)
	if err != nil {
		t.Fatalf("stream read failed: %v", err)
	}
	if !bytes.Equal(got, fx.content) {
		t.Fatalf("stream bytes mismatch: got %d, want %d", len(got), len(fx.content))
	}
}
