"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const PLEDGE_TEXT =
  "أتعهد أمام الله أن أجيب على أسئلة الاختبار بصدق ووضوح، وأن أكون صادقاً في جميع بياناتي، وأعلم أن الإجابة العشوائية أو الكذب قد تؤدي إلى نتائج غير دقيقة وعدم توافق صحيح.";

function normalize(text: string) {
  return text
    .replace(/[،,.!?؟]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, "")
    .trim();
}

export default function PledgePage() {
  const router = useRouter();
  const supabase = createClient();

  const [typedPledge, setTypedPledge] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isMatch = normalize(typedPledge) === normalize(PLEDGE_TEXT);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.replace("/");
    });
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!isMatch) {
      setError("يجب كتابة نص التعهد كاملاً كما هو مطلوب.");
      return;
    }
    if (!agreed) {
      setError("يجب الموافقة على الالتزام بالصدق في الاختبار.");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          pledge_text: typedPledge.trim(),
          pledge_accepted: true,
          test_warning_ack: true,
          onboarding_step: "pledge_done",
        },
      });

      if (updateError) throw updateError;
      router.push("/test");
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء حفظ التعهد، حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#141419] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-purple-400">تعهد الصدق</h1>
          <p className="text-sm text-zinc-400">الخطوة الأولى قبل اختبار اكتشاف نمط شخصيتك</p>
        </div>

        <div className="bg-[#1c1c24] border border-purple-500/30 rounded-xl p-4 space-y-2">
          <p className="text-xs text-purple-300 font-semibold">اكتب التعهد التالي بنفسك:</p>
          <p className="text-sm leading-relaxed text-zinc-200">{PLEDGE_TEXT}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-zinc-300 mb-2">اكتب نص التعهد هنا:</label>
            <textarea
              value={typedPledge}
              onChange={(e) => setTypedPledge(e.target.value)}
              rows={3}
              placeholder="اكتب نص التعهد كاملاً..."
              className="w-full rounded-xl bg-[#0f0f13] border border-zinc-700 focus:border-purple-500 focus:outline-none p-3 text-sm text-white placeholder:text-zinc-600 resize-none"
            />
            {typedPledge.length > 0 && !isMatch && (
              <p className="text-xs text-amber-400 mt-1">النص غير مطابق بعد، أكمل كتابة التعهد كما هو مكتوب بالأعلى.</p>
            )}
            {isMatch && (
              <p className="text-xs text-emerald-400 mt-1">✓ تمت كتابة التعهد بنجاح</p>
            )}
          </div>

          <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-4 space-y-2">
            <p className="text-sm font-bold text-amber-300">⚠️ تنبيه مهم جداً قبل بدء الاختبار:</p>
            <p className="text-xs leading-relaxed text-amber-100/90">
              هذا الاختبار مهم جداً لاكتشاف توأم روحك وعقلك. الاختيار العشوائي قد يؤدي إلى نتائج غير دقيقة وعدم توافق صحيح (زواج فاشل). من الأفضل والأصدق أن تجيب على جميع الأسئلة بصدق تام.
            </p>
          </div>

          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 w-4 h-4 accent-purple-600"
            />
            <span className="text-sm text-zinc-300">
              أوافق وأتعهد بأنني سأجيب على أسئلة الاختبار بصدق، وأتحمل مسؤولية اختياري.
            </span>
          </label>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-lg p-2 text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !isMatch || !agreed}
            className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500 transition"
          >
            {loading ? "جاري الحفظ..." : "أوافق وأبدأ الاختبار"}
          </button>
        </form>
      </div>
    </main>
  );
}
