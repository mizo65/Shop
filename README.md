# Mizo Shop

تطبيق تجارة ملابس مبني بـ Next.js (App Router) + Supabase (Auth + Database + Storage).

## 1) إعداد Supabase

1. افتح مشروعك على Supabase (project ref: `zghwupkqlokkrvhzmmgb`).
2. روح على **SQL Editor** والصق محتوى ملف `supabase/schema.sql` كامل ونفّذه (Run).
   - هيعمل الجداول `products` و `product_images`.
   - هيفعّل RLS ويضيف كل الـ policies المطلوبة.
   - هيعمل storage bucket اسمه `Mizo` بوضع public.
   - هيضيف storage policies للرفع والتعديل داخل فولدر المستخدم فقط.
3. تأكد من إعدادات Auth:
   - Authentication → Providers → Email مفعّل.
   - لو مش عايز تفعيل الإيميل إجباري وقت التطوير، ينفع توقف "Confirm email" مؤقتًا من Authentication → Settings.
4. هات الـ anon key: Project Settings → API → `anon public key`.

## 2) إعداد المشروع محليًا

```bash
# 1. فك ضغط المشروع وادخل عليه
cd mizo-shop

# 2. ثبّت المكتبات
npm install

# 3. جهّز متغيرات البيئة
cp .env.local.example .env.local
# افتح .env.local وحط الـ anon key بتاعك

# 4. شغّل المشروع
npm run dev
```

المشروع هيشتغل على http://localhost:3000

## 3) تأكيد إن كل حاجة شغالة

- افتح `/signup` واعمل حساب جديد.
- سجّل دخولك من `/login`.
- روح `/dashboard/products/new` وأضف منتج بصورة واحدة على الأقل.
- المفروض تتحول لصفحة المنتج وتشوف الصورة معروضة (public URL مباشر من Storage).
- من `/dashboard` هتشوف منتجاتك بس، وتقدر تحذف أي منتج ليك.
- حاول تفتح `/dashboard` وانت مش مسجل دخول → المفروض تتحول لـ `/login`.

## 4) ملاحظات أمان مهمة

- الفرونت إند بيستخدم **anon key** بس، مفيش أي مكان فيه `service_role`.
- كل الحماية الحقيقية (مين يقدر يضيف/يعدل/يمسح) شغالة عن طريق **RLS policies** في قاعدة البيانات وفي storage.objects — مش عن طريق كود الفرونت إند فقط.
- مسار الصور دايمًا `<user_id>/<filename>`، فلو حد حاول (عن طريق تعديل الكود أو نداء مباشر للـ API) يرفع في فولدر مستخدم تاني، الـ policy الخاصة بـ storage.objects هترفض العملية برسالة صلاحيات (permission denied)، وده بيتظهر للمستخدم كرسالة عربي واضحة في نموذج إضافة المنتج.
- الـ bucket `Mizo` عام (public) للقراءة فقط، فمفيش داعي لـ signed URLs لعرض الصور — بيتم بناء الرابط مباشرة بالشكل:
  `https://zghwupkqlokkrvhzmmgb.supabase.co/storage/v1/object/public/Mizo/<path>`

## 5) هيكل المشروع

```
app/
  page.tsx                     -> الصفحة الرئيسية (عرض + بحث)
  products/[id]/page.tsx       -> تفاصيل المنتج
  login/page.tsx               -> تسجيل الدخول
  signup/page.tsx              -> حساب جديد
  dashboard/page.tsx           -> منتجاتي
  dashboard/products/new/page.tsx -> إضافة منتج
components/
  Navbar.tsx, LogoutButton.tsx, ProductForm.tsx, DeleteProductButton.tsx
lib/supabase/
  client.ts   -> عميل Supabase للمتصفح (Client Components)
  server.ts   -> عميل Supabase للسيرفر (Server Components)
  middleware.ts -> تحديث الجلسة وحماية /dashboard
middleware.ts   -> نقطة الدخول لحماية المسارات
supabase/schema.sql -> كل SQL المطلوب (جداول + RLS + bucket + storage policies)
```
