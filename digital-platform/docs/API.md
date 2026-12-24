# دليل REST API وأحداث WebSocket — منصة ديجيتال

## نقاط عامة (بدون مصادقة)
- `GET /api/health` — حالة الخادم وحجم قاعدة البيانات.
- `GET /api/version` — إصدار التطبيق ونسخة API و`runtimeVersion`.
- `GET /api/config/remote` — `Feature Flags`, وضع الصيانة، حدود الرفع والمعدل، ومزود الذكاء النشط.
- `GET /api/media/:filename` — خدمة الوسائط المحفوظة محلياً على قرص الخادم (`server/uploads/`).
- `GET /api/public/events/:code` / `POST /api/public/events/:code/rsvp` — عرض الفعالية ورد الضيف بدون حساب.
- `POST /api/public/calls/:code/join` — طلب انضمام ضيف لرابط مكالمة عبر غرفة الانتظار.

## مسارات مصدّقة (`/api/v1` — تتطلب `Authorization: Bearer <SUPABASE_ACCESS_TOKEN>`)
- **الحساب والأجهزة:** `GET /me`, `PATCH /me/profile`, `PATCH /me/settings`, `DELETE /me`, `POST /devices/register`, `GET /devices/linked`, `POST /devices/link`, `DELETE /devices/linked/:id`.
- **المستخدمون والمفاتيح والوسائط المحلية:** `GET /users/search`, `POST/DELETE /users/:targetId/block`, `POST /keys/publish`, `GET /keys/:userId`, `POST /media/upload`, `DELETE /media/:filename`.
- **المحادثات والرسائل:** `GET /conversations`, `POST /conversations/direct`, `POST /conversations/ai`, `GET/POST /conversations/:id/messages`, `PATCH /conversations/:id/prefs`, `POST /conversations/:id/read`, `POST /conversations/:id/delivered`, `POST /conversations/:id/clear`, `POST /conversations/:id/schedule`, `GET /scheduled`, `DELETE /scheduled/:id`, `PATCH/DELETE /messages/:messageId`, `POST /messages/:messageId/reaction`, `POST /messages/:messageId/pin`, `POST /messages/:messageId/star`.
- **المجموعات:** `POST /groups`, `GET/PATCH /groups/:groupId`, `PATCH /groups/:groupId/permissions`, `POST /groups/:groupId/members`, `DELETE /groups/:groupId/members/:userId`, `PATCH /groups/:groupId/members/:userId/role`, `POST /groups/:groupId/invites`, `POST /groups/join/:code`, `POST /groups/:groupId/requests/:requestId`, `POST /groups/:groupId/members/:userId/tag`.
- **المجتمعات والقنوات والحالات:** `GET/POST /communities`, `POST /communities/:id/groups`, `PATCH /communities/:id/announcement`, `GET/POST /channels`, `POST /channels/:id/follow`, `GET/POST /channels/:id/posts`, `GET/POST /statuses`, `POST /statuses/:id/view`.
- **الاستطلاعات والفعاليات ومكالمات WebRTC:** `POST /polls`, `POST /polls/:id/vote`, `GET /polls/:id`, `POST /events`, `POST /events/:id/rsvp`, `GET/POST /calls`, `GET /calls/ice-servers`, `POST /calls/:id/accept`, `POST /calls/:id/reject`, `POST /calls/:id/end`, `POST /calls/links`, `POST /calls/links/:code/guests/:guestId`.
- **الذكاء والبلاغات:** `GET/POST/DELETE /ai/memory`, `POST /reports`.
- **لوحة المالك (`/api/v1/admin` — دور `owner` فقط):** `GET /dashboard`, `GET /users`, `PATCH /users/:userId/status`, `GET /groups`, `DELETE /groups/:groupId`, `GET /channels`, `PATCH /channels/:channelId/verify`, `GET /communities`, `GET /reports`, `POST /reports/:reportId/resolve`, `GET/PATCH /ai`, `GET /feature-flags`, `PATCH /feature-flags/:key`, `POST /system/maintenance`, `POST /system/backup`, `GET /audit-logs`.

## أحداث Socket.IO
- **الدردشة والحالة والذكاء:** `message:new`, `message:delivered`, `message:read`, `message:edited`, `message:deleted`, `message:reaction`, `user:online`, `user:offline`, `chat:typing`, `chat:updated`, `group:member_added`, `group:member_removed`, `group:updated`, `group:mention`, `ai:request`, `ai:typing`, `ai:response`, `ai:error`, `status:new`, `channel:post`, `notification:new`, `config:updated`.
- **المكالمات وإشارات WebRTC P2P:** `call:incoming`, `call:accepted`, `call:rejected`, `call:ended`, `call:waiting`, `webrtc:join`, `webrtc:leave`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice`, `webrtc:peer_joined`, `webrtc:peer_left`.
