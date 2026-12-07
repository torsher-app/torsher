---
title: Home Assistant
description: Dim the lights during Torsher playback with a local Home Assistant webhook, or show Torsher availability in Homepage.
---

# Home Assistant

Dim a room's lights when playback starts on a paired Torsher device. The example restores a scene you choose when playback pauses, ends, or can no longer be confirmed. If two tabs on the same device are playing, the lights stay dim until both stop playing.

## Connect a device

1. [Pair the device](/docs/tv/connect) using its connection code. The webhook covers regular playback from the library and torrent files in the paired browser, webOS or Android TV showcase. Use an Android TV app release with playback webhook support. The channel covers the household profiles that use that device. The payload contains device and session IDs, times and playback state. It contains no titles, profile names or stream URLs. Guest, Watch Together, HTTP add-on and Jellyfin playback are excluded.
2. In Home Assistant, create two scenes for the same lights, one for viewing and one for normal use. In `secrets.yaml`, set `torsher_living_room_webhook_id` to a new, long random string. Give each room a different secret.
3. Add the configuration below and replace the example scene IDs and device ID. Keep Home Assistant's Webhook integration enabled. In a minimal configuration without `default_config`, add a top-level `webhook:` entry. If you already have `timer`, `input_boolean`, `input_text` or `automation` sections, merge the relevant entries into them. If you use `automation: !include automations.yaml`, add the list entry to that file.
4. In Torsher, open <Ui k="panel.nav.settings panel.settings.nav.notifications" />, select <Ui k="panel.notifications.add" /> and choose <Ui k="panel.notifications.playback.kind" />. Select the paired device and enter the webhook address, for example `http://homeassistant:8123/api/webhook/<YOUR_SECRET_ID>`. Use <Ui k="panel.notifications.playback.checkAddress" />, review the resolved private addresses and select <Ui k="panel.notifications.playback.confirmAddresses" />. Save and enable the channel.
5. Open a movie and check the Home Assistant automation trace and lights. Pause and resume, then exit. A channel test sends `webhook.test` without changing the lights. Home Assistant can answer HTTP 200 for a mismatched secret or a rejected source address. Use the trace to confirm Home Assistant received the event.

::: tip Connecting containers
Use the Home Assistant service name on a shared private Docker network, or its LAN address as seen by Torsher. A container's localhost points to itself. For the webhook, keep `local_only: true`. If you use a reverse proxy, [configure trusted proxies](https://www.home-assistant.io/integrations/http/#reverse-proxies) for your deployment. Use plain HTTP only on your trusted private network. If Torsher uses a proxy by default, add a direct route for the Home Assistant host in [Network](/docs/setup/network). Backups without a password exclude playback webhook channels (recreate the channel after restoring one); after restoring a password-protected backup, or if the approved address changes, check and confirm the address again before enabling the channel. Keep the entire webhook address private and rotate the secret if it is exposed.
:::

## Automation example

The example uses a timer for the last confirmed state. It applies the normal scene only after this automation has applied the dim scene. If you change the lights by hand while watching, the example still restores the configured normal scene.

```yaml
timer:
  torsher_living_room:
    restore: true

input_boolean:
  torsher_living_room_dimmed: {}

input_text:
  torsher_living_room_last_event:
    max: 64

automation:
  - id: torsher_living_room_lights
    alias: Torsher living room lights
    mode: queued
    triggers:
      - trigger: webhook
        id: playback
        webhook_id: !secret torsher_living_room_webhook_id
        allowed_methods: [POST]
        local_only: true
      - trigger: event
        id: expired
        event_type: timer.finished
        event_data:
          entity_id: timer.torsher_living_room
      - trigger: homeassistant
        id: startup
        event: start
    actions:
      - choose:
          - conditions: "{{ trigger.id == 'playback' }}"
            sequence:
              - variables:
                  message: '{{ trigger.json | default({}) }}'
              - condition: template
                value_template: >-
                  {{ message is mapping and message.get('version') == 1
                     and message.get('deviceId') == 'REPLACE_WITH_DEVICE_ID'
                     and message.get('event') in [
                       'playback.started', 'playback.paused', 'playback.resumed',
                       'playback.stopped', 'playback.completed', 'playback.state'
                     ]
                     and message.get('state') is mapping
                     and message.state.get('playing') is boolean }}
              - variables:
                  event_time: '{{ as_timestamp(message.occurredAt, 0) }}'
                  valid_until: "{{ as_timestamp(message.state.get('validUntil'), 0) }}"
                  received_at: '{{ as_timestamp(now()) }}'
                  previous_time: >-
                    {{ as_timestamp(states('input_text.torsher_living_room_last_event'), 0) }}
              - condition: template
                value_template: >-
                  {{ previous_time < event_time and received_at - 60 <= event_time
                     and event_time <= received_at + 5 }}
              - if:
                  - condition: template
                    value_template: '{{ message.state.playing }}'
                then:
                  - condition: template
                    value_template: >-
                      {{ received_at < valid_until <= event_time + 45 }}
                  - action: timer.start
                    target:
                      entity_id: timer.torsher_living_room
                    data:
                      duration: >-
                        {{ '%02d:%02d:%02d' | format(
                          0, 0, [1, (valid_until - as_timestamp(now()))
                          | round(0, 'ceil') | int] | max) }}
                  - if:
                      - condition: template
                        value_template: "{{ is_state('input_boolean.torsher_living_room_dimmed', 'off') }}"
                    then:
                      - action: scene.turn_on
                        target:
                          entity_id: scene.living_room_dimmed
                      - action: input_boolean.turn_on
                        target:
                          entity_id: input_boolean.torsher_living_room_dimmed
                else:
                  - action: timer.cancel
                    target:
                      entity_id: timer.torsher_living_room
              - action: input_text.set_value
                target:
                  entity_id: input_text.torsher_living_room_last_event
                data:
                  value: '{{ message.occurredAt }}'
      - condition: template
        value_template: "{{ is_state('input_boolean.torsher_living_room_dimmed', 'on') }}"
      - condition: template
        value_template: "{{ not is_state('timer.torsher_living_room', 'active') }}"
      - action: scene.turn_on
        target:
          entity_id: scene.living_room_normal
      - action: input_boolean.turn_off
        target:
          entity_id: input_boolean.torsher_living_room_dimmed
```

Set `REPLACE_WITH_DEVICE_ID` to the paired device ID shown in the channel settings. Keep the Torsher and Home Assistant clocks in sync. Active playback updates the timer without reapplying the dim scene. If Torsher, the player or the link between services goes away, the timer clears the last active state. Home Assistant also checks the timer when it starts, since an expiry during downtime would otherwise be missed.

See [Webhooks](https://www.home-assistant.io/triggers/webhook/) and [Timer](https://www.home-assistant.io/integrations/timer/) in Home Assistant.

## Look up Torsher in Homepage

To show whether Homepage can reach Torsher, add a service entry and use the built-in health route. The example assumes both containers are on a shared network. Set `href` to the URL you open from your browser.

```yaml
- Media:
    - Torsher:
        href: http://torsher.example/
        siteMonitor: http://torsher:8080/api/health
```

The check reports HTTP availability. See [Homepage Site Monitor](https://gethomepage.dev/configs/services/#site-monitor).
