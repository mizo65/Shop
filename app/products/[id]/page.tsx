import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getPublicImageUrl } from '@/lib/images';
import Navbar from '@/components/Navbar';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: product, error } = await supabase
    .from('products')
    .select(
      'id, title, description, price_cents, currency, category, created_at, product_images(id, image_path, sort_order)'
    )
    .eq('id', id)
    .single();

  if (error || !product) {
    notFound();
  }

  const images = (product.product_images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-10">
        <div>
          <div className="aspect-square bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-800">
            {images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getPublicImageUrl(images[0].image_path)}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-600">
                لا توجد صورة
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 mt-3">
              {images.slice(1).map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.id}
                  src={getPublicImageUrl(img.image_path)}
                  alt={product.title}
                  className="aspect-square object-cover rounded-lg border border-neutral-800"
                />
              ))}
            </div>
          )}
        </div>

        <div>
          {product.category && (
            <span className="text-xs text-gold-500 uppercase tracking-wide">
              {product.category}
            </span>
          )}
          <h1 className="text-2xl font-extrabold text-white mt-1">
            {product.title}
          </h1>
          <p className="text-2xl text-gold-400 font-bold mt-3">
            {(product.price_cents / 100).toLocaleString('ar-EG')}{' '}
            {product.currency}
          </p>

          {product.description && (
            <p className="text-neutral-300 leading-relaxed mt-6 whitespace-pre-line">
              {product.description}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
