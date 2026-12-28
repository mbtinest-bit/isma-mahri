"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal, PageHeader, inputClass } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { errMsg } from "@/lib/format";

function Item({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between bg-[#141419] border border-zinc-800 hover:border-purple-500/60 rounded-xl px-4 py-3.5 text-sm"
    >
      <span>{children}</span>
      <span className="text-zinc-600">‹</span>
    </Link>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { supabase, userId } = useApp();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  async function deleteAccount() {
    setBusy(true);
    setError("");
    try {
      // نحذف الصور أولاً، ثم الحساب وكل بياناته
      const { data: files } = await supabase.storage.from("photos").list(userId);
      if (files && files.length > 0) {
        await supabase.storage.from("photos").remove(files.map((f) => `${userId}/${f.name}`));
      }
      const { error: e } = await supabase.rpc("delete_my_account");
      if (e) throw e;
      await supabase.auth.signOut();
      router.replace("/");
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
      <PageHeader title="الإعدادات" />
      <div className="max-w-xl mx-auto p-4 space-y-3">
        <Item href="/reset-password">تغيير كلمة المرور</Item>
        <Item href="/app/settings/blocked">قائمة المحظورين</Item>
        <Item href="/app/settings/privacy">سياسة الخصوصية</Item>
        <Item href="/support">الدعم والتواصل</Item>
        <Item href="/app/settings/terms">شروط الاستخدام</Item>

        <div className="pt-4 space-y-3">
          <button
            type="button"
            onClick={logout}
            className="w-full py-3.5 rounded-xl border border-zinc-700 text-zinc-200 hover:border-purple-500 text-sm"
          >
            تسجيل الخروج
          </button>
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="w-full py-3.5 rounded-xl border border-red-900 text-red-400 hover:bg-red-950/40 text-sm"
          >
            حذف الحساب
          </button>
        </div>
      </div>

      <Modal open={deleting} title="حذف الحساب نهائياً؟" onClose={() => !busy && setDeleting(false)}>
        <p className="text-sm text-zinc-400 leading-relaxed">
          سيُحذف حسابك وملفك وصورك وجميع محادثاتك، ولا يمكن التراجع. للتأكيد اكتب كلمة <b className="text-red-400">حذف</b>.
        </p>
        <input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="حذف" />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={deleteAccount}
            disabled={busy || typed.trim() !== "حذف"}
            className="flex-1 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {busy ? "جاري الحذف..." : "حذف حسابي"}
          </button>
          <button
            type="button"
            onClick={() => setDeleting(false)}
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
