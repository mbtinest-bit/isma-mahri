import { BackButton } from "@/components/ui";
import { LEGAL_UPDATED } from "@/lib/legal";
import type { LegalSection } from "@/lib/legal";

// صفحة نصية عامة (خصوصية / شروط) تعمل للزائر قبل التسجيل ولمن داخل التطبيق
export function LegalPage({
  title,
  sections,
  fallback = "/",
}: {
  title: string;
  sections: LegalSection[];
  fallback?: string;
}) {
  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
      <header className="sticky top-0 z-20 flex items-center gap-2 h-14 px-3 bg-[#0b0b0e]/95 backdrop-blur border-b border-zinc-800">
        <BackButton fallback={fallback} />
        <h1 className="font-bold truncate">{title}</h1>
      </header>
      <article className="max-w-xl mx-auto p-4 space-y-5 pb-12">
        <p className="text-xs text-zinc-500">آخر تحديث: {LEGAL_UPDATED}</p>
        {sections.map((s) => (
          <section key={s.title} className="space-y-2">
            <h2 className="font-bold text-purple-300">{s.title}</h2>
            {s.body.map((t, i) => (
              <p key={i} className="text-sm leading-relaxed text-zinc-300">
                {t}
              </p>
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
