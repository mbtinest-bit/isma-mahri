"use client";

import { useCallback, useEffect, useState } from "react";
import { Avatar, PageHeader } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { useSignedUrls } from "@/lib/photos";
import { errMsg } from "@/lib/format";

interface Blocked {
  id: string;
  display_name: string;
  photo_path: string | null;
}

export default function BlockedPage() {
  const { supabase } = useApp();
  const [list, setList] = useState<Blocked[] | null>(null);
  const [error, setError] = useState("");
  const photos = useSignedUrls(
    supabase,
    (list ?? []).map((b) => b.photo_path)
  );

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("list_blocked");
    if (e) setError(errMsg(e));
    else setList((data ?? []) as Blocked[]);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function unblock(id: string) {
    const { error: e } = await supabase.rpc("unblock_user", { p_user: id });
    if (e) setError(errMsg(e));
    else setList((cur) => (cur ?? []).filter((b) => b.id !== id));
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
      <PageHeader title="قائمة المحظورين" />
      <div className="max-w-xl mx-auto p-4 space-y-3">
        {error && <p className="text-sm text-red-400 text-center">{error}</p>}
        {list === null && !error && <p className="text-center text-sm text-zinc-500 py-10">جاري التحميل...</p>}
        {list?.length === 0 && <p className="text-center text-sm text-zinc-500 py-10">لم تحظر أحداً.</p>}
        {list?.map((b) => (
          <div key={b.id} className="flex items-center gap-3 bg-[#141419] border border-zinc-800 rounded-xl p-3">
            <Avatar url={b.photo_path ? photos[b.photo_path] : null} name={b.display_name} size={44} />
            <span className="flex-1 font-bold truncate">{b.display_name}</span>
            <button
              type="button"
              onClick={() => unblock(b.id)}
              className="px-4 py-2 rounded-lg border border-zinc-600 text-sm hover:border-purple-500"
            >
              رفع الحظر
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
