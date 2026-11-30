---
title: Library and home videos
description: "Your own library on the TV: what you downloaded and your connected folders, files without a description, releases that need a title, and home videos."
---

# Library and home videos

The library is what's on the server disk: movies and series you downloaded or kept, folders you connected in the panel, and home videos. It plays without peers and without waiting.

::: tip What you'll learn
Where library files show up on the TV, how to fix a release Torsher didn't recognize, and how to browse home videos by date and by album.
:::

## What's in the library

- **Downloads you kept.** <Ui k="download.keep" /> and downloads go to the library when they finish. See [Download and keep](/docs/watch/download-keep).
- **Connected folders.** Your existing collection on the server. The owner connects a folder in the panel, and Torsher indexes it in place, read-only: nothing is moved or renamed. Movies and series are matched with the catalog and get posters, descriptions and episodes. See [Library](/docs/panel/library).
- **Home videos.** A connected folder of the home video kind. It isn't matched with the catalog: videos are sorted by capture date and grouped into albums by folder.

The owner can hide a connected library from some profiles in its settings, under <Ui k="panel.library.settings.visible" />.

Automatically downloaded follows can have an optional [retention rule](/docs/panel/follow#library-maintenance) set by the owner. It removes eligible watched downloads after a waiting period and preserves watch history. Manual downloads, files explicitly kept and connected folders are protected; automatic cleanup is off by default.

## The Library section

<Ui k="nav.library" /> in the side menu shows only your own files, in rows:

- <Ui k="home.rows.continue" />: what you started from the library;
- <Ui k="home.rows.libraryUnmatched" />: downloads that need a title (see below);
- <Ui k="home.rows.libraryRecent" />: titles added in the last 30 days;
- <Ui k="home.rows.libraryMovies" /> and <Ui k="home.rows.librarySeries" />;
- <Ui k="home.rows.libraryHomeVideo" />;
- <Ui k="home.rows.libraryUntitled" />: files Torsher couldn't match.

Empty rows are hidden. On <Ui k="nav.home" />, <Ui k="home.rows.libraryRecentlyAdded" /> shows titles with files added in the last 30 days, newest first, after <Ui k="home.rows.watchlist" /> and before collections. Files outside that window remain in the Library section.

## Watch from the library

Library titles open the usual title page. When the movie or episode you're up to is in the library, <Ui k="title.watch" /> plays it from disk, and its second line says <Ui k="title.fromLibraryShort" />. A single file opens at once. If there are several versions, choose one by its filename, quality and size. You can also switch library versions through <Ui k="player.source.button" /> in the player. When sources are connected, <Ui k="title.sources" /> on the title page lets you stream another release.

The version you were watching is marked when it is still available to your profile. Your playback position belongs to the movie or episode and is shared across versions.

When a catalog image is missing, cards can use a frame from the local video. Frames are prepared in the background, so they may appear after the scan finishes. Leave the screen and open it again to load newly created previews; there is no need to reload the app. The owner controls this in [Video previews](/docs/setup/storage#video-previews). Removing a file from the Torsher library, disconnecting its folder, or removing the library also clears its cached preview. If a file or disk is temporarily unavailable, its preview is kept.

Episodes in the library have a shelf icon on their still. On the <Ui k="sources.title" /> screen, the library file comes first, marked <Ui k="sources.libraryHint" />.

From the <Ui k="home.rows.continue" /> row, select the series to play the next episode from your library. If several versions are available, choose one. Torsher can also play a finished download before it appears in the library, even if the previous episode came from a different release.

The player takes the next episode from the library when it's there, asking you to choose if several versions cover that episode. See [Player](/docs/watch/player).

## No description

<Ui k="home.rows.libraryUntitled" /> holds video files from connected folders that Torsher didn't find in the catalog. OK plays a file right away, and your position is kept.

To give them a title, open <Ui k="panel.nav.library" /> in the panel: they are listed under <Ui k="panel.library.unmatched.title" />. Once you pick the title, the files move to the movie or series. See [Releases are not recognized](/docs/troubleshooting#unmatched).

## Needs a title

<Ui k="home.rows.libraryUnmatched" /> holds downloads that Torsher couldn't match to a title, so they can't go to the library yet. Each card shows the release name, what it has, and either a guess or <Ui k="release.unmatched" />.

Press OK on a card and pick:

- **The suggested title**, if the guess is right.
- **<Ui k="release.search" />**: the search screen opens with the release name. Fix the query and press OK on the right poster.
- **<Ui k="release.ignore" />**: <Ui k="release.ignoreHint" />.

After you pick a title, the files go to the library. This row is shown only to profiles without an age limit.

When you add an updated season pack with the same release name, Torsher can reuse your title choice if the pack includes the earlier episode files and adds a new episode.

## Home videos

The first tile of the <Ui k="home.rows.libraryHomeVideo" /> row, <Ui k="homeVideo.all" />, opens every video in one place:

- **<Ui k="homeVideo.dates" />**: a grid under month headings, newest first. The date comes from the file's metadata, its name or the file time.
- **<Ui k="homeVideo.albums" />**: one card per folder, with the number of videos and the dates. OK opens the album.

A wrong date can be fixed in the panel: open the home video library and its <Ui k="panel.library.files.title" />.

## If something went wrong

- **<Ui k="state.libraryEmpty.title" />.** Nothing is downloaded, kept or connected yet, or the libraries are hidden from your profile.
- **Files from a connected folder disappeared.** The folder or the disk is unavailable. The files come back with it. See [A library folder is unavailable](/docs/troubleshooting#library-offline).
- **<Ui k="release.restricted" />.** Switch to a profile without an age limit, or pick the title in the panel.

## Next

[Mine](/docs/watch/mine): your lists, ratings and collections.
