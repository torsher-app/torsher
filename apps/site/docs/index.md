---
title: What is Torsher
description: "Torsher is a self-hosted media center in one Docker container. A TV-first catalog, watching right away, your own library, and what you need to bring yourself."
---

# What is Torsher

Torsher is a media center you run yourself, in one Docker container on a mini PC, a NAS or a desktop. You browse a catalog on the TV, start watching right away, and keep what you want in your own library.

::: tip What you'll learn
What Torsher does today, what it replaces, what you need to bring, and how the pieces fit together. About five minutes of reading before you [install it](/docs/quick-start).
:::

## What it does

- **A catalog made for the TV.** Movies and series with posters, descriptions, cast and ratings from TMDB, in a showcase you drive with a remote, a mouse or a keyboard.
- **Watch right away.** Pick a title, Torsher finds releases in your indexers, ranks them by quality and your audio language, and starts playback while the file downloads. No waiting for the whole file. You can also connect your own Usenet (Newznab + SABnzbd) setup or external HTTP add-ons.
- **Voice-overs and subtitles are first-class.** Releases show their dubbing and voice-over studios, and the player switches audio and subtitle tracks, searches connected subtitle providers, and adjusts subtitle timing and appearance.
- **Keep what you like.** What you watch stays in a cache that cleans itself up. Choose <Ui k="download.keep" /> or <Ui k="download.movie" /> and the file goes to your library, laid out so Jellyfin, Plex and Kodi can read it too. Torsher can also notify Plex and Jellyfin when library files change.
- **Your existing files.** Connect the folders you already have: Torsher indexes them in place and never writes there. Home videos get their own section.
- **Plays everywhere.** When a TV or a browser can't play a file, the server converts it on the fly, on the GPU if it has one.
- **New episodes on their own.** Follow a series on the TV, and new episodes download automatically when matching releases become available — including absolute episode numbering for anime. A followed movie downloads once it is out digitally. You can import monitored titles from Sonarr and Radarr. See [Follow](/docs/watch/follow).
- **For the whole household and guests.** Profiles with a PIN, continue watching, your own lists, ratings, collections, [For Two](/docs/watch/mine#for-two) shared picks, [Watch Together](/docs/watch/showcase#watch-together) across browsers, Android TV and experimental LG webOS, and [invited guest accounts with media requests](/docs/panel/profiles-devices#guests-and-requests).
- **Network that works.** DNS over HTTPS, per-host routes through your own SOCKS5 or HTTP proxy, [VPN routing with Gluetun](/docs/install/vpn-gluetun) and Linux interface binding for torrent traffic, plus private-source seeding rules.
- **Looks after itself.** Daily database backups, a notice when a new version is out, notifications in Telegram, a webhook, ntfy, Gotify, email or apprise-api, and [Home Assistant playback webhooks](/docs/panel/home-assistant).

Coming next: more TV platforms. See [Other devices](/docs/tv/other-devices).

## What it replaces

A typical home media setup wires several apps together: a torrent client, a media server, series and movie managers, and a request app, each with its own interface and database. Torsher does their jobs in one process with one database and one interface.

What stays outside is the **indexer**: the service that searches the sources you are allowed to use. Torsher connects to any Torznab indexer, for example Prowlarr or Jackett, and optionally to Newznab with your own SABnzbd or external HTTP add-ons.

Already using Jellyfin, Stremio or a multi-app setup? See [Torsher and alternatives](/docs/alternatives) for the differences and when to keep your current setup.

## What you need

| You need | Why |
| --- | --- |
| A computer with Docker | Torsher runs as one container. A mini PC with an Intel N100 or N150 is plenty. See [Requirements](/docs/install/requirements). |
| A Torznab indexer | Torsher ships with no sources. Prowlarr runs next to Torsher from the same install file. See [Indexers](/docs/setup/indexers). |
| A TMDB key, maybe | The catalog comes from TMDB. If the server has no key, you get a free one from your TMDB account. See [TMDB key](/docs/setup/tmdb). |
| A TV or a browser | The Torsher app on an LG TV or an Android TV device, or any modern browser. See [LG webOS](/docs/tv/lg-webos) and [Android TV](/docs/tv/android-tv). |

## How the pieces fit

```text
TV app or browser ──▶ Torsher (one container, one port)
                        ├─▶ TMDB               catalog, posters, descriptions
                        ├─▶ your indexer       Torznab search for releases
                        ├─▶ torrent engine ──▶ peers
                        └─▶ /data
                              ├─ torrents/     cache: what you watch
                              └─ library/      what you keep
```

- The TV and the browser talk only to your server. Images and descriptions come through it too.
- The control panel at `/panel/` is where you set things up: sources, network, storage, profiles and devices.
- Everything Torsher writes lives in one `/data` volume, so a backup is one folder.

## What Torsher does not do

- It does not include, host or index any content and comes with no sources enabled. You choose the sources you connect and are responsible for making sure you are allowed to use them.
- It collects no telemetry and needs no cloud account. The server talks only to TMDB, your indexers, torrent peers, GitHub to check for new versions (you can turn this off), and the optional integrations you connect yourself: proxies, notification channels, subtitle providers, HTTP add-ons, SABnzbd, Simkl, MDBList, Sonarr/Radarr, Plex/Jellyfin, Home Assistant webhooks, and the official IMDb ratings dataset if you turn it on.

## Next

[Quick start](/docs/quick-start): from an empty folder to a movie on the TV.
