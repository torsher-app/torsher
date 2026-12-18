import { del, get, post, put, unavailable } from '@torsher/demo/router'

// Гостевой доступ и ссылки выдаёт работающий сервер.
get('/api/guests', unavailable)
post('/api/guests/invitations', unavailable)
del('/api/guests/invitations/:id', unavailable)
put('/api/guests/:id', unavailable)
post('/api/guests/:id/disable', unavailable)
post('/api/guests/:id/reset', unavailable)
get('/api/guests/:id/devices', unavailable)
post('/api/guests/:id/pairing/confirm', unavailable)
del('/api/guests/:id/devices/:deviceId', unavailable)
get('/api/guest-requests/owner', unavailable)
post('/api/guest-requests/owner/:id/decline', unavailable)
post('/api/guest-requests/owner/:id/observe', unavailable)
