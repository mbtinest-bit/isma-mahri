"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authError } from "@/lib/auth-errors";

const inputCls =
  "w-full bg-secondary border border-border rounded-xl px-4 py-3 text-white placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary transition";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [status, setStatus] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  // الصفحة تحتاج جلسة (من رابط الإيميل أو من حساب مسجّل دخوله)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setStatus(user ? "ok" : "invalid"));
  }, [supabase]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
    if (password !== confirm) return setError("كلمتا المرور غير متطابقتين.");

    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError(authError(err));
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/pledge"), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">مهري</h1>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl space-y-5">
          <h2 className="text-xl font-semibold text-center">كلمة مرور جديدة</h2>

          {status === "checking" && <p className="text-sm text-center text-muted">جاري التحقق...</p>}

          {status === "invalid" && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-red-400 leading-relaxed">الرابط غير صالح أو منتهي.</p>
              <Link href="/forgot-password" className="text-primary hover:underline text-sm">
                اطلب رابطاً جديداً
              </Link>
            </div>
          )}

          {status === "ok" && done && (
            <p className="text-sm text-center text-green-400">تم تغيير كلمة المرور بنجاح ✓ جاري تحويلك...</p>
          )}

          {status === "ok" && !done && (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-sm text-muted mb-1.5">كلمة المرور الجديدة</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className={inputCls}
                  placeholder="••••••••"
                />
                <p className="text-xs text-muted mt-1.5">8 أحرف على الأقل</p>
              </div>
              <div>
                <label className="block text-sm text-muted mb-1.5">تأكيد كلمة المرور</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  className={inputCls}
                  placeholder="أعد كتابة كلمة المرور"
                />
                {confirm.length > 0 && confirm !== password && (
                  <p className="text-xs text-red-400 mt-1.5">كلمتا المرور غير متطابقتين</p>
                )}
              </div>
              {error && <p className="text-sm text-center text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-3 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "جاري الحفظ..." : "حفظ كلمة المرور"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
