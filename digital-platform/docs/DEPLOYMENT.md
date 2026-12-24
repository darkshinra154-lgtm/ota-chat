# دليل النشر الخارجي (Production Deployment)

## 1. الخادم (`server`)
انشر مجلد `digital-platform/server` (+ `shared`) على أي استضافة Node.js LTS دائمة تدعم **HTTPS** ونظام ملفات دائم (Persistent Disk/Volume) حتى لا تُمسح ملفات `server/data/*.json` عند إعادة التشغيل:
- أمر البناء: `npm install --workspace=@digital/server --workspace=@digital/shared`
- أمر التشغيل: `npm --workspace=@digital/server run start`
- فحص الصحة: `GET /api/health`
- المسار الدائم: اربط مجلدي `JSON_DB_DIR` (`./data`) و`UPLOADS_DIR` (`./uploads`) بقرص دائم (`Persistent Volume`).

## 2. لوحة المالك (`apps/admin-web`)
```bash
cd digital-platform
npm install
npm run build:admin
```
ارفع محتوى `apps/admin-web/dist` على أي استضافة مواقع ثابتة مع HTTPS (مع توجيه جميع المسارات مثل `/call/*` و`/event/*` إلى `index.html`).

## 3. الخدمات الخارجية (مبسّطة للحد الأدنى)
- **Supabase Auth (`SUPABASE_URL` + `SUPABASE_ANON_KEY` فقط):** إلزامي لتسجيل الدخول (Google / Email / Magic Link بدون SMS).
- **الوسائط والبيانات:** محلية بالكامل على قرص الخادم (`data/` و`uploads/`) — لا حاجة لـ S3.
- **المكالمات (WebRTC P2P):** تعمل مباشرة عبر Socket.IO وGoogle STUN المجاني — لا حاجة لـ LiveKit (و`TURN_*` اختياري فقط للشبكات الصارمة).
- **Gemini أو Meta/Llama API Key (اختياري):** لتفعيل المساعد الذكي `@AI`.
- **Expo Access Token (اختياري):** لإرسال إشعارات Push الإنتاجية.
