import { del, get, post, unavailable } from '@torsher/demo/router'

// Гостевой доступ и ссылки выдаёт работающий сервер.
post('/api/guests/invitations/accept', unavailable)
post('/api/guests/reset/accept', unavailable)
post('/api/guests/pairing', unavailable)
post('/api/guests/pairing/claim', unavailable)
post('/api/guests/pairing/confirm', unavailable)
post('/api/guests/:id/pairing/confirm', unavailable)
post('/api/guests/signin', unavailable)
post('/api/guests/signout', unavailable)
get('/api/guests/me', unavailable)
get('/api/guests/me/devices', unavailable)
del('/api/guests/me/devices/:id', unavailable)
get('/api/guest-requests', unavailable)
post('/api/guest-requests', unavailable)
del('/api/guest-requests/:id', unavailable)
post('/api/guest-requests/owner/:id/preview', unavailable)
post('/api/guest-requests/owner/:id/start', unavailable)
