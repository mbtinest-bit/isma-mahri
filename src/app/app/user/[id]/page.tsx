"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { DotsMenu, Modal, PageHeader, inputClass } from "@/components/ui";
import { ReportModal } from "@/components/report-modal";
import { useApp } from "@/lib/app-context";
import { signedUrlMap } from "@/lib/photos";
import { MARITAL_LABELS, compatClasses, errMsg, formatMoney, isOnline, lastSeenText } from "@/lib/format";

interface Hobby {
  id: number;
  name: string;
  shared: boolean;
}

interface Profile {
  id: string;
  display_name: string;
  gender: "male" | "female";
  age: number;
  bio: string;
  mahr: number | null;
  height_cm: number;
  weight_kg: number;
  skin_color: string;
  sect: string;
  father_nationality: string;
  mother_nationality: string;
  city: string;
  can_relocate: boolean;
  education: string;
  employed: boolean;
  job_title: string | null;
  marital_status: string;
  children_count: number;
  smoker: boolean;
  chronic_illness: boolean;
  chronic_illness_details: string | null;
  wedding_type: string;
  veil: string | null;
  photo_path: string | null;
  last_seen: string;
  compat: number;
  conditions: string[];
  hobbies: Hobby[];
  request: { id: string; status: "pending" | "accepted" | "rejected"; direction: "in" | "out" } | null;
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 border-b border-zinc-800 last:border-0 text-sm">
      <span className="text-zinc-400">{label}</span>
      <span className="text-zinc-100 text-left">{value}</span>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-[#141419] border border-zinc-800 rounded-2xl p-4 space-y-2">
      <h2 className="font-bold text-purple-300">{title}</h2>
      {children}
    </section>
  );
}

