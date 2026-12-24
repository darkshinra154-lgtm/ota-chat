# تقرير الاختبارات الفعلي — منصة ديجيتال (Digital)

تاريخ التنفيذ: داخل Node.js `v22.24.0` عبر `node --test digital-platform/server/tests/*.test.js`

## النتائج: 8 / 8 اختبارات ناجحة (0 فشل)
1. **HTTP API, Admin Security, Local Upload & WebRTC ICE (`http.test.js`):** PASS — فحص `/api/health`, `/api/version`, `/api/config/remote`, رفض `401` بدون توكن أو بتوكن خاطئ، رفض `403` للمستخدم العادي على `/api/v1/admin/dashboard`, سماح `200` للمالك، رفع ملف عبر `POST /api/v1/media/upload` وجلبه من `GET /api/media/:filename`, وفحص `GET /api/v1/calls/ice-servers` (`mode: webrtc-p2p`).
2. **JsonStore Concurrency & Backup (`jsonStore.test.js`):** PASS — 25 عملية كتابة متزامنة دون فقد أي رسالة، التحقق من القراءة من القرص، وإنشاء نسخة احتياطية كاملة.
3. **Clean Migrations (`jsonStore.test.js`):** PASS — زراعة كيان `@AI` وإعدادات النظام فقط دون أي رسائل أو مستخدمين وهميين.
4. **Supabase Auth No-SMS Policy (`platform.test.js`):** PASS — رفض تسجيل الهاتف/SMS صراحةً وقبول وتطبيع مستخدم البريد الإلكتروني.
5. **Local Disk Media Storage Security (`platform.test.js`):** PASS — حفظ الملفات ذرياً على القرص، قياس المساحة المستخدمة، ومنع هجمات `path traversal` والملفات المخفية.
6. **Messaging Lifecycle & Scheduled Worker (`platform.test.js`):** PASS — منع تكرار الرسائل بـ `clientMessageId`, تعديل، تفاعل، إيصال قراءة، وإرسال الرسائل المجدولة بواسطة Worker الخادم.
7. **Group Permissions & `@AI` Mentions (`platform.test.js`):** PASS — تجاهل الرسائل العادية، رد `@AI` عند منشن حساب A، رد `@AI` على حساب B مع فهم الرسالة المقتبسة، منع الرد المكرر عند إعادة تنفيذ Job، ومنع الأعضاء غير المشرفين من الإرسال عند تفعيل `onlyAdminsSendMessages`.
8. **Owner Role, Channel Privacy, Polls & Guest RSVP (`platform.test.js`):** PASS — عزل دور المالك، إخفاء هويات متابعي القنوات، تصويت مجهول، رد ضيف ويب على فعالية بدون حساب، وتحديث `Feature Flag` وتسجيله في `admin_logs`.

## اختبارات لم تُنفَّذ في هذه البيئة (تُنفَّذ على Termux / جهاز فعلي)
- بناء APK الفعلي عبر EAS Cloud Build.
- تسجيل الدخول الحي من Supabase Auth وGoogle OAuth.
- المكالمات الصوتية والمرئية الحية عبر WebRTC P2P بين جهازين فعليين.
- استقبال Push Notifications وتحديثات EAS Update OTA على هاتف فعلي.
