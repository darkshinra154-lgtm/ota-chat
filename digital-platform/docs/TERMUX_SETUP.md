# دليل العمل الكامل من Termux على Android

لا تحتاج إلى كمبيوتر أو Android Studio أو Docker لتطوير المشروع وبناء APK.

## 1. تثبيت الأدوات
```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts git -y
node -v
npm -v
```

## 2. تثبيت اعتماديات المشروع
```bash
cd digital-platform
npm install
```

## 3. تشغيل الخادم محلياً للاختبار من Termux
```bash
cd server
cp .env.example .env
# عدّل .env وأضف OWNER_EMAILS و SUPABASE_URL و SUPABASE_ANON_KEY فقط
npm run dev
```
ملاحظة: لإتاحة الوصول للهاتف عبر HTTPS مؤقتاً أثناء الاختبار يمكنك استخدام نفق مثل Cloudflare Tunnel، لكن في الإنتاج يجب استضافة الخادم خارجياً حتى لا يعتمد على بقاء Termux مفتوحاً.

## 4. تشغيل تطبيق Expo من Termux
```bash
cd apps/mobile
cp .env.example .env
# ضع EXPO_PUBLIC_API_URL و EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo start --tunnel
```

## 5. بناء ملف APK إنتاجي عبر EAS Cloud Build
```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
# حدّث projectId داخل apps/mobile/app.json بقيمة مشروع EAS
npx eas-cli@latest build --platform android --profile production
```
بعد اكتمال البناء، سيطبع EAS رابط تنزيل ملف `.apk` — افتحه على هاتف Android وثبّت التطبيق.

## 6. نشر تحديث JavaScript/UI دون إعادة بناء APK (OTA)
```bash
cd apps/mobile
npx eas-cli@latest update --channel production --message "UI and logic improvements"
```
للقناة التجريبية:
```bash
npx eas-cli@latest update --channel preview --message "Preview test"
```
