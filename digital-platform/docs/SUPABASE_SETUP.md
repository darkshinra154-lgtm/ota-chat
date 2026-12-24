# إعداد Supabase Auth والتخزين المحلي وWebRTC (بدون تعقيد!)

تم استبدال Firebase وS3 وLiveKit بإعداد بسيط جداً يعتمد على **متغيرين أساسيين فقط** من Supabase.

## 1. إعداد Supabase Auth (بدون SMS أو رقم هاتف)
1. أنشئ مشروعاً مجانياً في **Supabase Dashboard**.
2. من **Project Settings → API** انسخ قيمتين فقط:
   - `Project URL` → ضعها في `SUPABASE_URL` (وفي `EXPO_PUBLIC_SUPABASE_URL` و`VITE_SUPABASE_URL`).
   - `anon public key` → ضعها في `SUPABASE_ANON_KEY` (وفي `EXPO_PUBLIC_SUPABASE_ANON_KEY` و`VITE_SUPABASE_ANON_KEY`).
3. من **Authentication → Providers**:
   - فعّل **Email** (كلمة مرور + رابط تأكيد / Magic Link).
   - فعّل **Google** (أضف OAuth Client ID & Secret).
   - **اترك Phone / SMS معطّلاً تماماً** (والخادم يرفض أي توكن هاتف تلقائياً برمز `403`).
4. من **Authentication → URL Configuration**:
   - أضف رابط لوحة الإدارة (مثل `http://localhost:5173` أو نطاق الإنتاج).
   - أضف رابط التطبيق العميق `digitalapp://auth/callback`.

## 2. التخزين المحلي (بدلاً من S3)
لا تحتاج أي حساب أو مفاتيح S3 أو R2!
- قاعدة البيانات تُحفظ تلقائياً في `server/data/*.json` بشكل ذري مع نسخ احتياطية.
- الصور والصوت والملفات المرفوعة تُحفظ تلقائياً على قرص الخادم في `server/uploads/` وتُقدَّم عبر `GET /api/media/:filename` مع حماية ضد `path traversal`.
- عند النشر على استضافة خارجية، اربط مجلدي `data/` و`uploads/` بـ **Persistent Disk / Volume**.

## 3. المكالمات الصوتية والمرئية (WebRTC P2P بدلاً من LiveKit)
لا تحتاج حساب LiveKit أو أي مفاتيح API!
- تمر إشارات الاتصال (`webrtc:join`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice`) مباشرة عبر خادم **Socket.IO** الموجود بالفعل.
- يستخدم الخادم خوادم **Google STUN المجانية** تلقائياً (`stun:stun.l.google.com:19302`).
- يمكنك *اختيارياً* إضافة `TURN_URL` و`TURN_USERNAME` و`TURN_CREDENTIAL` في `server/.env` فقط إذا واجه بعض المستخدمين شبكات NAT/جدار حماية صارم.

## 4. حذف حساب المستخدم من Supabase (اختياري)
- إذا أردت أن يحذف `DELETE /api/v1/me` المستخدم أيضاً من Supabase Auth (وليس فقط من ملفات JSON المحلية)، أضف `SUPABASE_SERVICE_ROLE_KEY` في `server/.env` فقط (**لا تضعه أبداً في تطبيق الهاتف أو لوحة الويب**).
