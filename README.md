<p align="center">
  <img src="./apps/site/public/logo.svg" alt="Torsher" width="108">
</p>

<h1 align="center">Torsher</h1>
<p align="center">
  <strong>Your home cinema in one container.</strong>
</p>

<p align="center">
  Browse a catalog on your TV, start playback while the file downloads, keep what you want in your own library, and let new episodes arrive automatically.
  <br>
  Self-hosted, open source, and built for the TV first.
</p>

<p align="center">
  <a href="https://github.com/torsher-app/torsher/releases">
    <img alt="GitHub release" src="https://img.shields.io/github/v/release/torsher-app/torsher">
  </a>
  <a href="https://github.com/torsher-app/torsher/stargazers">
    <img alt="GitHub stars" src="https://img.shields.io/github/stars/torsher-app/torsher?style=flat">
  </a>
  <a href="./LICENSE">
    <img alt="License" src="https://img.shields.io/github/license/torsher-app/torsher">
  </a>
</p>

<p align="center">
  <a href="https://torsher.app/docs/quick-start">Quick start</a> &nbsp;|&nbsp;
  <a href="https://torsher.app/demo/tv/">Showcase demo</a> &nbsp;|&nbsp;
  <a href="https://torsher.app/demo/">Panel demo</a> &nbsp;|&nbsp;
  <a href="https://torsher.app/docs/alternatives">Compare</a> &nbsp;|&nbsp;
  <a href="https://torsher.app/docs/">Docs</a> &nbsp;|&nbsp;
  <a href="https://github.com/torsher-app/torsher/discussions">Discussions</a> &nbsp;|&nbsp;
  <a href="https://www.reddit.com/r/torsherapp/">r/torsherapp</a>
</p>

<br>

<p align="center">
  <img src="./apps/site/public/screenshots/tv-home.png" alt="Torsher TV showcase showing Glasswing, Continue watching, and New episodes" width="900">
</p>

<p align="center">
  <sub>Runs on x86-64 and arm64 Linux · Watch on LG webOS, Android TV, any browser, or via Infuse / VidHub</sub>
  <br>
  <sub>Titles and artwork in the screenshots are made up.</sub>
</p>

<br>

## One container instead of six apps

A typical self-hosted media setup wires together half a dozen separate services, databases, and UIs before you can press play on the couch. Torsher consolidates the entire flow into **one Docker container with one database and one interface**, designed for the TV remote first and managed from a browser panel.

The indexer stays external: connect **any Torznab indexer, for example Prowlarr or Jackett**, and optionally Newznab with your own SABnzbd or Stremio-compatible external HTTP add-ons.

| Job | Separate stack | In Torsher |
| --- | --- | --- |
| Browse & play on TV | Jellyfin / Plex + clients | Native TV showcase & player (webOS, Android TV, browser) |
| Stream before download finishes | TorrServer / external streamer | Built-in Go torrent engine with sequential streaming & self-cleaning cache |
| Follow series & movies | Sonarr + Radarr | Built-in **Follow** rules by quality, voice-over studio & season consistency |
| Manage torrent downloads | qBittorrent / Transmission | Integrated queue with private-source isolation & seeding protection |
| Search & sync subtitles | Bazarr | Built-in OpenSubtitles.com & SubDL search, offset, and track styling |
| Guest accounts & requests | Seerr | Household profiles, guest accounts, and owner-approved media requests |

