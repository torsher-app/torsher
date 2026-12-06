---
title: Jellyfin-compatible players
description: Connect a Jellyfin-compatible player to your local Torsher library for direct play and shared watch progress.
---

# Jellyfin-compatible players

Torsher provides a Jellyfin-compatible connection for files already in your library. On November 4, 2026, we tested Infuse 8.5.9 and VidHub 3.0.3 on macOS 27.0.1. Both browsed local movies, TV seasons, episodes and home videos. We tested direct play and seeking with H.264/AAC MP4 files, two versions of a movie, per-episode watched marks, and playback positions shared between the two players.

::: tip What you'll get
Browse local movies, episodes and home videos in another player, with watch progress shared with your Torsher profile.
:::

## Before you start

- Add files to your [library](/docs/watch/library), or keep a completed download there. Downloads still in the torrent cache are not included.
- Have the server owner's username and password ready. A profile PIN is not a server password.
- Make sure the player can reach your server and play the original file's video, audio and subtitle formats. This connection does not transcode, convert audio or provide external subtitle conversion.
- Check the profile marked <Ui k="panel.people.profiles.default" /> in <Ui k="panel.nav.people" />. Each new connection uses that profile at the time of sign-in.

## Connect

1. In your player, add a server using its Jellyfin connection option.
2. Enter the Torsher server URL, for example `http://<server-address>:8080`. Use the server's network address, not `localhost`; do not add `/api` or `/panel`.
3. Sign in with the **server owner's username and password**. Use a trusted player and HTTPS for [remote access](/docs/install/remote-access).
4. Open a library and start a movie or episode.

The connection stays attached to that profile. Switching profiles is not available through this connection. Deleting the attached profile ends its access.

## Check

Play a local file, stop partway through, then check its position in Torsher using the same profile. Watch position, watched marks and catalog favorites share Torsher's existing data. Favorites for unmatched files and home videos are not supported.

Movies with several file versions appear as one item. When switching players, check the selected version before resuming. Torsher offers the last played file first, but Infuse can keep its own previous selection. A manual version choice in either player uses the shared watch position. Series include local seasons and episodes. A file containing several episodes appears as an episode range, without separate seek points for each episode.

## Disconnect a player

Open <Ui k="panel.nav.people" /> and disconnect its entry in the device list. Access ends on the next request. Signing out in the player also revokes its token; changing the owner's username or password revokes all these connections.

## Guest accounts

The owner can explicitly enable guest direct play with `GUEST_JELLYFIN_ENABLED=true`. This uses the guest's own username and password and issues a token for the Jellyfin-compatible interface. It shows their permitted library files and shares playback progress with their showcase profile. Create requests and manage devices in the showcase. Transcoding remains unavailable through this interface.

Guest access through Jellyfin is off by default. On December 1, 2026, we tested guest sign-in, library visibility, direct play, seeking and resuming an Infuse playback position in the Torsher showcase. We used Infuse 8.5.9 on macOS 27.0.1 with synthetic H.264/AAC MP4 home videos.

Disconnecting a guest device revokes its current session and stops sending data on open streams. The player may still play video it has already buffered. Infuse can sign in again automatically with saved credentials. Use <Ui k="guest.revokeAccess" /> in <Ui k="panel.nav.people" /> to block subsequent sign-ins for that guest. To keep the account and invalidate the saved password, use <Ui k="guest.resetPassword" /> and give the guest a fresh reset link.

## If something went wrong

- **Sign-in fails.** Check the owner's credentials and the server URL. A profile name and PIN cannot sign in. After repeated failed attempts, wait for the sign-in limit to expire.
- **A library or file is missing.** Check that its folder is online, the file is present and the library is visible to the connected profile. A cached or incomplete torrent does not appear here.
- **The library opens but playback fails.** The player must support the original format. Try the same file in Torsher's own player, which has separate conversion capabilities.
- **A client feature is missing.** This interface supports local-library browsing, direct play and progress. It does not provide the complete Jellyfin API, live TV, remote control, transcoding or torrent playback before download completion.

Library visibility and age limits apply to the connected profile. With an age limit, the player shows matched movies and episodes that pass the profile's rating filter.

The device checks above apply to macOS. iPhone and iPad still need separate testing. Android Jellyfin clients, Swiftfin and Findroid are outside this initial compatibility scope.

If you run an external Jellyfin server alongside Torsher, you can also [notify Jellyfin automatically when library files change](/docs/setup/storage#use-the-library-with-plex-or-jellyfin) and [import watched marks from Jellyfin](/docs/panel/profiles-devices#import-watched-marks-from-jellyfin).

## Next

- [Library and home videos](/docs/watch/library).
- [Profiles and devices](/docs/panel/profiles-devices).
- [Other devices](/docs/tv/other-devices).
