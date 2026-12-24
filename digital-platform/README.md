# منصة ديجيتال (Digital) للمراسلة الفورية

مشروع **Monorepo** متكامل لمنصة مراسلة اجتماعية حديثة ومستقلة باسم **ديجيتال (Digital)**، مبني حصراً بـ:
- **تطبيق Android:** React Native + Expo SDK 58 + Expo Router + `expo-updates` + LiveKit WebRTC (بدون أي Kotlin/Java/Jetpack Compose).
- **الخادم (Backend):** Node.js LTS + Express + Socket.IO + Zod + Firebase Admin SDK.
- **قاعدة البيانات:** ملفات **JSON ذرية ومنظمة** (ملف منفصل لكل جدول مع قفل كتابة تسلسلي ونسخ احتياطية تلقائية وواجهة Repository تسهل الترقية إلى PostgreSQL لاحقاً).
- **لوحة المالك:** تطبيق ويب متجاوب **React + Vite (PWA)** مع صفحات ضيوف لدعوات الفعاليات وروابط المكالمات.
- **المصادقة:** **Firebase Authentication فقط** (Google + البريد الإلكتروني والتحقق بالرابط + رابط الدخول بالبريد) — **ممنوع رقم الهاتف أو SMS نهائياً**.
- **اللغة:** تحديد تلقائي حسب لغة جهاز المستخدم (`العربية RTL` / `الإنجليزية LTR`) مع خيار التبديل اليدوي من الإعدادات.

## التشغيل السريع من Termux
راجع الدليل المفصل في [`docs/TERMUX_SETUP.md`](docs/TERMUX_SETUP.md).

```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts git -y
cd digital-platform
npm install
cp server/.env.example server/.env
npm run dev:server
```

في جلسة Termux ثانية لتطبيق الهاتف:
```bash
cd digital-platform/apps/mobile
cp .env.example .env
npx expo start --tunnel
```

## اختبارات الخادم (تم التحقق منها)
```bash
cd digital-platform
npm run test:server
```

## الوثائق
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/API.md`](docs/API.md)
- [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md)
- [`docs/TERMUX_SETUP.md`](docs/TERMUX_SETUP.md)
- [`docs/OTA_UPDATES.md`](docs/OTA_UPDATES.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/FEATURES.md`](docs/FEATURES.md)
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md)
