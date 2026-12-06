---
title: Following
description: "Follows of every profile in the panel: rules, Sonarr and Radarr import, anime absolute episode numbering, automatic cleanup, activity and notifications."
---

# Following

<Ui k="panel.nav.follow" /> in the panel lists every title followed on the server, by any profile. Here you change rules, import monitored titles from Sonarr or Radarr, configure absolute episode numbering for anime, see every release found for an episode and why it was rejected, and follow what the automation did. To start following another title, select <Ui k="panel.follow.chooseInShowcase" />. The showcase opens in a new tab; choose a title and follow it with your profile. See [Follow](/docs/watch/follow).

::: tip What you'll learn
Where to look when an episode doesn't arrive, how to import from Sonarr or Radarr, how to configure anime absolute numbering and automatic cleanup, and which notifications following sends.
:::

## Before you start

- To inspect a follow, first subscribe to a title in the showcase. If the list is empty, <Ui k="panel.follow.chooseInShowcase" /> takes you there. The same action stays available above an existing list.

## The list

Follows are grouped:

- **<Ui k="panel.follow.groups.attention" />.** Episodes that don't fit on the disk, episodes with no releases long after they aired, and releases that look like the title but need your answer.
- **<Ui k="panel.follow.groups.waiting" />.** Something is being searched, held back or downloaded, or the next episode is announced.
- **<Ui k="panel.follow.groups.done" />.** Every aired episode the follow covers is in the library or, with <Ui k="panel.follow.modes.series.notify.title" />, ready to watch.
- **<Ui k="panel.follow.groups.stopped" />.** Paused follows and follows that no profile is subscribed to.

Each row shows the rules in a phrase, the next episode and the state. Click a row to open its card.

## Import from Sonarr or Radarr

Open <Ui k="panel.nav.follow" /> in the panel and select <Ui k="panel.sources.importShort" />. The import reads one Sonarr 4.x or Radarr 5.x–7.x instance using its API v3. Choose an existing profile without an age limit.

1. Enter the address as seen from the Torsher server. Use `http://sonarr:8989` or `http://radarr:7878` on a shared Docker network, or the instance's HTTPS address. Include its URL Base if set, for example `https://media.example/radarr`. The connection uses a direct route. Localhost, the Torsher server's own addresses, proxies and redirects are blocked.
2. Select <Ui k="panel.follow.arrImport.checkAddress" />. For a private address, check the displayed host and IPs and select <Ui k="panel.follow.arrImport.allowConnection" />. Then enter the instance's API key and select <Ui k="panel.follow.arrImport.prepare" />. Torsher uses the key to read the status and title list (up to 1,000 entries and 16 MB per response) and discards it.
3. Review the original titles and their TMDB matches. Only monitored titles qualify. For Sonarr, at least one regular season must be monitored. Partially monitored and ended series, plus Radarr films with a file or unknown file status, are initially unchecked. Select what to add and confirm with <Ui k="panel.sources.importDialog.submit" />.
4. Review the per-title result. An existing follow keeps its state, rules and profiles. If the preview expires or some titles fail, start a fresh preview and try again. Successfully added titles are skipped on the next import.

