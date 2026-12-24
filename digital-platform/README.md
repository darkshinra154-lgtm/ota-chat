# منصة ديجيتال (Digital) للمراسلة الفورية

مشروع **Monorepo** متكامل لمنصة مراسلة اجتماعية حديثة ومستقلة باسم **ديجيتال (Digital)**، مصمّم ببنية بسيطة بأقل عدد ممكن من متغيرات البيئة:
- **تطبيق Android:** React Native + Expo SDK 58 + Expo Router + `expo-updates` + `react-native-webrtc` (بدون أي Kotlin/Java/Jetpack Compose).
- **الخادم (Backend):** Node.js LTS + Express + Socket.IO + Zod + `@supabase/supabase-js`.
- **قاعدة البيانات والوسائط (محلياً على الخادم):**
  - قاعدة بيانات **ملفات JSON ذرية** داخل `server/data/*.json` (مع قفل كتابة ونسخ احتياطية تلقائية).
  - رفع وحفظ الصور والصوت والملفات مباشرة على قرص الخادم داخل `server/uploads/` (بدون S3).
- **المكالمات:** **WebRTC P2P مباشر** عبر إشارات Socket.IO وخوادم Google STUN المجانية (بدون LiveKit).
- **المصادقة:** **Supabase Auth فقط** (Google + البريد الإلكتروني والتحقق بالرابط + رابط الدخول السريع) — **ممنوع رقم الهاتف أو SMS نهائياً**.
- **لوحة المالك:** تطبيق ويب متجاوب **React + Vite (PWA)** مع صفحات ضيوف لدعوات الفعاليات وروابط المكالمات.
- **اللغة:** تحديد تلقائي حسب لغة جهاز المستخدم (`العربية RTL` / `الإنجليزية LTR`) مع خيار التبديل اليدوي من الإعدادات.

## المتغيرات المطلوبة فقط (ملخص سريع)
- **الخادم (`server/.env`):** `PORT`, `OWNER_EMAILS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (4 متغيرات فقط؛ والذكاء الاصطناعي و`TURN` اختيارية).
- **الهاتف (`apps/mobile/.env`):** `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- **لوحة المالك (`apps/admin-web/.env`):** `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## التشغيل السريع من Termux
راجع الدليل المفصل في [`docs/TERMUX_SETUP.md`](docs/TERMUX_SETUP.md).

```bash
cd digital-platform/server
npm install
cp .env.example .env
npm run dev
```

## اختبارات الخادم (تم التحقق منها: 8/8 ناجحة)
```bash
node --test digital-platform/server/tests/*.test.js
```

## الوثائق
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/API.md`](docs/API.md)
- [`docs/TERMUX_SETUP.md`](docs/TERMUX_SETUP.md)
- [`docs/OTA_UPDATES.md`](docs/OTA_UPDATES.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/FEATURES.md`](docs/FEATURES.md)
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md)
