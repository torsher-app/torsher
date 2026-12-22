---
title: Profiles and PIN
description: "Profiles for each member of the household: choosing one on the TV, PIN, profile language and what the age limit does today."
---

# Profiles and PIN

Each member of the household can have a profile: their own diary, watch positions, notes, rewatches, lists, ratings and showcase language. Profiles are created in the control panel and picked on the TV.

::: tip What you'll learn
How to choose and switch profiles on the TV, protect a profile with a PIN, set its language, and what an age limit does today.
:::

## Choose a profile on the TV

When a device connects, or when nobody is selected, the TV asks <Ui k="profiles.title" />. If the server has only one profile and it has no PIN, the TV picks it by itself.

Select an avatar and press OK. A profile with a lock asks for its PIN first.

The device remembers the profile. Next time the TV opens straight on the home screen.

## Switch profiles

Your avatar and name are near the bottom of the side menu. Select them to return to <Ui k="profiles.title" /> and pick another profile. The showcase reloads for the new viewer: Back doesn't return to the previous viewer's screens.

## What a profile keeps

| Per profile | Per device, shared by profiles |
|---|---|
| Diary, watch positions, rewatches and notes | <Ui k="settings.screensaver" /> |
| <Ui k="mine.sections.watchlist" />, <Ui k="mine.sections.favorites" />, ratings, watched and dropped titles | Sort and filters on <Ui k="sources.title" /> |
| Showcase language and last chosen Mine section | Recent searches |
| Subtitle size, background, position and color, <Ui k="player.settings.autoNext" /> | |
| Service ratings on posters, Simkl sync and MDBList Watch later lists | |

Mine filters are remembered on the device separately for each profile. Diary and title notes are stored on the server and follow the profile between devices.

Collections, the library and [following](/docs/watch/follow) are shared by the household.

## Create a profile

In the panel, open <Ui k="panel.nav.people" /> and select <Ui k="panel.people.profiles.add" />. Fill in:

- **<Ui k="panel.people.profileDialog.name" />** and **<Ui k="panel.people.profileDialog.color" />**: the avatar is the first letter on that color.
- **<Ui k="panel.people.profileDialog.language" />**: see below.
- **<Ui k="panel.people.profileDialog.ageLimit" />**: see below.
- **<Ui k="panel.people.profileDialog.pin" />**: optional, 4 digits.
- **<Ui k="panel.people.profileDialog.posterRating" />**: which service ratings appear on posters, for example TMDB.

One profile is marked <Ui k="panel.people.profiles.default" />: the panel owner and TVs without a selected profile watch as it. See [Profiles and devices](/docs/panel/profiles-devices).

Changes reach the TV the next time it loads the profile.

## PIN

A PIN keeps others from switching to a profile. Set it when you create the profile, or later from the profile's menu: <Ui k="panel.people.profiles.setPin" />, <Ui k="panel.people.profiles.changePin" /> or <Ui k="panel.people.profiles.removePin" />.

On the TV, type the four digits with the remote's number keys or on the keypad on screen. The fourth digit checks the PIN. Back erases a digit, and with no digits it goes back to the profiles.

Five wrong attempts lock the profile on that TV for 5 minutes. Other devices are not affected.

In [For Two](/docs/watch/mine#for-two), a protected profile uses its PIN once to allow matching Watch later movies with a specific household profile. You can revoke permission in that section. Changing the PIN clears existing permissions involving this profile.

## Profile language

The showcase language sets the interface and the descriptions of titles on the TV: English, Russian or Simplified Chinese. With <Ui k="panel.people.profiles.deviceLanguage" />, the TV uses its own language if Torsher has it, and English otherwise.

## Age limit

An age limit can be 6+, 12+, 16+ or 18+. Titles rated at or above that age, and titles without a known rating, are hidden. This applies to catalog lists, direct title links, followed titles and playback, including Jellyfin-compatible clients. Home videos and unrecognized downloads are hidden too.

The rating uses Russia (RU), with US ratings only when no nonempty RU rating is available. PG and TV-PG use age 10; NC-17 uses age 18. Changing the interface language does not change access. If the classification cannot be loaded, the title stays hidden.

Only confidently matched sources are shown to a profile with an age limit.

Existing progress, followed titles and shared files are kept. Automatic downloads continue; another profile can still use them. A limited profile cannot change shared follow rules or match downloads to titles. The owner’s panel catalog remains available for administration.

After an update, reopen an already open player if its old stream link no longer works.

## Delete a profile

In the profile's menu in the panel, delete it and choose what happens to its personal data: move it to another profile or delete it. This includes diary entries, positions, lists, ratings, notes and Mine preferences. Connected Simkl sync and MDBList external lists for that profile are removed when the profile is deleted. If the move reports conflicting personal data, both profiles stay in place so you can resolve the conflict or choose another action. Devices that used the profile switch to the default one, or ask <Ui k="profiles.title" /> if the default profile has a PIN.

## If something went wrong

- **Wrong PIN.** The TV shows how many attempts are left. Forgot the PIN? Set a new one in the panel with <Ui k="panel.people.profiles.changePin" />.
- **Too many attempts.** Wait for the time shown on the TV, then try again.
- **<Ui k="profiles.pin.error" />** The server didn't answer. Check that it's running and try again.
- **The TV suddenly asks who's watching.** The profile was deleted, or the default profile got a PIN. Pick a profile.

## Next

[Follow](/docs/watch/follow): new episodes download into your library on their own.