New follows start paused in <Ui k="panel.follow.modes.series.notify.title" /> mode with Torsher's follow defaults. Use <Ui k="panel.follow.actions.resume" /> on individual follows when you're ready for searching and notifications. Resuming can also make existing files eligible for your [automatic cleanup rules](#library-maintenance). Episodes that air during the pause may be picked up after you resume.

The import carries over titles. Torsher sets its own starting episode and release rules. Sonarr's season and episode selections, external quality profiles and formats, files, queues and download history stay with the original instance.

## A follow's card

Rules apply to every subscribed profile, whether changed in this panel or in the showcase. The form states this before its controls; the profiles listed in the card show who shares the follow.

- **<Ui k="panel.follow.rules.title" />.** The same rules as on the TV, including <Ui k="panel.follow.rules.mode" />: <Ui k="panel.follow.modes.series.download.title" /> or <Ui k="panel.follow.modes.series.notify.title" /> (see [Download or notify](/docs/watch/follow#download-or-notify)), and <Ui k="panel.follow.rules.audio" />: the default source preset or a language for this title (see [Audio language](/docs/watch/follow#audio-language)). <Ui k="follow.studio.title" /> selects automatic, preferred, required or any studio (see [Studio](/docs/watch/follow#studio)). Choose a studio in the searchable list. Names and aliases are supported; typo suggestions require an explicit choice. Typing, clearing the query or closing the list does not change the selection. The studio rule is active for Russian audio; <Ui k="panel.follow.rules.russian" /> is only here. Select <Ui k="panel.follow.rules.save" /> to apply them.
- **<Ui k="panel.follow.card.profiles" />.** The profiles subscribed on the TV.
- **<Ui k="panel.follow.card.episodes" />.** Seasons and episodes the follow covers, with their state: <Ui k="panel.follow.episodeStates.upcoming" />, <Ui k="panel.follow.episodeStates.searching" />, <Ui k="panel.follow.episodeStates.waiting" />, <Ui k="panel.follow.episodeStates.downloading" />, <Ui k="panel.follow.episodeStates.in_library" />, <Ui k="panel.follow.episodeStates.ready" />, <Ui k="panel.follow.episodeStates.no_space" /> or <Ui k="panel.follow.episodeStates.missing" />. Click an episode to see the releases of the last check: <Ui k="panel.follow.candidates.verdicts.grab" /> (<Ui k="panel.follow.candidates.verdicts.picked" /> when the follow only notifies), <Ui k="panel.follow.candidates.verdicts.pending" /> or <Ui k="panel.follow.candidates.verdicts.rejected" />, with the reason in plain words, such as no Russian audio track, no original audio track, a screen recording, or waiting for your voice-over until a set time.
- **<Ui k="panel.follow.candidates.block" />.** Next to a release in that list that wasn't taken, and next to the picked release when the follow only notifies. Torsher never takes it for this title, it goes to the blocklist, and an episode that lost its picked release gets a new one.
- **<Ui k="panel.follow.actions.searchNow" />.** Searches your indexers within a minute, outside the hourly limit. The card shows when the last search was and when the next one is due.
- **<Ui k="panel.follow.actions.pause" />** stops searching and downloading but keeps the rules and the profiles. **<Ui k="panel.follow.actions.delete" />** removes the follow and unsubscribes the profiles. In both cases downloaded files stay in the library. A new profile can subscribe while the follow is paused, but only resuming it in the panel restarts automation.

## Follow a series with absolute episode numbers {#absolute-episode-numbers}

Many anime and some other series release with a running episode number across seasons instead of `SxxEyy`. Set up that numbering once for the series. For example, Torsher can search for release `025` and put it in your library as season 2, episode 1.

Absolute numbering only works in <Ui k="panel.follow.modes.series.download.title" /> mode; it does not run in <Ui k="panel.follow.modes.series.notify.title" /> mode.

1. In <Ui k="panel.nav.follow" />, open the series and in the <Ui k="panel.follow.episodeOrder.title" /> section choose <Ui k="panel.follow.episodeOrder.configure" /> (or <Ui k="panel.follow.episodeOrder.edit" /> if already set).
2. Torsher selects the <Ui k="panel.follow.episodeOrder.order" /> if there is only one. If several are available, choose the order that matches your releases. Choose <Ui k="panel.follow.episodeOrder.findReleases" /> to search your indexers and pick a familiar result from <Ui k="panel.follow.episodeOrder.foundReleases" />. If you already have the full <Ui k="panel.follow.episodeOrder.releaseTitle" />, enter it and choose <Ui k="panel.follow.episodeOrder.check" />. The example release must include a release group tag (such as `[SubGroup]`) and a single absolute episode number without `SxxEyy` or episode ranges.
3. Compare the proposed <Ui k="panel.follow.episodeOrder.episode" /> and release group with the release you know. For example, `025 → S02E01` shows how the selected order numbers the episode. Check the episode name and date and use the release page when a link is available. If the group restarts numbering and you cannot identify the release confidently, leave the order unconfirmed.
4. Choose <Ui k="panel.common.save" /> to confirm. The next search in <Ui k="panel.follow.modes.series.download.title" /> mode uses this order. You can also use <Ui k="panel.follow.actions.searchNow" />.

Reopen the dialog to see which release and episode you used. You can save again after editing the selection or the example.

As episode and season data is added to TMDB and its Absolute order, Torsher picks it up automatically. The same setup applies across season boundaries. Your source, quality and audio rules still apply. The release must contain one main video whose filename confirms the same episode.

### Use your own numbering

Switch to <Ui k="panel.follow.episodeOrder.custom" /> if the TMDB order differs from what your release group uses. If there is no TMDB Absolute order, the dialog opens in this mode.

1. Choose <Ui k="panel.follow.episodeOrder.findReleases" /> and select a release from the group you want to follow (or paste its title manually).
2. Select its season and <Ui k="panel.follow.episodeOrder.episode" /> from the catalog. Review the match and choose <Ui k="panel.common.save" />.

For example, if release `040` is the last episode of season 2, the next search looks for `041` when season 3, episode 1 becomes available. The released numbers must keep increasing by one within the same group and title. Torsher pauses this numbering if TMDB changes the sequence it already verified.

### If a release was skipped

A release group must use the chosen numbering consistently. The catalog can lag behind a release. Releases with explicit season and episode numbers can still be found by the usual follow rules. Use manual selection for releases that reset numbering by part, specials and batches. You can [assign an episode manually](/docs/panel/library#releases-that-weren-t-recognized) to a file in a connected library folder. A suffix such as `v2` or `v3` is allowed on the first copy and does not trigger a replacement.

If the release number could refer to another season, Torsher skips it. Open the episode in the follow's card to see the rejected release. Choose a release with an explicit season and episode number, or match the file manually in the library.

To remove the saved order, reopen <Ui k="panel.follow.episodeOrder.title" /> and select <Ui k="panel.follow.episodeOrder.disable" />. Completed library imports stay in place.

## Remove watched downloads automatically {#library-maintenance}

Set up <Ui k="panel.maintenance.commonRule" /> once in <Ui k="panel.nav.settings panel.settings.nav.storage" />. It covers all current and future followed titles. Use <Ui k="panel.maintenance.preview" /> to see which groups qualify before saving. Automatic deletion requires the separate <Ui k="panel.maintenance.execution" /> switch, initially off.

To keep one series indefinitely or give it a different retention period, select <Ui k="panel.maintenance.addRule" /> in Storage. The follow card’s <Ui k="panel.maintenance.configure" /> opens the same form for that title. An exception with deletion off protects the title. <Ui k="panel.maintenance.useCommon" /> removes the exception after confirmation.

Set <Ui k="panel.maintenance.days" /> and <Ui k="panel.maintenance.profiles" />, initially all profiles. Every selected profile must have marked the movie or every episode in a file as watched. The period starts from the latest of those watched dates and any profile's last playback. Watching again postpones removal. Adding or removing a profile pauses the rule until the owner reviews its selection.

For series, <Ui k="panel.maintenance.keepLast" /> can protect the latest N available episodes. This keeps a minimum, rather than limiting the library to N episodes: unwatched episodes stay too. Episodes still downloading do not displace available ones. Specials and uncertain matches are excluded.

Only new files automatically downloaded by following, with a known history, can qualify. Existing collections, manual downloads, connected folders and home videos are excluded. A favorite in any profile protects the whole title. <Ui k="panel.maintenance.protect" /> protects an automatically saved group of files, including one whose torrent has already left the cache.

The preview lists every reason a group is kept. Cleanup removes whole eligible torrent groups: one protected or unwatched episode keeps the entire pack. Seeding goals must be met; unlimited seeding prevents cleanup. Pausing or removing a follow prevents new cleanup operations.

Eligible groups wait at least 24 hours before removal. Changing a rule, removing protection or watching again restarts eligibility checks. Cleanup preserves watch history and prevents the removed episodes from being downloaded automatically again. <Ui k="panel.follow.actions.searchNow" /> does not clear that choice; use <Ui k="panel.maintenance.redownload" /> for an episode to allow it again.

::: warning Removal is permanent
There is no trash or undo. A database backup does not contain the video files. Torsher protects its own active playback, including paused sessions, but cannot see playback through another application such as Jellyfin or Plex. Keep automatic cleanup off if those applications need uninterrupted access to the shared files.
:::

Sizes in the preview are estimates by volume. Hard links, shared blocks and files open in other applications can change how much disk space is actually freed. Cleanup is independent of the cache limit and does not guarantee a maximum library size.

When a follow is waiting, its status shows the episode, the quality and audio of the held release when known, the preferred version and the deadline.

Tracked season topics are searched even when the catalog has no new episode listed. An incomplete topic whose version changed within the last 30 days is checked every 12 hours; other topics are checked every 3 days. Other search reasons can run sooner. These checks share the hourly search budget and pause when an indexer asks the server to wait.

## Activity

<Ui k="panel.follow.activity.title" /> opens from the button at the top of <Ui k="panel.nav.follow" />. Filter it by title and by event.

- **<Ui k="panel.follow.activity.tabs.queue" />.** Releases held back and until when, downloads of followed titles with their progress, and episodes waiting for space.
- **<Ui k="panel.follow.activity.tabs.history" />.** What Torsher found, downloaded, replaced, rejected and searched, for 90 days. A release that looks like the title but isn't certain has two buttons: <Ui k="panel.follow.unsure.confirm" /> remembers its name for this title and passes it to the automation, <Ui k="panel.follow.unsure.dismiss" /> drops it.
- **<Ui k="panel.follow.activity.tabs.blocklist" />.** Releases that stalled (no peers and no progress for 6 hours, kept out for 7 days), releases whose files lack episodes the name promises (when only some are missing, the row lists them, and only those are kept out), and releases you declined. Select <Ui k="panel.follow.blocklist.remove" /> to let one be taken again.

## Settings

<Ui k="panel.nav.settings panel.settings.nav.follow" />:

- **<Ui k="panel.settings.follow.rss.title" />.** Every 15 minutes by default, from 10 to 120 minutes. 0 turns the feed off, and follows find releases by targeted searches only.
- **<Ui k="panel.settings.follow.budget.title" />.** 20 by default, from 1 to 60. Fewer searches are gentler on your indexers.
- **<Ui k="panel.settings.follow.defaults.title" />.** Mode, the wait for series (a day by default) and movies (3 days), and the quality rule for new follows. Existing follows keep their rules. Language and translation-type priorities are managed in [Source presets](/docs/watch/sources#set-source-preferences).

Each indexer's card in <Ui k="panel.nav.sources" /> has a <Ui k="panel.sources.feed.label" /> line: when the feed was last read, and a switch to turn it off for that indexer. For indexers imported from Prowlarr the switch shows <Ui k="panel.sources.feed.managed" />: Torsher reads the feed if Prowlarr says the indexer supports it. An indexer that returns no feed three times in a row is tried again a week later.

## Notifications

Following uses the same notifications as the rest of the server. See [Settings](/docs/panel/settings).

| Notification | Where it goes |
| --- | --- |
| Episodes in the library, one message per title | Channels with the <Ui k="panel.notifications.groups.follow" /> group, and the panel bell |
| Episodes ready to watch, one message per title, for follows that only notify | Channels with the <Ui k="panel.notifications.groups.follow" /> group, and the panel bell |
| <Ui k="notifications.follow.missing.title" />: an episode aired a while ago and has no releases | Channels with the <Ui k="panel.notifications.groups.follow" /> group, and the panel bell |
| <Ui k="notifications.follow.waiting.titleVoice" />, <Ui k="notifications.follow.otherVoice.title" />, <Ui k="notifications.follow.upgraded.title" />, <Ui k="notifications.follow.topicUpdated.title" /> | The panel bell only |
| Not enough space for followed episodes; an indexer limiting or failing requests for over 6 hours | <Ui k="panel.nav.overview" /> as a problem, and channels with the <Ui k="panel.notifications.groups.problems" /> group |

New channels get the <Ui k="panel.notifications.groups.follow" /> group turned on. Downloads of followed titles don't send a separate finished-download notification.

## If something went wrong

- **An episode stays <Ui k="panel.follow.episodeStates.searching" />.** Open it in the card: an empty list means no indexer returned a release yet; rejected releases show why. Check that your indexers answer in <Ui k="panel.nav.sources" />, then select <Ui k="panel.follow.actions.searchNow" />.
- **<Ui k="panel.follow.episodeStates.no_space" />.** Free up space or change the limits in <Ui k="panel.nav.settings panel.settings.nav.storage" />. The download starts by itself; kept files are never removed to make room.
- **A wrong release was taken.** Remove its download in <Ui k="panel.nav.torrents" />. A release that is already taken has no <Ui k="panel.follow.candidates.block" /> button.
- **Releases of a title are never recognized.** Look in <Ui k="panel.follow.activity.tabs.history" /> for releases marked as not certain and confirm the right ones.

## Next

[Settings](/docs/panel/settings) for notification channels, or [Follow](/docs/watch/follow) for what the TV shows.
