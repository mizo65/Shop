'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// Keeps only safe characters in the filename so the storage path stays
// predictable and doesn't break the "<userId>/<filename>" convention.
function sanitizeFilename(name: string) {
  return name
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '_')
    .replace(/_+/g, '_');
}

function friendlyUploadError(message: string) {
  if (/row-level security|permission denied|not authorized/i.test(message)) {
    return 'مفيش صلاحية لرفع الصورة في هذا المكان — تأكد إنك مسجل دخول وحاول تاني.';
  }
  if (/already exists|duplicate/i.test(message)) {
    return 'في صورة بنفس الاسم موجودة بالفعل، جرّب تغيّر اسم الملف.';
  }
  return `فشل رفع الصورة: ${message}`;
}

export default function ProductForm({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('EGP');
  const [category, setCategory] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFiles(selected);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('من فضلك اكتب اسم المنتج');
      return;
    }
    const priceNumber = Number(price);
    if (!price || isNaN(priceNumber) || priceNumber < 0) {
      setError('من فضلك اكتب سعر صحيح');
      return;
    }
    if (files.length === 0) {
      setError('لازم ترفع صورة واحدة على الأقل للمنتج');
      return;
    }

    setSubmitting(true);
    let productId: string | null = null;

    try {
      // 1) Create the product row first so we have an id to attach images to.
      setStep('جاري حفظ بيانات المنتج...');
      const priceCents = Math.round(priceNumber * 100);

      const { data: product, error: insertError } = await supabase
        .from('products')
        .insert({
          owner_id: userId,
          title: title.trim(),
          description: description.trim() || null,
          price_cents: priceCents,
          currency,
          category: category.trim() || null,
        })
        .select('id')
        .single();

      if (insertError || !product) {
        throw new Error(
          /row-level security|permission denied/i.test(insertError?.message ?? '')
            ? 'مفيش صلاحية لإضافة منتج — سجّل دخولك وحاول تاني.'
            : insertError?.message || 'فشل حفظ المنتج'
        );
      }

      productId = product.id;

      // 2) Upload each image into the user's own folder in the "Mizo" bucket.
      const uploadedPaths: { path: string; sortOrder: number }[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setStep(`جاري رفع الصورة ${i + 1} من ${files.length}...`);

        const cleanName = sanitizeFilename(file.name);
        const imagePath = `${userId}/${Date.now()}-${i}-${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from('Mizo')
          .upload(imagePath, file, { upsert: false });

        if (uploadError) {
          throw new Error(friendlyUploadError(uploadError.message));
        }

        uploadedPaths.push({ path: imagePath, sortOrder: i });
      }

      // 3) Link the uploaded images to the product.
      setStep('جاري ربط الصور بالمنتج...');
      const { error: imagesError } = await supabase
        .from('product_images')
        .insert(
          uploadedPaths.map((img) => ({
            product_id: productId,
            owner_id: userId,
            image_path: img.path,
            sort_order: img.sortOrder,
          }))
        );

      if (imagesError) {
        throw new Error(
          /row-level security|permission denied/i.test(imagesError.message)
            ? 'الصور اتحفظت لكن الربط بالمنتج فشل بسبب صلاحيات — راجع سياسات RLS.'
            : `فشل ربط الصور بالمنتج: ${imagesError.message}`
        );
      }

      router.push(`/products/${productId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع');
      setSubmitting(false);
      setStep(null);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-5"
    >
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm text-neutral-400 mb-1">
          اسم المنتج
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
          placeholder="مثال: قميص أزرق قطن"
        />
      </div>

      <div>
        <label className="block text-sm text-neutral-400 mb-1">الوصف</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
          placeholder="تفاصيل عن الخامة، المقاس، الحالة..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-neutral-400 mb-1">
            السعر
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-sm text-neutral-400 mb-1">
            العملة
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
          >
            <option value="EGP">EGP</option>
            <option value="USD">USD</option>
            <option value="SAR">SAR</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm text-neutral-400 mb-1">القسم</label>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
          placeholder="مثال: رجالي، حريمي، أطفال"
        />
      </div>

      <div>
        <label className="block text-sm text-neutral-400 mb-1">
          صور المنتج (صورة واحدة على الأقل)
        </label>
        <input
          type="file"
          accept="image/*"
          multiple
          required
          onChange={handleFilesChange}
          className="w-full text-sm text-neutral-300 file:me-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gold-500 file:text-neutral-950 file:font-semibold hover:file:bg-gold-400 file:cursor-pointer"
        />
        {files.length > 0 && (
          <p className="text-xs text-neutral-500 mt-2">
            {files.length} صورة تم اختيارها
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-gold-500 hover:bg-gold-400 disabled:opacity-50 text-neutral-950 font-semibold rounded-lg py-3 transition"
      >
        {submitting ? step || 'جاري الحفظ...' : 'حفظ المنتج'}
      </button>
    </form>
  );
}
