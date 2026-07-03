import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getPublicImageUrl } from '@/lib/images';
import Navbar from '@/components/Navbar';
import DeleteProductButton from '@/components/DeleteProductButton';

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/dashboard');
  }

  // RLS already restricts this to the caller's own rows, but we also
  // filter explicitly for clarity and defense in depth.
  const { data: products, error } = await supabase
    .from('products')
    .select(
      'id, title, price_cents, currency, category, created_at, product_images(image_path, sort_order)'
    )
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-extrabold text-white">منتجاتي</h1>
          <Link
            href="/dashboard/products/new"
            className="bg-gold-500 hover:bg-gold-400 text-neutral-950 font-semibold px-4 py-2.5 rounded-lg transition"
          >
            + أضف منتج جديد
          </Link>
        </div>

        {error && (
          <p className="text-red-400">
            حدث خطأ أثناء تحميل منتجاتك: {error.message}
          </p>
        )}

        {!error && products?.length === 0 && (
          <div className="text-center py-20 text-neutral-500 border border-dashed border-neutral-800 rounded-2xl">
            <p className="text-lg">لسه معندكش منتجات</p>
            <p className="text-sm mt-1 mb-4">ابدأ بإضافة أول منتج ليك</p>
            <Link
              href="/dashboard/products/new"
              className="text-gold-400 hover:underline text-sm"
            >
              أضف منتج الآن
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {products?.map((p) => {
            const images = (p.product_images ?? []).slice().sort(
              (a, b) => a.sort_order - b.sort_order
            );
            const cover = images[0]?.image_path;

            return (
              <div
                key={p.id}
                className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden"
              >
                <Link href={`/products/${p.id}`}>
                  <div className="aspect-square bg-neutral-800 overflow-hidden">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getPublicImageUrl(cover)}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-600 text-sm">
                        لا توجد صورة
                      </div>
                    )}
                  </div>
                </Link>
                <div className="p-3">
                  <h3 className="text-white text-sm font-medium truncate">
                    {p.title}
                  </h3>
                  <p className="text-gold-400 text-sm mt-1 font-semibold">
                    {(p.price_cents / 100).toLocaleString('ar-EG')}{' '}
                    {p.currency}
                  </p>
                  <div className="mt-3 flex justify-end">
                    <DeleteProductButton productId={p.id} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
