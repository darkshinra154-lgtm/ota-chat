# إعداد Firebase Authentication (بدون SMS أو رقم هاتف)

1. أنشئ مشروعاً جديداً في **Firebase Console**.
2. من **Authentication → Sign-in method**:
   - فعّل **Email/Password** (مع تفعيل **Email link** اختيارياً).
   - فعّل **Google**.
   - **لا تفعّل Phone Auth.** (الخادم يرفض أي توكن من مزود `phone` رمز `403`).
3. أضف تطبيق **Android** باسم الحزمة: `com.digital.messaging` وسجّل بصمات SHA-1 / SHA-256 (احصل عليها من `eas credentials` بعد إعداد EAS).
4. أضف تطبيق **Web** للحصول على قيم `EXPO_PUBLIC_FIREBASE_*` و`VITE_FIREBASE_*`.
5. من **Project Settings → Service Accounts** أنشئ مفتاحاً خاصاً وضعه **حصراً** في `server/.env`:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY`
   - **تحذير:** لا ترفع ملف Service Account إلى Git ولا تضعه داخل تطبيق الهاتف.
6. حدّد بريد المالك في `server/.env` عبر `OWNER_EMAILS=your-email@gmail.com`.
7. من **Google Cloud Console → APIs & Services → Credentials** انسخ:
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
   وأضفهما إلى `apps/mobile/.env`.
