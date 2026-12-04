import { post, unavailable } from '@torsher/demo/router'

for (const path of [
  'rooms',
  'join',
  'join/status',
  'admission',
  'invitation',
  'status',
  'clock',
  'command',
  'report',
  'leave',
  'kick',
])
  post(`/api/watch-together/${path}`, unavailable)
