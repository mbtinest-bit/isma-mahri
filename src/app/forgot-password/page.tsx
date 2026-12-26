"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { authError } from "@/lib/auth-errors";

export default function ForgotPasswordPage() {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // إذا جاء من رابط منتهي
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "link") {
      setError("الرابط غير صالح أو منتهي. اطلب رابطاً جديداً، وافتحه من نفس المتصفح الذي طلبته منه.");
    }
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (err) {
      setError(authError(err));
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">مهري</h1>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl space-y-5">
          <h2 className="text-xl font-semibold text-center">استعادة كلمة المرور</h2>

          {sent ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-green-400 leading-relaxed">
                إذا كان هذا البريد مسجّلاً لدينا، فقد أرسلنا إليه رابطاً لتعيين كلمة مرور جديدة.
              </p>
              <p className="text-xs text-muted leading-relaxed">
                تحقق من صندوق الوارد ومن الرسائل غير المرغوبة (Spam)، وافتح الرابط من نفس هذا المتصفح.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm text-muted leading-relaxed">
                اكتب بريدك الإلكتروني وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.
              </p>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="example@email.com"
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-white placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary transition"
              />
              {error && <p className="text-sm text-center text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-3 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "جاري الإرسال..." : "إرسال الرابط"}
              </button>
            </form>
          )}

          {sent && error && <p className="text-sm text-center text-red-400">{error}</p>}

          <p className="text-center text-sm">
            <Link href="/" className="text-primary hover:underline">
              العودة لتسجيل الدخول
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
