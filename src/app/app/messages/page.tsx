"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TabsShell } from "@/components/tabs-shell";
import { Avatar } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { useSignedUrls } from "@/lib/photos";
import { errMsg, formatTime, isOnline } from "@/lib/format";

interface Conv {
  request_id: string;
  other_id: string;
  other_name: string;
  other_photo: string | null;
  other_last_seen: string;
  status: "pending" | "accepted";
  direction: "in" | "out";
  last_body: string | null;
  last_at: string;
  my_sent: number;
  compat: number;
}

function Row({ c, photo }: { c: Conv; photo: string | null }) {
  const incomingRequest = c.status === "pending" && c.direction === "in";
  return (
    <Link
      href={`/app/chat/${c.request_id}`}
      className={`flex gap-3 items-center rounded-2xl p-3 border transition ${
        incomingRequest
          ? "bg-purple-950/30 border-purple-500/60"
          : "bg-[#141419] border-zinc-800 hover:border-purple-500/60"
      }`}
    >
      <div className="relative">
        <Avatar url={photo} name={c.other_name} size={52} />
        {isOnline(c.other_last_seen) && (
          <span className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#141419]" />
        )}
      </div>
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold truncate">{c.other_name}</h3>
          <span className="text-[11px] text-zinc-500 shrink-0">{formatTime(c.last_at)}</span>
        </div>
        <p className="text-sm text-zinc-400 truncate">{c.last_body ?? ""}</p>
        <div className="flex gap-2 text-[11px]">
          <span className="text-zinc-500">توافق {c.compat}%</span>
          {incomingRequest && <span className="text-purple-300 font-bold">طلب مراسلة جديد</span>}
          {c.status === "pending" && c.direction === "out" && <span className="text-amber-400">بانتظار الرد</span>}
        </div>
      </div>
    </Link>
  );
}

function Messages() {
  const { supabase, refreshCounts } = useApp();
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [error, setError] = useState("");

  const photos = useSignedUrls(
    supabase,
    (convs ?? []).map((c) => c.other_photo)
  );

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("list_conversations", { p_request: null });
    if (e) {
      setError(errMsg(e));
      return;
    }
    setError("");
    setConvs((data ?? []) as Conv[]);
  }, [supabase]);

  useEffect(() => {
    load();
    refreshCounts();
    const channel = supabase
      .channel("messages-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_requests" }, () => load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => load())
      .subscribe();
    const poll = setInterval(load, 20000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [supabase, load, refreshCounts]);

  if (convs === null) {
    return <p className="text-center text-sm text-zinc-500 py-10">{error || "جاري التحميل..."}</p>;
  }

  const incoming = convs.filter((c) => c.status === "pending" && c.direction === "in");
  const chats = convs.filter((c) => c.status === "accepted");
  const outgoing = convs.filter((c) => c.status === "pending" && c.direction === "out");

  const section = (title: string, list: Conv[]) =>
    list.length > 0 && (
      <section className="space-y-2">
        <h2 className="text-sm font-bold text-zinc-400 px-1">{title}</h2>
        {list.map((c) => (
          <Row key={c.request_id} c={c} photo={c.other_photo ? photos[c.other_photo] ?? null : null} />
        ))}
      </section>
    );

  return (
    <div className="p-4 space-y-5">
      {error && <p className="text-sm text-red-400 text-center">{error}</p>}
      {section("طلبات مراسلة جديدة", incoming)}
      {section("المحادثات", chats)}
      {section("طلبات أرسلتها", outgoing)}
      {convs.length === 0 && (
        <p className="text-center text-sm text-zinc-500 py-12 leading-relaxed">
          لا توجد رسائل بعد.
          <br />
          تصفّح الملفات وأرسل طلب مراسلة لمن تراه مناسباً.
        </p>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <TabsShell active="messages">
      <Messages />
    </TabsShell>
  );
}
