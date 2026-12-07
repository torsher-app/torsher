---
title: FAQ
description: "Short answers to common questions about Torsher: price, sources, Jellyfin and Plex, TVs, GPUs, privacy and household use."
---

# FAQ

Short answers, with links to the pages that explain more.

## Is Torsher free?

Yes. Torsher is open source under the AGPL-3.0 license. There are no paid features, no ads and no accounts with us. The project lives on [donations](/donate), which buy nothing in the product.

## Does Torsher come with movies or sources?

No. Torsher includes, hosts and indexes no content. You connect the sources you are allowed to use — any Torznab indexer (for example through Prowlarr or Jackett), optionally Newznab with your own SABnzbd, or external HTTP add-ons — and you are responsible for them. See [Indexers](/docs/setup/indexers), [Sources](/docs/panel/sources) and [Legal and attribution](/docs/legal).

## Do I need a TMDB account?

No. The image comes with an app key for the catalog. Your own key is optional, for example if the app key stops working for you. See [TMDB key](/docs/setup/tmdb).

## Can I use it with Jellyfin, Plex or Kodi?

Yes, side by side. Torsher lays out the files you keep by title, with the TMDB ID in folder names, so Jellyfin, Plex and Kodi can read the library folder too, and Torsher can notify Plex and Jellyfin automatically when library files change. You can also add folders you already have read-only, [import watched marks from Jellyfin](/docs/panel/profiles-devices#import-watched-marks-from-jellyfin), or connect [Jellyfin-compatible players](/docs/tv/jellyfin-compatible) for local-library direct play. See [Storage and library](/docs/setup/storage).

For a comparison with Jellyfin, Stremio and other setups, see [Torsher and alternatives](/docs/alternatives).

## Which TVs work?

LG TVs with webOS and Android TV or Google TV devices through the Torsher app, and any TV or computer with a recent browser. The LG app is tested on an LG C4; older webOS versions are targeted but not tested yet. The Android TV app is tested in the Google TV emulator, not on devices yet. Apps for other platforms are planned. See [Requirements](/docs/install/requirements#tvs-and-browsers), [LG webOS](/docs/tv/lg-webos) and [Android TV](/docs/tv/android-tv).

## Does it work without a GPU?

Yes. A GPU only helps when a device can't play a file as it is and the server has to convert it. Without a GPU the CPU does that and scales large video down when it can't keep up. Most files modern TVs play directly need no conversion. See [Hardware transcoding](/docs/install/hardware-acceleration).

## What hardware do I need?

Any computer that runs Docker: a mini PC, a NAS or a desktop, x86-64 or arm64. An Intel N100 or N150 mini PC is a good fit. See [Requirements](/docs/install/requirements).

## Do I have to download the whole movie before watching?

No. Torsher streams a torrent while it downloads: playback starts once there is enough of the file. What you watch goes to a cache that cleans itself up; what you want to keep goes to your library. See [Download and keep](/docs/watch/download-keep).

## Can the whole household use it?

Yes. There is one owner account for the control panel, and everyone in the household watches in their own profile with their own history, lists, ratings and optional PIN. For friends or family outside the household, you can also create [invited guest accounts](/docs/panel/profiles-devices#guests-and-requests) with library access and owner-approved media requests. See [Profiles and PIN](/docs/watch/profiles) and [Profiles and devices](/docs/panel/profiles-devices).

## Does Torsher collect data about me?

No. It has no telemetry and needs no cloud account. The server talks only to TMDB, your indexers, torrent peers, GitHub to check for new versions (you can turn this off), and the optional integrations you connect yourself: proxies, notification channels, subtitle providers, HTTP add-ons, SABnzbd, Simkl, MDBList, Sonarr/Radarr, Plex/Jellyfin, Home Assistant webhooks, and the official IMDb ratings dataset if you turn it on.

## Can I watch outside my home network?

Yes, through a reverse proxy or a VPN to your home network. See [Remote access](/docs/install/remote-access).

## How do I update or back it up?

Two commands update it; the server backs up its database every day on its own. See [Update and roll back](/docs/maintain/update) and [Backup and move](/docs/maintain/backup).

## I forgot the password. What now?

Run one command on the server. See [Reset the password](/docs/maintain/reset-password).

## Where can I ask a question?

Ask in [GitHub Discussions](https://github.com/torsher-app/torsher/discussions) or on [r/torsherapp](https://www.reddit.com/r/torsherapp/). For a bug, [open an issue](/docs/maintain/logs#what-to-put-in-a-bug-report) with the logs.

## Something doesn't work. Where do I start?

[Troubleshooting](/docs/troubleshooting) covers each check the server runs. If that doesn't help, [report the problem](/docs/maintain/logs#what-to-put-in-a-bug-report).
