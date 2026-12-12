# Vergi Takip — ملاحظات المشروع للمساعد

**اقرأ هذا الملف أولاً في أي محادثة عن هذا النظام.** صاحب المشروع يتحدث العربية، فأجبه دائماً بالعربية.

## ما هو النظام

نظام متابعة الضرائب والامتثال للشركات في تركيا، تابع لـ **AMWAL**: الإقرارات (KDV، Muhtasar، SGK، GİB)، والميزان (Mizan)، والالتزامات والمواعيد، والموظفين، والتقارير، والمهام. الواجهة بالعربية (الافتراضية) والتركية والإنجليزية.

- **أصل النظام:** كان على Base44 باسم `tough-vergi-track-flow`، ونُقل في 12 ديسمبر 2026 بنفس أدوات `amwallfinance/idaraclick` و`amwallfinance/amwal-sistem`.
- **النظام عام:** أي شخص يسجّل بالبريد أو بحساب Google، ويصبح حسابه `client`.

## أين يعمل كل شيء

| الجزء | المكان |
|---|---|
| الموقع | https://vergi-takip.vercel.app (Vercel، ينشر تلقائياً من main). دومين خاص لاحقاً |
| الكود | `amwallfinance/vergi-takip` |
| قاعدة البيانات والدخول والملفات | Supabase: المشروع `ttvfqgaxdnooptluhyiu` (vergitakipsistem) في مؤسسة «AMWAL Vergi Takip» المجانية، بحساب Supabase ثانٍ، فرانكفورت. يُنقل إلى خطة مدفوعة عند الإطلاق. المفتاح العام `sb_publishable_dPkY86OTGnOtTKSOltwRQw_rvYkPGYo` مثبّت في `src/api/base44Client.js` |
| البريد | Resend بالدومين `amwall.net`، والمرسل `vergi@amwall.net` |

## الأدوار والصلاحيات (migration 04)

- **admin:** كل شيء.
- **accountant (فريق أموال):** صلاحيات Base44 كما هي، ويرى كل الشركات.
- **client (الافتراضي لكل حساب جديد):** يستخدم كل صفحات النظام، لكنه يرى فقط:
  - الشركات التي أضافها هو (`created_by_id`)، أو التي أُضيف إلى `client_users` فيها.
  - كل ما يتبع هذه الشركات.
  - ما رفعه ولم يُربط بشركة بعد.
- **إعدادات الضرائب والقواعد:** يقرؤها الجميع ويعدّلها الأدمن، أما Settings فيعدّلها الأدمن والمحاسب.
- **حماية من التلاعب:**
  - العميل لا يستطيع تغيير مالك السجل، ولا تعيين محاسب للشركة.
  - لا يرى بقية العملاء في جدول المستخدمين.
  - لا يحذف ما كان حذفه في Base44 للأدمن فقط.
- **الملفات:** في bucket خاص اسمه `ozel`. يفتحها من رفعها، والفريق، والعميل إذا كان الملف مرتبطاً بسجل يملك الوصول إليه.

## الدوال الخلفية (`supabase/functions/`)

- **منقولة من Base44:**
  - analyzeTrialBalance، وclassifyTaxDeclaration، وextractDocument، وextractTaxDeclaration تعمل بالذكاء الاصطناعي عبر Claude، وتحتاج `ANTHROPIC_API_KEY`.
  - getCompanyPanel، وimportSgkList، وlinkSgkWorkplaces.
  - sendMissingDeclarationsReminder تعمل بـ cron يوم 28 من كل شهر الساعة 09:00 بتوقيت إسطنبول.
- **جديدة:** manageAppUsers لدعوة المستخدمين، وهي للأدمن فقط.
- **أُزيلت:**
  - دالتا Stripe، لأن Stripe غير متاح في تركيا. الدفع لاحقاً عبر iyzico أو PayTR.
  - مزامنة Google Calendar، وهي مؤجلة.
  - التحقق الثنائي MFA، وصفحة OAuth consent.
