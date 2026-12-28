"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authError } from "@/lib/auth-errors";
import { ENABLE_GOOGLE_LOGIN } from "@/lib/config";

type Msg = { text: string; kind: "ok" | "err" } | null;

const inputCls =
  "w-full bg-secondary border border-border rounded-xl px-4 py-3 text-white placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary transition";

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Msg>(null);

  const fail = (text: string) => setMessage({ text, kind: "err" });

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (isSignUp) {
      if (password.length < 8) return fail("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      if (password !== confirm) return fail("كلمتا المرور غير متطابقتين.");
      if (!agreed) return fail("يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للتسجيل.");
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        if (data.session) {
          router.push("/pledge"); // يدخل مباشرة بدون تأكيد بريد
          return;
        }
        setIsSignUp(false);
        setMessage({ text: "تم إنشاء حسابك، سجّل دخولك الآن.", kind: "ok" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.push("/pledge");
        return;
      }
    } catch (err) {
      fail(authError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      fail(authError(error));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-primary mb-2">مهري</h1>
          <p className="text-muted text-sm">زواج إسلامي مبني على التوافق الحقيقي</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
          <h2 className="text-xl font-semibold mb-6 text-center">{isSignUp ? "إنشاء حساب جديد" : "تسجيل الدخول"}</h2>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label className="block text-sm text-muted mb-1.5">البريد الإلكتروني</label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputCls}
                placeholder="example@email.com"
              />
            </div>

            <div>
              <label className="block text-sm text-muted mb-1.5">كلمة المرور</label>
              <input
                type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isSignUp ? 8 : 6}
                className={inputCls}
                placeholder="••••••••"
              />
              {isSignUp && <p className="text-xs text-muted mt-1.5">8 أحرف على الأقل</p>}
            </div>

            {isSignUp && (
              <>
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

                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-purple-600"
                  />
                  <span className="text-sm text-muted leading-relaxed">
                    أوافق على{" "}
                    <Link href="/terms" target="_blank" className="text-primary hover:underline">
                      شروط الاستخدام
                    </Link>{" "}
                    و{" "}
                    <Link href="/privacy" target="_blank" className="text-primary hover:underline">
                      سياسة الخصوصية
                    </Link>
                  </span>
                </label>
              </>
            )}

            {message && (
              <p className={`text-sm text-center ${message.kind === "ok" ? "text-green-400" : "text-red-400"}`}>
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-3 rounded-xl transition disabled:opacity-50"
            >
              {loading ? "جاري التحميل..." : isSignUp ? "إنشاء حساب" : "دخول"}
            </button>

            {!isSignUp && (
              <p className="text-center">
                <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                  نسيت كلمة المرور؟
                </Link>
              </p>
            )}
          </form>

          {ENABLE_GOOGLE_LOGIN && (
            <>
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-border"></div>
            <span className="text-muted text-sm">أو</span>
            <div className="flex-1 h-px bg-border"></div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-secondary hover:bg-border border border-border text-white font-medium py-3 rounded-xl transition flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            المتابعة باستخدام قوقل
          </button>

          <p className="text-center text-xs text-muted mt-4 leading-relaxed">
            بالمتابعة باستخدام قوقل فإنك توافق على{" "}
            <Link href="/terms" target="_blank" className="text-primary hover:underline">
              الشروط
            </Link>{" "}
            و{" "}
            <Link href="/privacy" target="_blank" className="text-primary hover:underline">
              الخصوصية
            </Link>
          </p>
            </>
          )}

          <p className="text-center text-sm text-muted mt-6">
            {isSignUp ? "عندك حساب؟" : "ما عندك حساب؟"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setMessage(null);
                setConfirm("");
                setAgreed(false);
              }}
              className="text-primary hover:underline font-medium"
            >
              {isSignUp ? "سجل دخول" : "إنشاء حساب"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
