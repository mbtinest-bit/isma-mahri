"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeArabic, routeForStep } from "@/lib/onboarding";

type PledgeKey = "pledge1" | "pledge2";

const PLEDGES = {
  pledge1: {
    title: "تعهد الجدّية في الزواج",
    subtitle: "الخطوة الأولى من تعهّدين",
    text: "أتعهد أمام الله وهو شاهد علي أن نيتي في الزواج جادة وصادقة، وأنني لا أستخدم هذا التطبيق للتسلية أو العبث أو الإضرار بأحد، وأنني أبحث عن زواج شرعي على بصيرة.",
    warning: null as string | null,
    checkbox: "أوافق وأتعهد بأنني جاد في الزواج وأن الله شاهد علي.",
    button: "أتعهد وأتابع",
    textColumn: "pledge1_text",
    atColumn: "pledge1_at",
    next: "pledge2",
  },
  pledge2: {
    title: "تعهد الصدق في الاختبار",
    subtitle: "الخطوة الثانية من تعهّدين",
    text: "أتعهد أمام الله أن أجيب على أسئلة الاختبار بصدق ووضوح، وأن تكون جميع بياناتي صحيحة وصادقة، وأعلم أن الإجابة العشوائية أو الكذب قد تؤدي إلى نتائج غير دقيقة وعدم توافق صحيح.",
    warning:
      "هذا الاختبار مهم جداً لاكتشاف الشريك المناسب لعقلك وروحك. الاختيار العشوائي قد يؤدي إلى نتائج غير دقيقة وعدم توافق. الأفضل والأصدق أن تجيب على جميع الأسئلة بصدق تام.",
    checkbox: "أوافق وأتعهد بأنني سأجيب على أسئلة الاختبار بصدق، وأتحمل مسؤولية اختياري.",
    button: "أوافق وأبدأ الاختبار",
    textColumn: "pledge2_text",
    atColumn: "pledge2_at",
    next: "test",
  },
} as const;

export default function PledgePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [step, setStep] = useState<PledgeKey | null>(null);
  const [typed, setTyped] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("onboarding_step")
        .eq("id", user.id)
        .single();

      if (!active) return;
      if (profileError || !profile) {
        setError("تعذر تحميل بياناتك، حدّث الصفحة وحاول مرة أخرى.");
        return;
      }
      const s = profile.onboarding_step;
      if (s === "pledge1" || s === "pledge2") {
        setStep(s);
      } else {
        router.replace(routeForStep(s));
      }
    })();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  if (!step) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-4">
        <p className="text-sm text-zinc-400">{error || "جاري التحميل..."}</p>
      </main>
    );
  }

  const pledge = PLEDGES[step];
  const isMatch = normalizeArabic(typed) === normalizeArabic(pledge.text);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!isMatch) {
      setError("يجب كتابة نص التعهد كاملاً كما هو مطلوب.");
      return;
    }
    if (!agreed) {
      setError("يجب الموافقة على التعهد للمتابعة.");
      return;
    }

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          [pledge.textColumn]: typed.trim(),
          [pledge.atColumn]: new Date().toISOString(),
          onboarding_step: pledge.next,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      if (pledge.next === "pledge2") {
        setTyped("");
        setAgreed(false);
        setStep("pledge2");
      } else {
        router.push(routeForStep(pledge.next));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(message || "حدث خطأ أثناء حفظ التعهد، حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#141419] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-purple-400">{pledge.title}</h1>
          <p className="text-sm text-zinc-400">{pledge.subtitle}</p>
        </div>

        <div className="bg-[#1c1c24] border border-purple-500/30 rounded-xl p-4 space-y-2">
          <p className="text-xs text-purple-300 font-semibold">اكتب التعهد التالي بيدك:</p>
          <p className="text-sm leading-relaxed text-zinc-200">{pledge.text}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-zinc-300 mb-2">اكتب نص التعهد هنا:</label>
            <textarea
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onPaste={(e) => e.preventDefault()}
              rows={4}
              placeholder="اكتب نص التعهد كاملاً..."
              className="w-full rounded-xl bg-[#0f0f13] border border-zinc-700 focus:border-purple-500 focus:outline-none p-3 text-sm text-white placeholder:text-zinc-600 resize-none"
            />
            {typed.length > 0 && !isMatch && (
              <p className="text-xs text-amber-400 mt-1">النص غير مطابق بعد، أكمل كتابة التعهد كما هو مكتوب بالأعلى.</p>
            )}
            {isMatch && <p className="text-xs text-emerald-400 mt-1">✓ تمت كتابة التعهد بنجاح</p>}
          </div>

          {pledge.warning && (
            <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-4 space-y-2">
              <p className="text-sm font-bold text-amber-300">⚠️ تنبيه مهم قبل بدء الاختبار:</p>
              <p className="text-xs leading-relaxed text-amber-100/90">{pledge.warning}</p>
            </div>
          )}

          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 w-4 h-4 accent-purple-600"
            />
            <span className="text-sm text-zinc-300">{pledge.checkbox}</span>
          </label>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-lg p-2 text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !isMatch || !agreed}
            className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500 transition"
          >
            {loading ? "جاري الحفظ..." : pledge.button}
          </button>
        </form>
      </div>
    </main>
  );
}