See [Torsher and alternatives](https://torsher.app/docs/alternatives) for a scenario-by-scenario comparison with Jellyfin, Stremio, multi-app stacks, and Lampa + TorrServer.

---

## Features

### Watch right away

Pick a title on the TV and select **Watch**. Torsher queries your indexers, ranks releases by quality and voice-over studio, and starts playback while the file is still downloading.

<p align="center">
  <img src="./apps/site/public/screenshots/tv-releases.png" alt="Release selection screen showing quality, audio, and synthetic DEMO releases" width="440">
  &nbsp;
  <img src="./apps/site/public/screenshots/tv-player.png" alt="Torsher TV player playing Charge with track and source OSD controls" width="440">
</p>
<p align="center">
  <sub>Release picker with quality and audio filters (left) · Built-in player playing <a href="https://studio.blender.org/films/charge/">Charge</a> © Blender Foundation, CC BY 4.0 (right)</sub>
</p>

- **Instant streaming without disk bloat**: public torrents buffer just a few minutes ahead of your playback position and stop when you close the player; a self-cleaning cache keeps storage under your limit, while **Keep** hard-links files into your permanent library on the same volume with zero extra disk space and uninterrupted seeding
- **Built for private trackers too**: private torrents download in full with isolated sessions and seeding-requirement protection
- **Voice-over studio & track control**: releases show dubbing and voice-over studios; audio tracks and subtitles switch directly in the player with built-in OpenSubtitles.com and SubDL search, timing offset, and styling
- **On-the-fly transcoding**: when a TV or browser cannot direct-play a codec or container, the server transcodes or remuxes on the fly with Intel/AMD VAAPI or NVIDIA NVENC hardware acceleration
- **Flexible sources**: works with any Torznab indexer (such as Prowlarr or Jackett), optional Newznab + SABnzbd downloads, and Stremio-compatible external HTTP add-ons for catalogs, streams, and subtitles

### Follow series & movies automatically

Select **Follow** on any title in the TV showcase and let Torsher handle the rest:

- Downloads new episodes automatically in your preferred quality and voice-over studio
- Locks a season to the same voice-over studio and supports absolute episode numbering for anime
- Tracks followed movies and grabs a release once it is out digitally
- Imports monitored series and movies directly from **Sonarr** and **Radarr**

### Built for the living room — and the whole household

Movies, series, cast, and ratings powered by TMDB, tuned to stay responsive even on 2020 LG webOS TV engines.

- **Remote-first navigation**: full D-pad / OK / Back navigation on TVs, plus Magic Remote pointer and mouse/keyboard in any browser
- **Profiles & shared viewing**: each household member gets their own progress, diary, lists, ratings, language, and optional PIN — plus **For Two** shared movie picks and **Watch Together** synced playback across browsers, Android TV, and LG webOS
- **Guest accounts & requests**: invite friends or family with guest accounts and approve or decline their media requests from the panel
- **Title-level resume**: playback progress belongs to the title, not the file — switch to a different release or quality and keep your exact timestamp

### Try it alongside your existing setup

You do not have to dismantle a working stack to test Torsher:

- **Zero-risk trial**: mount your existing media folders **read-only** — Torsher indexes them in place and never writes to them
- **Plays nicely with Jellyfin, Plex & Kodi**: kept files follow standard title layouts and trigger automatic library refresh notifications to Plex and Jellyfin
- **External player support**: Jellyfin-compatible local-library direct play and shared progress for external clients such as **Infuse** and **VidHub**
- **History & list sync**: one-way watched-mark import from Jellyfin, two-way watch sync with **Simkl**, automatic Watch Later sync from public **MDBList** lists, plus a dedicated section for home videos

### Control panel

Set up and monitor everything from any browser on a phone or computer — or try the live [Panel demo](https://torsher.app/demo/) and [Showcase demo](https://torsher.app/demo/tv/) right in your browser on made-up data.

<p align="center">
  <img src="./apps/site/public/screenshots/panel-overview.png" alt="Torsher control panel Overview showing system load, downloads, storage, and attention items" width="860">
</p>

- **Guided setup wizard**: validates storage mounts, hard-link setup, network connectivity, and your indexer during first run
- **Full network routing**: DNS over HTTPS, per-host routes through your own SOCKS5 or HTTP proxy, VPN routing with Gluetun, and Linux interface binding for torrent traffic
- **Backups & migration**: automated daily database backups, restore, and full server export
- **Notifications & smart home**: alerts for new episodes, finished downloads, guest requests, and issues via Telegram, webhook, ntfy, Gotify, email, or apprise-api, plus **Home Assistant** playback webhooks

---

## Quick start

1. Create a directory and download `docker-compose.yml` from the [latest release](https://github.com/torsher-app/torsher/releases/latest):

   ```bash
   mkdir torsher && cd torsher
   curl -fsSL https://github.com/torsher-app/torsher/releases/latest/download/docker-compose.yml -o docker-compose.yml
   ```

2. Check your user and group IDs (`PUID` / `PGID` default to `1000` in `docker-compose.yml`):

   ```bash
   id -u && id -g
   ```

3. Start Torsher (add `--profile prowlarr` if you do not already run a Torznab indexer):

   ```bash
   docker compose --profile prowlarr up -d
   ```

4. Open `http://<server-address>:8080/panel/` to create the owner account and finish the setup wizard. If using the bundled Prowlarr, add the indexers you are allowed to use at `http://<server-address>:9696` first.
5. Open `http://<server-address>:8080/` in a browser or install the TV app on [LG webOS](https://torsher.app/docs/tv/lg-webos) or [Android TV](https://torsher.app/docs/tv/android-tv), then scan the QR code or enter the pairing code under **Profiles & devices → Connect a device**.

> [!TIP]
> Testing alongside an existing Jellyfin or Plex server? Mount your existing media folders as `:ro` in `docker-compose.yml` and give Torsher its own `./data` directory — your existing library stays untouched.

<details>
<summary>Inspect the minimal docker-compose.yml configuration</summary>

```yaml
services:
  torsher:
    image: ghcr.io/torsher-app/torsher:latest
    container_name: torsher
    restart: unless-stopped
    ports:
      - '8080:8080'
    environment:
      PUID: 1000
      PGID: 1000
      TZ: Etc/UTC
    volumes:
      # Single volume keeps database, downloads (/data/torrents), and library (/data/library)
      # on one filesystem so Keep uses zero-copy hard links
      - ./data:/data
      # Optional: mount existing media folders read-only
      # - /path/to/movies:/media/movies:ro
    # Optional: Intel/AMD VAAPI hardware transcoding
    # devices:
    #   - /dev/dri:/dev/dri
```

See [Docker Compose](https://torsher.app/docs/install/docker-compose) for multiple disks, NVIDIA NVENC, reverse proxy `TRUST_PROXY`, and update instructions.

</details>

- **Unraid**: install directly from **Apps** (Community Applications) by searching for **Torsher**. Template details: [torsher-app/unraid-templates](https://github.com/torsher-app/unraid-templates).
- **Docker Desktop (macOS / Windows)**: supported for evaluation and playback; hardware GPU passthrough is Linux-only, so Docker Desktop transcodes on the CPU.
- **Step-by-step guide**: [Quick start](https://torsher.app/docs/quick-start).

---

## Platforms

| Platform | Status | Notes |
| --- | --- | --- |
| Web browser | Available | Full TV showcase and control panel on desktop, tablet, or phone |
| LG webOS | Developer Mode | Lightweight native TV app with direct playback ([install guide](https://torsher.app/docs/tv/lg-webos)) |
| Android TV | APK | Full TV showcase paired with a native player ([APK in releases](https://torsher.app/docs/tv/android-tv)) |
| Apple TV & iOS | Direct play · Native planned | Local-library direct play & shared progress today via **Infuse** and **VidHub** ([setup](https://torsher.app/docs/tv/jellyfin-compatible)); native client planned |

The server runs on **x86-64** and **arm64** Linux (including mini PCs, NAS systems, and ARM boards). Hardware transcoding depends on host GPU drivers (`VAAPI` / `NVENC`); see [Requirements](https://torsher.app/docs/install/requirements).

---

## Sources

Torsher does not include, host, or index any content, and comes with no sources enabled. You connect the sources yourself — for example any Torznab indexer such as Prowlarr or Jackett, optionally Newznab with your own SABnzbd, or external HTTP add-ons — and you are responsible for making sure you are allowed to use them.

The project runs no servers for your content and collects no telemetry. The only request a server makes on the project's behalf is a daily update check against this repository's releases on GitHub, without identifiers; it can be turned off in the panel.

Movie and series information and images come from [The Movie Database (TMDB)](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

---

## Support

Torsher is open source and built by one developer. Donations are its only funding: there are no paid features, no ads, and no telemetry. Donations pay for development time and test hardware and have nothing to do with content or the sources you connect.

See the [Donate](https://torsher.app/donate) page.

---

## Contributions

To keep the architecture cohesive across the server, torrent engine, web panel, and TV clients, Torsher does not accept external pull requests.

Bug reports, real-world hardware reports (NAS, older LG TVs, ARM boards), and misparsed release title samples directly shape upcoming releases:
- [Open an issue](https://github.com/torsher-app/torsher/issues) with reproduction steps, expected behavior, and the bundle from **Logs → Download logs** in the panel
- Join [GitHub Discussions](https://github.com/torsher-app/torsher/discussions) or [r/torsherapp](https://www.reddit.com/r/torsherapp/) for questions and ideas

---

## Build Locally

<details>
<summary>Instructions for building from source</summary>

### Prerequisites

- Node.js 24 and pnpm (`corepack enable`)
- Go 1.24+ for the torrent engine
- `ffmpeg` and `ffprobe` for audio and subtitle tracks and remuxing

### Install Dependencies

```bash
pnpm install
```

### Check

```bash
pnpm lint
pnpm typecheck
pnpm test
```

### Development

`pnpm dev` starts the server, the panel, and the showcase with hot reload:

```bash
pnpm dev
```

It builds the torrent engine in `engine/` (Go, built on [anacrolix/torrent](https://github.com/anacrolix/torrent)) into the server data folder on start; without Go, the server starts without it. To build the engine separately:

```bash
pnpm --filter @torsher/server engine:build
```

To use a prebuilt binary instead, set `ENGINE_PATH` in `apps/server/.env`. Without `ffmpeg` and `ffprobe` in `PATH` (or their paths in `FFMPEG_PATH` and `FFPROBE_PATH`), the player plays files directly.

### Build

`pnpm build` builds the showcase and the panel, which the server then serves itself: the showcase at `/`, the panel at `/panel/`, and the API at `/api`.

```bash
pnpm build
```

The Docker image:

```bash
docker buildx build --platform linux/arm64 -t torsher:dev --load .
```

A local build has no TMDB app key: set `TMDB_ACCESS_TOKEN` or add your own key in the panel. To build with a key, pass it as a build secret:

```bash
docker buildx build --secret id=tmdb_app_key,env=TMDB_ACCESS_TOKEN -t torsher:dev --load .
```

</details>

---

## License

[AGPL-3.0](LICENSE)

Copyright (c) 2026-present, [Anton Reshetov](https://github.com/antonreshetov).
