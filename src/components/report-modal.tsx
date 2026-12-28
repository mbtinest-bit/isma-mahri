"use client";

import { useState } from "react";
import { Modal, inputClass } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { errMsg } from "@/lib/format";

const REASONS = [
  { v: "harassment", l: "تحرش أو إساءة" },
  { v: "fake", l: "حساب وهمي أو معلومات كاذبة" },
  { v: "inappropriate", l: "صورة أو محتوى غير لائق" },
  { v: "scam", l: "احتيال أو طلب مال" },
  { v: "underage", l: "يبدو أنه دون 18 سنة" },
  { v: "other", l: "سبب آخر" },
];

export function ReportModal({
  open,
  userId,
  userName,
  onClose,
  onBlock,
}: {
  open: boolean;
  userId: string;
  userName: string;
  onClose: () => void;
  onBlock?: () => void;
}) {
  const { supabase } = useApp();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (busy) return;
    onClose();
    // نعيد الضبط بعد الإغلاق
    setTimeout(() => {
      setReason("");
      setDetails("");
      setDone(false);
      setError("");
    }, 200);
  }

  async function submit() {
    if (!reason) {
      setError("اختر سبب البلاغ.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: e } = await supabase.rpc("report_user", {
      p_user: userId,
      p_reason: reason,
      p_details: details.trim() === "" ? null : details.trim(),
    });
    setBusy(false);
    if (e) {
      setError(errMsg(e));
      return;
    }
    setDone(true);
  }

  return (
    <Modal open={open} title={done ? "تم إرسال البلاغ" : `الإبلاغ عن ${userName}`} onClose={close}>
      {done ? (
        <>
          <p className="text-sm text-zinc-300 leading-relaxed">
            شكراً لك، سنراجع البلاغ ونتخذ الإجراء المناسب. يمكنك أيضاً حظر المستخدم حتى لا يظهر لك ولا تظهر له.
          </p>
          <div className="flex gap-2">
            {onBlock && (
              <button
                type="button"
                onClick={() => {
                  close();
                  onBlock();
                }}
                className="flex-1 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-500"
              >
                حظر المستخدم
              </button>
            )}
            <button
              type="button"
              onClick={close}
              className="flex-1 py-3 rounded-xl border border-zinc-700 text-zinc-300"
            >
              إغلاق
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-2">
            {REASONS.map((r) => (
              <label
                key={r.v}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer text-sm ${
                  reason === r.v ? "border-purple-500 bg-purple-950/40" : "border-zinc-700"
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  checked={reason === r.v}
                  onChange={() => setReason(r.v)}
                  className="accent-purple-600"
                />
                {r.l}
              </label>
            ))}
          </div>
          <textarea
            className={`${inputClass} resize-none`}
            rows={3}
            maxLength={1000}
            placeholder="تفاصيل إضافية (اختياري)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="flex-1 py-3 rounded-xl font-bold bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500"
            >
              {busy ? "جاري الإرسال..." : "إرسال البلاغ"}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className="px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300"
            >
              إلغاء
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
