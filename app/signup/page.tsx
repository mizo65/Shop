'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setDone(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold text-gold-400">
            حساب جديد
          </h1>
          <p className="text-neutral-500 text-sm mt-2">
            سجّل عشان تقدر تعرض وتبيع منتجاتك
          </p>
        </div>

        {done ? (
          <div className="bg-neutral-900 border border-gold-500/30 rounded-2xl p-6 text-center space-y-3">
            <p className="text-gold-400 font-semibold">تم إنشاء الحساب 🎉</p>
            <p className="text-sm text-neutral-400">
              لو التأكيد بالإيميل مفعّل في مشروعك، تحقق من بريدك الإلكتروني
              لتفعيل الحساب. بعدها سجّل دخولك.
            </p>
            <Link
              href="/login"
              className="inline-block text-gold-400 hover:underline text-sm"
            >
              الذهاب لتسجيل الدخول
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-4"
          >
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm text-neutral-400 mb-1">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-sm text-neutral-400 mb-1">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-gold-500"
                placeholder="6 أحرف على الأقل"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gold-500 hover:bg-gold-400 disabled:opacity-50 text-neutral-950 font-semibold rounded-lg py-2.5 transition"
            >
              {loading ? 'جاري الإنشاء...' : 'إنشاء حساب'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-neutral-500 mt-6">
          عندك حساب بالفعل؟{' '}
          <Link href="/login" className="text-gold-400 hover:underline">
            سجّل دخولك
          </Link>
        </p>
      </div>
    </div>
  );
}
