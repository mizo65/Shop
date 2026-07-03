import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import LogoutButton from './LogoutButton';

export default async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-20 border-b border-gold-500/15 bg-neutral-950/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="text-xl font-extrabold tracking-wide text-gold-400"
        >
          ميزو <span className="text-white font-normal">شوب</span>
        </Link>

        <nav className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="text-sm text-neutral-300 hover:text-gold-400 transition"
              >
                لوحتي
              </Link>
              <Link
                href="/dashboard/products/new"
                className="text-sm bg-gold-500 text-neutral-950 font-semibold px-4 py-2 rounded-lg hover:bg-gold-400 transition"
              >
                + أضف منتج
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm text-neutral-300 hover:text-gold-400 transition"
              >
                تسجيل الدخول
              </Link>
              <Link
                href="/signup"
                className="text-sm bg-gold-500 text-neutral-950 font-semibold px-4 py-2 rounded-lg hover:bg-gold-400 transition"
              >
                حساب جديد
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
