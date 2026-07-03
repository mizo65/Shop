import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getPublicImageUrl } from '@/lib/images';
import Navbar from '@/components/Navbar';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('products')
    .select(
      'id, title, price_cents, currency, category, product_images(image_path, sort_order)'
    )
    .order('created_at', { ascending: false });

  if (q) {
    query = query.ilike('title', `%${q}%`);
  }

  const { data: products, error } = await query;

  return (
    <div>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <form className="mb-8">
          <input
            type="text"
            name="q"
            defaultValue={q ?? ''}
            placeholder="ابحث عن منتج..."
            className="w-full md:w-96 bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-3 text-white placeholder:text-neutral-500 focus:outline-none focus:border-gold-500"
          />
        </form>

        {error && (
          <p className="text-red-400">
            حدث خطأ أثناء تحميل المنتجات: {error.message}
          </p>
        )}

        {!error && products?.length === 0 && (
          <div className="text-center py-20 text-neutral-500">
            <p className="text-lg">لا توجد منتجات حاليًا</p>
            <p className="text-sm mt-1">جرّب كلمة بحث مختلفة أو ارجع لاحقًا</p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {products?.map((p) => {
            const images = (p.product_images ?? []).slice().sort(
              (a, b) => a.sort_order - b.sort_order
            );
            const cover = images[0]?.image_path;

            return (
              <Link
                key={p.id}
                href={`/products/${p.id}`}
                className="group block bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden hover:border-gold-500/60 transition"
              >
                <div className="aspect-square bg-neutral-800 overflow-hidden">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getPublicImageUrl(cover)}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600 text-sm">
                      لا توجد صورة
                    </div>
                  )}
                </div>
                <div className="p-3">
                  {p.category && (
                    <span className="text-[11px] text-gold-500/80 uppercase tracking-wide">
                      {p.category}
                    </span>
                  )}
                  <h3 className="text-white text-sm font-medium truncate mt-0.5">
                    {p.title}
                  </h3>
                  <p className="text-gold-400 text-sm mt-1 font-semibold">
                    {(p.price_cents / 100).toLocaleString('ar-EG')}{' '}
                    {p.currency}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