export default function UserPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { supabase } = useApp();

  const [p, setP] = useState<Profile | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "ready">("loading");
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error: e } = await supabase.rpc("get_profile", { p_id: id });
      if (!active) return;
      if (e || !data) {
        setState("missing");
        return;
      }
      const prof = data as Profile;
      setP(prof);
      setState("ready");
      if (prof.photo_path) {
        const map = await signedUrlMap(supabase, [prof.photo_path]);
        if (active) setPhoto(map[prof.photo_path] ?? null);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, supabase]);

  async function sendRequest() {
    setError("");
    if (text.trim().length < 1) {
      setError("اكتب رسالتك أولاً.");
      return;
    }
    setBusy(true);
    const { data, error: e } = await supabase.rpc("start_chat", { p_to: id, p_body: text.trim() });
    setBusy(false);
    if (e) {
      setError(errMsg(e));
      return;
    }
    router.push(`/app/chat/${data}`);
  }

  async function block() {
    setBusy(true);
    const { error: e } = await supabase.rpc("block_user", { p_user: id });
    setBusy(false);
    if (e) {
      setError(errMsg(e));
      setConfirmBlock(false);
      return;
    }
    router.replace("/app");
  }

  if (state === "loading") {
    return (
      <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
        <PageHeader />
        <p className="text-center text-sm text-zinc-500 py-16">جاري التحميل...</p>
      </main>
    );
  }
  if (state === "missing" || !p) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
        <PageHeader />
        <p className="text-center text-sm text-zinc-400 py-16">هذا الملف غير متاح.</p>
      </main>
    );
  }

  const req = p.request;
  const yn = (v: boolean) => (v ? "نعم" : "لا");

  let action: ReactNode;
  if (!req) {
    action = (
      <button
        type="button"
        onClick={() => setWriting(true)}
        className="w-full py-3.5 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 transition"
      >
        إرسال طلب مراسلة
      </button>
    );
  } else if (req.status === "rejected") {
    action = (
      <p className="text-center text-sm text-zinc-500 py-3">
        {req.direction === "in" ? "رفضتَ طلب هذا المستخدم." : "لا يمكن إرسال طلب لهذا المستخدم."}
      </p>
    );
  } else {
    action = (
      <button
        type="button"
        onClick={() => router.push(`/app/chat/${req.id}`)}
        className="w-full py-3.5 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 transition"
      >
        {req.status === "accepted"
          ? "فتح المحادثة"
          : req.direction === "in"
          ? "لديك طلب منه، افتحه للرد"
          : "طلبك قيد الانتظار، فتح المحادثة"}
      </button>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
      <PageHeader title={p.display_name}>
        <DotsMenu
          items={[
            { label: "الإبلاغ عن المستخدم", danger: true, onClick: () => setReporting(true) },
            { label: "حظر المستخدم", danger: true, onClick: () => setConfirmBlock(true) },
          ]}
        />
      </PageHeader>

      <div className="max-w-xl mx-auto p-4 pb-32 space-y-4">
        <div className="bg-[#141419] border border-zinc-800 rounded-2xl overflow-hidden">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={p.display_name} className="w-full max-h-[28rem] object-cover" />
          ) : (
            <div className="h-48 bg-purple-950/40 flex items-center justify-center text-5xl text-purple-300 font-bold">
              {p.display_name.charAt(0)}
            </div>
          )}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">{p.display_name}</h1>
              <span className={`text-sm font-bold px-3 py-1 rounded-full border ${compatClasses(p.compat)}`}>
                توافق {p.compat}%
              </span>
            </div>
            <p className="text-sm text-zinc-300">
              {p.age} سنة · {p.city}
            </p>
            {p.gender === "female" && p.mahr !== null && (
              <p className="text-purple-300 font-bold">المهر: {formatMoney(p.mahr)} ريال</p>
            )}
            <p className={`text-xs ${isOnline(p.last_seen) ? "text-emerald-400" : "text-zinc-500"}`}>
              {lastSeenText(p.last_seen)}
            </p>
          </div>
        </div>

        <Card title="نبذة">
          <p className="text-sm leading-relaxed text-zinc-200 whitespace-pre-wrap">{p.bio}</p>
        </Card>

        {p.gender === "female" && p.conditions.length > 0 && (
          <Card title="شروطها في الزواج">
            <ol className="space-y-2">
              {p.conditions.map((c, i) => (
                <li key={i} className="flex gap-3 text-sm text-zinc-200">
                  <span className="text-purple-400 font-bold">{i + 1}</span>
                  <span className="whitespace-pre-wrap">{c}</span>
                </li>
              ))}
            </ol>
          </Card>
        )}

        <Card title="المواصفات">
          <Row label="الحالة الاجتماعية" value={MARITAL_LABELS[p.gender]?.[p.marital_status] ?? p.marital_status} />
          <Row label="عدد الأولاد" value={p.children_count} />
          <Row label="الطول" value={`${p.height_cm} سم`} />
          <Row label="الوزن" value={`${p.weight_kg} كجم`} />
          <Row label="لون البشرة" value={p.skin_color} />
          <Row label="المذهب" value={p.sect === "sunni" ? "سني" : "شيعي"} />
          <Row label="التدخين" value={p.smoker ? "يدخّن" : "لا يدخّن"} />
          <Row
            label="مرض مزمن"
            value={p.chronic_illness ? `نعم: ${p.chronic_illness_details ?? ""}` : "لا"}
          />
          {p.gender === "female" && p.veil && <Row label="الحجاب" value={p.veil === "niqab" ? "نقاب" : "حجاب"} />}
        </Card>

        <Card title="الحياة والزواج">
          <Row label="التعليم" value={p.education} />
          <Row label="العمل" value={p.employed ? p.job_title ?? "يعمل" : "لا يعمل"} />
          <Row label="جنسية الأب" value={p.father_nationality} />
          <Row label="جنسية الأم" value={p.mother_nationality} />
          <Row label="المدينة الحالية" value={p.city} />
          <Row label="الانتقال لمدينة أخرى" value={yn(p.can_relocate)} />
          <Row label="حفل الزواج" value={p.wedding_type === "simple" ? "مختصر" : "كبير"} />
        </Card>

        <Card title="الهوايات">
          <div className="flex flex-wrap gap-2">
            {p.hobbies.map((h) => (
              <span
                key={h.id}
                className={`px-3 py-1.5 rounded-full border text-xs ${
                  h.shared
                    ? "border-emerald-600 bg-emerald-950/50 text-emerald-300"
                    : "border-zinc-700 text-zinc-300"
                }`}
              >
                {h.name}
              </span>
            ))}
          </div>
          <p className="text-xs text-zinc-500 pt-1">الهوايات المشتركة معك باللون الأخضر</p>
        </Card>

        {error && !writing && <p className="text-sm text-red-400 text-center">{error}</p>}
      </div>

      <div className="fixed bottom-0 inset-x-0 z-20 bg-[#0b0b0e]/95 backdrop-blur border-t border-zinc-800 p-3">
        <div className="max-w-xl mx-auto">{action}</div>
      </div>

      <Modal open={writing} title="طلب مراسلة" onClose={() => !busy && setWriting(false)}>
        <p className="text-xs text-zinc-400 leading-relaxed">
          اكتب رسالة تعريفية مهذبة. يمكنك إرسال <b>3 رسائل فقط</b> حتى يقبل الطرف الآخر الطلب، وبعد القبول تفتح المحادثة.
        </p>
        <textarea
          className={`${inputClass} resize-none`}
          rows={5}
          maxLength={2000}
          placeholder="السلام عليكم..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={sendRequest}
            disabled={busy}
            className="flex-1 py-3 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {busy ? "جاري الإرسال..." : "إرسال"}
          </button>
          <button
            type="button"
            onClick={() => setWriting(false)}
            disabled={busy}
            className="px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300"
          >
            إلغاء
          </button>
        </div>
      </Modal>

      <ReportModal
        open={reporting}
        userId={p.id}
        userName={p.display_name}
        onClose={() => setReporting(false)}
        onBlock={() => setConfirmBlock(true)}
      />

      <Modal open={confirmBlock} title={`حظر ${p.display_name}؟`} onClose={() => !busy && setConfirmBlock(false)}>
        <p className="text-sm text-zinc-400 leading-relaxed">
          لن يظهر لك ولن تظهر له، وتُحذف أي محادثة بينكما. يمكنك رفع الحظر لاحقاً من الإعدادات.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={block}
            disabled={busy}
            className="flex-1 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-500 disabled:bg-zinc-800"
          >
            {busy ? "..." : "حظر"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmBlock(false)}
            disabled={busy}
            className="px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300"
          >
            إلغاء
          </button>
        </div>
      </Modal>
    </main>
  );
}
