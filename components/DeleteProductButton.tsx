'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function DeleteProductButton({
  productId,
}: {
  productId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!confirm('متأكد إنك عايز تحذف المنتج ده؟')) return;

    setLoading(true);
    setError(null);
    const supabase = createClient();

    // RLS ensures this only succeeds if the current user is the owner.
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    setLoading(false);

    if (error) {
      setError(
        error.code === '42501' || /permission/i.test(error.message)
          ? 'مفيش صلاحية لحذف هذا المنتج'
          : 'حصل خطأ أثناء الحذف، حاول تاني'
      );
      return;
    }

    router.refresh();
  }

  return (
    <div className="text-left">
      <button
        onClick={handleDelete}
        disabled={loading}
        className="text-xs text-red-400 hover:text-red-300 disabled:opacity-50 transition"
      >
        {loading ? 'جاري الحذف...' : 'حذف'}
      </button>
      {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
    </div>
  );
}
