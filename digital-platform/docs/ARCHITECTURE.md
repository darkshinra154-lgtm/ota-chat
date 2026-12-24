# المعمارية العامة — منصة ديجيتال (Digital)

تعتمد منصة ديجيتال على أربع حزم معزولة تماماً داخل Monorepo واحد:
1. **`shared` (`@digital/shared`):** الثوابت المشتركة، الأدوار، معرف كيان `@AI` (`entity_digital_ai`)، أسماء أحداث Socket.IO، إعدادات الميزات الافتراضية، ومساعدات اللغة والاتجاه (`RTL/LTR`).
2. **`server` (`@digital/server`):** خادم Node.js يوفر REST API (`/api/v1`)، نقاط الإصدار والإعداد البعيد (`/api/version`, `/api/config/remote`)، Socket.IO للأحداث اللحظية وإشارات WebRTC P2P، التحقق من رموز Supabase Auth، عمال الخلفية (`scheduled_messages`, تنظيف المنتهية، إعادة محاولة مهام AI)، محرك تخزين JSON الذري (`server/data/`)، والتخزين المحلي للوسائط (`server/uploads/`).
3. **`apps/mobile` (`@digital/mobile`):** تطبيق Android الوحيد (Expo SDK 58 + `expo-dev-client` + `expo-updates` + `@supabase/supabase-js` + `react-native-webrtc`). لا يوجد APK منفصل للمالك.
4. **`apps/admin-web` (`@digital/admin-web`):** لوحة تحكم ويب متجاوبة للمالك (PWA اختيارية) + صفحات ويب عامة لدعوات الفعاليات (`/event/:code`) ودخول الضيوف للمكالمات (`/call/:code`).

## نظام التحديثات ثلاثي الطبقات (بدون إعادة بناء APK)
- **الطبقة 1 — الخادم (Backend & Remote Config):** منطق الأعمال، الصلاحيات، مزود AI النشط، حدود الرفع والمعدل، وضع الصيانة، وأعلام الميزات (`Feature Flags`). تُطبَّق فوراً عند نشر الخادم أو تغيير الإعدادات من لوحة المالك.
- **الطبقة 2 — Over-The-Air (`expo-updates` / EAS Update):** تحديثات JavaScript/TypeScript والواجهات والتنقل والألوان وإصلاح الأخطاء عبر قنوات `production` / `preview` / `development` المرتبطة بـ `runtimeVersion`.
- **الطبقة 3 — التغييرات الأصلية (Native):** إضافة مكتبة تعتمد على كود أصلي أو تغيير أذونات Android أو ترقية Expo SDK تتطلب إصدار APK جديد عبر EAS Cloud Build.