- **إصلاح خطأ قديم:** في extractTaxDeclaration كان `lineRecords` يُستعمل قبل تعريفه، فتفشل قراءة الميزان (MIZAN).
- **شكل كل دالة:** ملف `entry.ts` يحتوي الكود الأصلي، و`index.ts` يغلّفه بـ `sun()`. النسخ الأصلية من Base44 محفوظة في `sema/base44-fonksiyonlar/`.

## البنية

- **طبقة التوافق:** `src/api/base44Client.js` و`varlikCekirdek.js`، منسوختان من idaraclick.
- **قاعدة البيانات:** تُولَّد بالأمر `npm run sema` من `sema/varliklar/*.jsonc`، والناتج migration 01. ثم تأتي:
  - 02: الهوية. كل مستخدم جديد يصبح `client`.
  - 03: الصلاحيات العامة.
  - 04: نطاق العميل.
  - 05: الجدولة.
- **قوالب البريد:** MJML في `sema/epostalar/`، وتُحوَّل بالأمر `node scripts/eposta-uret.mjs`.
- **Google في صفحة الدخول:** لا يظهر الزر إلا بـ `VITE_GOOGLE_GIRIS=1` في Vercel، بعد ضبط Google في Supabase.

## الاختبارات

```bash
PGHOST=/tmp PGPORT=5433 bash testler/calistir.sh
```

## سير العمل على GitHub

- `supabase-yayinla.yml`: ينشر الـ migrations والدوال عند كل push.
- `supabase-ayarlar.yml`: يعمل يدوياً، ويضبط إعدادات الدخول وSMTP وGoogle وأسرار الدوال.
- `base44-tasi.yml`: يعمل يدوياً، `kuru` ثم `gercek`. الملفات لا تُنقل افتراضياً بقرار صاحب المشروع. معرّف تطبيق Base44 هو `6ac0bbee87d705ae06009933`.
- `sifre-baglantisi.yml`: ينشئ رابط تعيين كلمة مرور.

## طريقة العمل

- **هوية الـ commit:** `amwallfinance <360724177+amwallfinance@users.noreply.github.com>`.
- **الدفع:** `git -c push.negotiate=true push`.
- **gh:** يُستدعى بالصيغة `env -u GH_TOKEN gh api …`.
- **قاعدة صارمة:** لا يُطلب لصق أي توكن أو كلمة مرور في المحادثة.

## الحالة

- **12 ديسمبر 2026:** اكتمل النقل الفعلي من Base44 بلا أي فشل: 3 مستخدمين، و4 شركات، و114 إقراراً، و94 التزاماً، و41 مستنداً، و393 سطراً، و157 ملفاً.
- **الدخول:** يعمل برابط تعيين كلمة المرور على https://vergi-takip.vercel.app.
- **المستخدمون:** amwallfinance@gmail.com، وdenetim.amwall@gmail.com، وrazan.bagh@gmail.com.

## الأعمال الباقية

- **أسرار GitHub:**
  - `RESEND_API_KEY` لرمز التحقق ورسائل كلمة المرور والتذكير.
  - `ANTHROPIC_API_KEY` لقراءة الإقرارات بالذكاء الاصطناعي.
  - بعد إضافتهما يُشغَّل `supabase-ayarlar.yml`.
- **Google:** يُضاف `GOOGLE_CLIENT_ID` و`GOOGLE_CLIENT_SECRET`، ثم `VITE_GOOGLE_GIRIS=1` في Vercel.
- **بعد التأكد:** تُحذف أسرار النقل `BASE44_TOKEN` و`SUPABASE_SERVICE_ROLE_KEY`، ويُحذف التطبيق من Base44 بعد أسابيع من العمل الناجح.
- **عند الإطلاق:** يُنقل Supabase إلى Pro، وVercel إلى Pro لأن الاستخدام تجاري، ويُربط دومين خاص.

## مسائل مفتوحة

- الاشتراك التجريبي للحسابات الجديدة: مدته وحدوده لم تُحدَّد بعد.
- تذكير الإقرارات الناقصة يذهب حالياً إلى فريق أموال، عن كل الشركات النشطة ومنها شركات العملاء. هل يُرسل للعملاء أيضاً؟
