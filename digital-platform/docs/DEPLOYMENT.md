# دليل النشر الخارجي (Production Deployment)

## 1. الخادم (`server`)
انشر مجلد `digital-platform/server` (+ `shared`) على أي استضافة Node.js LTS دائمة تدعم **HTTPS** ونظام ملفات دائم (Persistent Disk/Volume) حتى لا تُمسح ملفات `server/data/*.json` عند إعادة التشغيل:
- أمر البناء: `npm install --workspace=@digital/server --workspace=@digital/shared`
- أمر التشغيل: `npm --workspace=@digital/server run start`
- فحص الصحة: `GET /api/health`
- المسار الدائم: اربط مجلد `JSON_DB_DIR` بقرص دائم (`Persistent Volume`).

## 2. لوحة المالك (`apps/admin-web`)
```bash
cd digital-platform
npm install
npm run build:admin
```
ارفع محتوى `apps/admin-web/dist` على أي استضافة مواقع ثابتة مع HTTPS (مع توجيه جميع المسارات مثل `/call/*` و`/event/*` إلى `index.html`).

## 3. الخدمات الخارجية الاختيارية/اللازمة للتشغيل الكامل
- **Firebase Auth & Admin SDK:** إلزامي لتسجيل الدخول.
- **Gemini أو Meta/Llama API Key:** لتفعيل المساعد الذكي `@AI`.
- **LiveKit Cloud / Self-hosted:** للمكالمات الصوتية والمرئية الحقيقية.
- **S3 / Cloudflare R2 / MinIO:** لتخزين الوسائط الكبيرة.
- **Expo Access Token:** لإرسال إشعارات Push الإنتاجية.
