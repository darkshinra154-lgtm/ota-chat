# نظام التحديثات دون إعادة بناء APK (`expo-updates` + EAS Update)

## 1. قنوات التحديث
- `development`: للبناء التطويري (`expo-dev-client`).
- `preview`: لاختبار التحديثات داخلياً قبل الإطلاق.
- `production`: للإصدار المثبت لدى جميع المستخدمين.

## 2. حماية التوافق (`runtimeVersion`)
يُستخدم `runtimeVersion: "1.0.0"` في `apps/mobile/app.json`. يمنع Expo تلقائياً تثبيت أي تحديث OTA غير متوافق مع الوحدات الأصلية الموجودة في APK المثبت.

## 3. سياسة التحديث داخل التطبيق
- يفحص التطبيق التحديث تلقائياً عند التشغيل عبر `services/updates.ts`.
- عند تنزيل تحديث متوافق، يظهر شريط **`OtaUpdateBanner`** يتيح للمستخدم **إعادة التشغيل الآن** أو **لاحقاً**.
- لا ينفذ التطبيق أي تنزيل أو تشغيل لملفات JavaScript عشوائية خارج منظومة Expo Updates الموقعة.

## 4. التراجع عند اكتشاف مشكلة (Rollback)
لاستعادة تحديث سابق سليم على قناة الإنتاج:
```bash
npx eas-cli@latest update:list --branch production
npx eas-cli@latest update:republish --group <PREVIOUS_UPDATE_GROUP_ID>
```
أو التراجع إلى الكود المضمّن داخل APK الأصلي:
```bash
npx eas-cli@latest update:rollback --channel production
```

## 5. متى يلزم إصدار APK جديد؟
فقط عند إضافة وحدة Native جديدة، تعديل أذونات Android، تغيير `runtimeVersion`، أو ترقية Expo SDK. أما تعديلات الخادم، الصلاحيات، مزود AI، أعلام الميزات، وتحديثات React/JS/UI فتصل كلها **بدون APK جديد**.
