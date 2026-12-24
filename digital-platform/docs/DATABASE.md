# قاعدة بيانات ملفات JSON الذرية — منصة ديجيتال

بناءً على اختيارك المباشر، يعتمد الخادم على محرك **`JsonStore`** (`server/src/database/jsonStore.js`) الذي يخزن كل مجموعة بيانات في ملف JSON منفصل داخل `server/data/*.json` بدلاً من ملف واحد ضخم.

## ضمانات السلامة والموثوقية
- **قفل كتابة تسلسلي لكل ملف (`Write Mutex`):** يمنع ضياع التحديثات عند وصول طلبات متزامنة.
- **كتابة ذرية (`Atomic Temp + Rename`):** يُكتب الملف إلى `server/data/tmp/*.tmp` ثم يُستبدل عبر `fs.rename` لمنع تلف الملف عند انقطاع الطاقة أو الإيقاف المفاجئ.
- **رفض الكتابة فوق ملف تالف:** إذا فشل `JSON.parse` لأي ملف، يتوقف التحميل برسالة واضحة بدلاً من مسح بيانات المستخدمين.
- **نسخ احتياطية تلقائية ويدوية:** تُحفظ في `server/data/backups/` مع تدوير تلقائي (`JSON_DB_MAX_BACKUPS`)، كما يمكن للمالك إنشاء نسخة فورية من لوحة الإدارة.
- **تهيئة نظيفة بدون بيانات وهمية:** `migrations.js` يزرع فقط كيان `@AI` وأعلام الميزات وإعدادات النظام ومزودي الذكاء الاصطناعي.

## المجموعات (Collections)
تضم `users`, `user_profiles`, `user_settings`, `sessions`, `devices`, `linked_devices`, `contacts`, `blocked_users`, `conversations`, `conversation_members`, `messages`, `message_attachments`, `message_receipts`, `message_reactions`, `scheduled_messages`, `groups`, `group_permissions`, `group_invites`, `group_join_requests`, `group_events`, `member_tags`, `communities`, `community_groups`, `channels`, `channel_followers`, `channel_posts`, `statuses`, `status_views`, `status_reactions`, `polls`, `poll_options`, `poll_votes`, `events`, `event_invites`, `event_responses`, `calls`, `call_participants`, `call_links`, `media`, `notifications`, `push_tokens`, `reports`, `admin_logs`, `ai_requests`, `ai_jobs`, `ai_providers`, `ai_memory`, `encryption_devices`, `encryption_prekeys`, `feature_flags`, `application_settings`, `idempotency_keys`, `_meta`.

## القيود وخطة الترقية إلى PostgreSQL
ملفات JSON مثالية لـ Termux والاستضافة الأحادية الصغيرة/المتوسطة. عند الحاجة لتوسع أفقي (عدة خوادم متوازية) أو ملايين الرسائل، يمكنك استبدال `JsonStore` فقط بمحول PostgreSQL (Prisma أو Drizzle) مع الإبقاء على نفس دوال `findAll`, `findById`, `findOne`, `filter`, `insert`, `update`, `upsert`, `remove`.
