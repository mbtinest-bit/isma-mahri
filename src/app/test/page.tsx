"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { routeForStep } from "@/lib/onboarding";
import { QUESTIONS, TRAITS, calcType, type Letter, type MbtiType } from "@/lib/mbti";

type Phase = "loading" | "questions" | "traits" | "retake";

export default function TestPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [phase, setPhase] = useState<Phase>("loading");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Letter[]>([]);
  const [result, setResult] = useState<MbtiType | null>(null);
  const [saving, setSaving] = useState(false);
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
      if (profile.onboarding_step === "test") {
        setPhase("questions");
      } else {
        router.replace(routeForStep(profile.onboarding_step));
      }
    })();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  function choose(letter: Letter) {
    const next = [...answers.slice(0, index), letter];
    setAnswers(next);
    if (index + 1 < QUESTIONS.length) {
      setIndex(index + 1);
    } else {
      setResult(calcType(next));
      setPhase("traits");
    }
  }

  function goBack() {
    if (index > 0) setIndex(index - 1);
  }

  function restart() {
    setAnswers([]);
    setIndex(0);
    setResult(null);
    setError("");
    setPhase("questions");
  }

  async function saveAndContinue() {
    if (!result) return;
    setSaving(true);
    setError("");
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
        .update({ mbti: result, onboarding_step: "basics" })
        .eq("id", user.id);
      if (updateError) throw updateError;
      router.push(routeForStep("basics"));
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(message || "حدث خطأ أثناء الحفظ، حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  const shell = "min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-4";
  const card = "w-full max-w-xl bg-[#141419] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6";

  if (phase === "loading") {
    return (
      <main dir="rtl" className={shell}>
        <p className="text-sm text-zinc-400">{error || "جاري التحميل..."}</p>
      </main>
    );
  }

  if (phase === "questions") {
    const q = QUESTIONS[index];
    const progress = (index / QUESTIONS.length) * 100;
    return (
      <main dir="rtl" className={shell}>
        <div className={card}>
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-zinc-400">
              <span>
                سؤال {index + 1} من {QUESTIONS.length}
              </span>
              <span>أجب بصدق، لا توجد إجابة صحيحة</span>
            </div>
            <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <h2 className="text-lg font-bold text-purple-300 leading-relaxed">{q.text}</h2>

          <div className="space-y-3">
            {q.options.map((opt) => (
              <button
                key={opt.letter}
                type="button"
                onClick={() => choose(opt.letter)}
                className={`w-full text-right p-4 rounded-xl border text-sm leading-relaxed transition ${
                  answers[index] === opt.letter
                    ? "border-purple-500 bg-purple-950/40"
                    : "border-zinc-700 bg-[#0f0f13] hover:border-purple-500"
                }`}
              >
                {opt.text}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={goBack}
            disabled={index === 0}
            className="text-sm text-zinc-400 hover:text-white disabled:opacity-30"
          >
            ← السؤال السابق
          </button>
        </div>
      </main>
    );
  }

  if (phase === "traits" && result) {
    return (
      <main dir="rtl" className={shell}>
        <div className={card}>
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-bold text-purple-400">صفات شخصيتك</h1>
            <p className="text-sm text-zinc-400">هذه صفات تظهر عند أصحاب إجاباتك، بعضها جميل وبعضها يحتاج انتباه</p>
          </div>

          <ol className="space-y-2">
            {TRAITS[result].map((trait, i) => (
              <li key={i} className="flex gap-3 bg-[#1c1c24] border border-zinc-800 rounded-xl p-3 text-sm">
                <span className="text-purple-400 font-bold">{i + 1}</span>
                <span className="text-zinc-200">{trait}</span>
              </li>
            ))}
          </ol>

          <p className="text-center font-bold">هل تجد في نفسك الكثير من هذه الصفات؟</p>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-lg p-2 text-center">{error}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={saveAndContinue}
              disabled={saving}
              className="py-3 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500 transition"
            >
              {saving ? "جاري الحفظ..." : "نعم، هذه أنا"}
            </button>
            <button
              type="button"
              onClick={() => setPhase("retake")}
              disabled={saving}
              className="py-3 rounded-xl font-bold border border-zinc-700 hover:border-purple-500 transition"
            >
              لا، لا تشبهني
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className={shell}>
      <div className={card}>
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-purple-400">هل تريد إعادة الاختبار؟</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            دقة التوافق تعتمد على صدق إجاباتك. إذا شعرت أن النتيجة لا تعبّر عنك، أعد الاختبار وأجب بما يصفك فعلاً لا بما تتمنى أن تكونه.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-lg p-2 text-center">{error}</p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={restart}
            disabled={saving}
            className="py-3 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 transition"
          >
            نعم، أعد الاختبار
          </button>
          <button
            type="button"
            onClick={saveAndContinue}
            disabled={saving}
            className="py-3 rounded-xl font-bold border border-zinc-700 hover:border-purple-500 disabled:text-zinc-500 transition"
          >
            {saving ? "جاري الحفظ..." : "لا، أكمل"}
          </button>
        </div>
      </div>
    </main>
  );
}
