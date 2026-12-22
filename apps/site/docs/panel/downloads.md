---
title: Downloads
description: "Every torrent and Usenet job on the server: states and filters, adding a magnet link or a .torrent file, choosing files, keeping, private seeding rules, disk cleanup and troubleshooting."
---

# Downloads

<Ui k="panel.nav.torrents" /> lists every torrent on the server — what you watch on the TV, what you chose to download, and what you added here by hand — as well as submitted [Usenet downloads](#usenet-downloads) when SABnzbd is connected. Here you see the progress, keep a torrent or let the cache remove it, fix its title and delete it.

::: tip What you'll learn
What each state means, how to add a torrent from the panel, the difference between the cache and a kept torrent, and what to do when a download doesn't move.
:::

## The cache and kept torrents

Every torrent is either in the cache or kept:

- **In the cache.** Something you only watched. Only the parts you watch are downloaded. When the cache is full or space runs out, the torrent opened longest ago is removed first. The order is in <Ui k="panel.nav.settings panel.settings.nav.storage" />, card <Ui k="panel.settings.storage.queue.title" />.
- **Kept.** Started files download in full and are protected from cache eviction. Finished files go to the library, so the showcase shows them as yours. Manual downloads and explicit keep actions are also protected from [automatic library cleanup](/docs/panel/follow#library-maintenance); new downloads saved by following can have an owner-enabled retention rule.

The TV does the same with its download and keep actions, see [Download and keep](/docs/watch/download-keep).

## The list

Torrents are grouped by state: <Ui k="panel.torrents.groups.attention" />, <Ui k="panel.torrents.groups.active" />, <Ui k="panel.torrents.groups.paused" />, <Ui k="panel.torrents.groups.seeding" />, <Ui k="panel.torrents.groups.complete" /> and <Ui k="panel.torrents.groups.idle" />. Each row shows the title, size and number of files, the state, and the progress.

| State | What it means |
| --- | --- |
| <Ui k="panel.torrents.states.watching" /> | Someone is playing it right now. |
| <Ui k="panel.torrents.states.queued" /> | Waits for the downloads ahead of it. You can already watch it. |
| <Ui k="panel.torrents.states.downloading" /> | Downloading. |
| <Ui k="panel.torrents.states.stalled" /> | Nobody is seeding it right now. It continues as soon as peers appear. |
| <Ui k="panel.torrents.states.trackerError" /> | The tracker did not respond or rejected the announce. |
| <Ui k="panel.torrents.states.paused" /> | You paused it. |
| <Ui k="panel.torrents.states.pausedStorage" /> | Free space is below the reserve: the download waits for space. |
| <Ui k="panel.torrents.states.seeding" /> | Downloaded and uploading to other peers. |
| <Ui k="panel.torrents.states.complete" /> | Downloaded and not seeding. |
| <Ui k="panel.torrents.states.partial" /> | Only the watched parts are on disk. |
| <Ui k="panel.torrents.states.idle" /> | Nothing is downloading. |
| <Ui k="panel.torrents.states.resolving" /> | A magnet link waits for the file list from peers. |
| <Ui k="panel.torrents.states.failed" /> | Peers didn't send the file list. |

Above the list:

- **Filters.** <Ui k="panel.torrents.filters.all" />, <Ui k="panel.torrents.filters.active" />, <Ui k="panel.torrents.filters.paused" />, <Ui k="panel.torrents.filters.seeding" />, and <Ui k="panel.torrents.filters.cache" /> for torrents in the cache that have something on disk. Each shows how many torrents it has.
- **Search** by torrent name.
- **Totals.** On a wide screen, the total speed and how much of the cache limit is used. Click them to open <Ui k="panel.settings.nav.storage" />.

## Add a torrent

1. Select <Ui k="panel.torrents.add" />.
2. Choose <Ui k="panel.torrents.addDialog.downloadMode" /> to download files in full, or <Ui k="panel.torrents.addDialog.watchMode" /> to load data only as someone watches.
3. Choose <Ui k="panel.torrents.addDialog.magnetTitle" /> and paste it, or <Ui k="panel.torrents.addDialog.fileTitle" /> and pick a file up to 8 MB.
4. Submit the form.

With <Ui k="panel.torrents.addDialog.downloadMode" />, a torrent containing one video starts downloading in full. For several videos, the card opens with the videos checked: adjust the selection and select <Ui k="panel.torrents.card.downloadAction" />. A magnet link waits for peers to send its file list.

With <Ui k="panel.torrents.addDialog.watchMode" />, the card opens without selecting files or starting a full download, including after a magnet receives its file list. Check the recognized title, confirm a suggestion or use [Set the title](#set-the-title). Follow the title link to open its showcase card. Other profiles can then watch its accessible files from the same title or choose the added torrent in <Ui k="sources.title" />, even without an indexer.

A torrent already on the server opens its existing card. Adding it again does not change its storage mode or selected files. For a first check, free films such as Big Buck Bunny or Sintel work well.

### Update an added torrent

Use this when a manually added season gets a new torrent containing more episodes.

1. Open the torrent's card and select <Ui k="panel.torrents.update.action" />.
2. Provide the new .torrent file or magnet link and select <Ui k="panel.torrents.update.prepare" />.
3. Wait for the file list. Review the added, removed and changed files and the files proposed for reuse and the estimated download size.
4. Select <Ui k="panel.torrents.update.action" />.

An active stream or another file operation can delay the update. The dialog shows its current status; closing it does not cancel a confirmed update. Reopen it to check progress. <Ui k="panel.torrents.update.cancelOperation" /> stops the operation while cancellation is still safe; <Ui k="panel.common.close" /> only hides the window. Before confirming, <Ui k="panel.common.cancel" /> discards the draft. If safe replacement is unavailable, the previous torrent and its data remain available.

The title match, viewing progress, storage mode, matched file selection, priorities and pause state are preserved. Newly added episodes become available for playback; select them separately if you want a full download. Torsher does not poll external torrent pages for updates.

## A torrent's card

Click a row to open its card on the right.

- **Status, size, speed, peers and seeding.** How much has been uploaded, the ratio, and why seeding stopped, if it did.
- **<Ui k="panel.torrents.card.title" />.** The movie or series the torrent belongs to. See [Set the title](#set-the-title).
- **<Ui k="panel.torrents.card.wanted" />.** How many files download in full, or <Ui k="panel.torrents.card.wantedNone" />.
- **<Ui k="panel.torrents.card.storage" />.** Whether the torrent is in the cache, kept, or already in the library.
- **<Ui k="panel.torrents.card.details" />.** Expand to see the <Ui k="panel.torrents.card.infoHash" />, <Ui k="panel.torrents.card.added" /> and <Ui k="panel.torrents.card.watched" />.
- **<Ui k="panel.torrents.card.files" />.** Check files and select <Ui k="panel.torrents.card.downloadAction" />: checked files download in full and the torrent becomes kept, the rest download only while watched. The play button next to a video opens it in the showcase.
- **Download order.** Episodes download one after another, so the first episode is ready to watch long before the season finishes. As soon as you check an unfinished file, use the priority button next to its play button: <Ui k="panel.torrents.priorityHigh" /> downloads it sooner, <Ui k="panel.torrents.priorityMedium" /> follows episode order (the default), and <Ui k="panel.torrents.priorityLow" /> waits until the other selected files finish. The button shows an up chevron, a dot or a down chevron; its menu includes the level names. For newly checked files, priorities apply together with <Ui k="panel.torrents.card.downloadAction" />. For files already selected for downloading, changes apply immediately. Applied priorities survive a restart. Playback can still read a file at any priority. The file that is downloading now is marked <Ui k="panel.torrents.downloadingFirst" />.

The compact action row at the bottom contains download, keep and update actions. The keep action shows its label next to the pin. The **More** menu contains the journal, deletion and removal from the library. On narrow screens, all three primary actions use icons with accessible labels:

- **<Ui k="panel.torrents.card.downloadAction" />.**
- **<Ui k="panel.torrents.keep" />** moves the torrent out of the cache. **<Ui k="panel.torrents.unkeep" />** returns it to the cache. Public torrents stop downloading selected files. Private torrents continue their full download and retain any active seeding requirement.
- **<Ui k="panel.torrents.update.action" />** checks a replacement torrent before applying it.
- **<Ui k="panel.torrents.removeLibrary" />,** when files are already in the library.
- **<Ui k="panel.nav.logs" />** opens the journal filtered to this torrent.
- **<Ui k="panel.common.delete" />.**

### Seeding rule for one torrent

A kept torrent has <Ui k="panel.torrents.card.seedRule" /> in its card. By default it follows the rule in <Ui k="panel.nav.settings panel.settings.nav.torrent" />. Choose another one for this torrent only: <Ui k="panel.settings.torrent.seedRule.modes.always" />, <Ui k="panel.settings.torrent.seedRule.modes.ratio" />, <Ui k="panel.settings.torrent.seedRule.modes.time" /> or <Ui k="panel.settings.torrent.seedRule.modes.never" />, and select <Ui k="panel.common.save" />. While a torrent downloads or someone watches it, it always seeds.

### Seeding requirements

A private torrent downloads in full and uses one tracker. When you start playback, the file you watch gets priority. The server reserves space for the full download before starting the private session.

Open the torrent's card to see <Ui k="panel.torrents.privatePolicy.requirement" />, including any release and source minimums. While the requirement is active, the cache and automatic library cleanup protect the torrent and its files. After it is met, the usual seeding rule and cache settings apply.

Ratio and seeding time are local estimates. Time counts only after the engine verifies the full download and the tracker accepts a complete announce, and it stops advancing while the torrent is paused. The tracker decides how it credits seeding. When the rules are unknown, protection stays active until you confirm removal.

### Set the title

Torsher recognizes the movie or series by the torrent name. If it isn't sure, the card says which title it looks like:

- <Ui k="panel.torrents.match.confirm" /> accepts the suggestion.
- <Ui k="panel.torrents.match.fix" /> (or <Ui k="panel.torrents.match.change" />) opens a catalog search. Pick the title and select <Ui k="panel.common.save" />, or select <Ui k="panel.torrents.match.notTitle" /> for anything else.

A torrent without a title still plays from its file buttons, but it does not appear under a catalog title for other viewers and its files do not go to the library.

## Pause, resume and other actions

The pause button and the actions menu sit at the end of each row:

- <Ui k="panel.torrents.pause" /> and <Ui k="panel.torrents.resume" />.
- <Ui k="panel.torrents.keep" /> or <Ui k="panel.torrents.unkeep" />.
- <Ui k="panel.torrents.retry" />, for a magnet link that didn't get its file list.
- <Ui k="panel.common.delete" />.

## Delete a torrent

Select <Ui k="panel.common.delete" /> and choose:

- <Ui k="panel.torrents.deleteDialog.withFiles" />: frees the space on disk.
- <Ui k="panel.torrents.deleteDialog.keepFiles" />: the files stay on disk, but Torsher stops counting them and never deletes them automatically.

Either way, the engine stops downloading and seeding it. Files already in the library stay there. To free that space, remove them from the library first.

For a private torrent with an active seeding requirement, check the warning in the dialog before confirming. Removing the torrent can count as a hit-and-run under the tracker's rules.

### Clean up by title {#disk-cleanup}

Open <Ui k="panel.torrents.cleanup.title" /> from <Ui k="panel.nav.torrents" /> or from <Ui k="panel.library.managed" /> in <Ui k="panel.nav.library" />. Search for a movie or series and select the titles to remove. One title can contain several torrents and library files, including files whose torrents are already gone.

Select <Ui k="panel.maintenance.preview" /> to review the files and the torrents that will stop. Then select <Ui k="panel.torrents.deleteDialog.withFiles" />. The estimate counts shared hard links once when all their links are selected. Actual space freed can vary with the filesystem. Connected folders stay read-only.

### Remove from the library

<Ui k="panel.torrents.removeLibrary" /> removes the torrent's files from the library. The torrent goes back to the cache and is removed when the cache fills up.

::: warning When the torrent is no longer on disk
If the torrent's own files are already gone, the library files are the only copy, and removing them deletes them for good. The dialog says so.
:::

## Restart the engine

<Ui k="panel.torrents.restartEngine" /> in the top bar restarts the torrent engine when it seems stuck. Playback pauses for a few seconds and then picks up on its own. The button is unavailable while the engine is starting or not running.

## Usenet downloads

<Ui k="usenet.downloads" /> shows jobs submitted by Torsher. Wait for import before opening a finished file from the library. Pause, resume and remove external jobs in SABnzbd.

If Torsher loses contact when sending a job, use <Ui k="usenet.reconcile" /> after the connection returns. Use <Ui k="usenet.release" /> only after checking that the job is absent from the SABnzbd queue and both parts of its history. When the archive is present but import cannot read it, correct the mount or its permissions and reconcile the existing job.

[Set up Newznab and SABnzbd](/docs/setup/indexers#usenet-with-sabnzbd).

## If something went wrong

- **<Ui k="panel.torrents.states.stalled" />.** Nobody is seeding the torrent. Choose another release with more seeders, see [Playback waits for peers](/docs/troubleshooting#waiting-for-peers).
- **<Ui k="panel.torrents.states.trackerError" />.** The tracker did not respond or rejected the torrent (for example, an invalid passkey or unregistered torrent). Check tracker availability, indexer settings or refresh the `.torrent` file.
- **<Ui k="panel.torrents.errorTitles.sessionConflict" />.** This torrent is already added with a different tracker or key. Remove the existing torrent in the panel and add it again.
- **<Ui k="panel.torrents.states.failed" />.** Check the magnet link and select <Ui k="panel.torrents.retry" />, or add the `.torrent` file instead. See [The torrent has no file list](/docs/troubleshooting#no-file-list).
- **<Ui k="panel.torrents.states.pausedStorage" />.** Everything in the cache is being watched or kept, so nothing can be freed. Delete what you don't need or lower the reserve, see [Not enough free space](/docs/troubleshooting#low-space). The download resumes by itself.
- **A banner says the engine isn't running.** Torrents can't be added or watched. See [The torrent engine isn't running](/docs/troubleshooting#engine).
- **<Ui k="panel.torrents.errorTitles.invalid" />.** The link or the file isn't a valid torrent. A magnet link starts with `magnet:?xt=urn:btih:`.

## Next

- [Following](/docs/panel/follow), for series that download by themselves.
- [Settings](/docs/panel/settings#torrent), for speed limits, the queue and seeding.
