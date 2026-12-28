"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Avatar, BackButton, DotsMenu, Modal } from "@/components/ui";
import { ReportModal } from "@/components/report-modal";
import { IconSend } from "@/components/icons";
import { useApp } from "@/lib/app-context";
import { signedUrlMap } from "@/lib/photos";
import { errMsg, formatTime, isOnline, lastSeenText } from "@/lib/format";

interface Msg {
  id: number;
  sender_id: string;
  body: string;
  created_at: string;
}

interface Conv {
  request_id: string;
  other_id: string;
  other_name: string;
  other_photo: string | null;
  other_last_seen: string;
  status: "pending" | "accepted";
  direction: "in" | "out";
  my_sent: number;
  compat: number;
}

const MAX_PENDING = 3;

function mergeMessages(prev: Msg[], incoming: Msg[]): Msg[] {
  const map = new Map<number, Msg>();
  [...prev, ...incoming].forEach((m) => map.set(m.id, m));
  return Array.from(map.values()).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);
}

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { supabase, userId, refreshCounts } = useApp();

  const [conv, setConv] = useState<Conv | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<null | "delete" | "block">(null);
  const [reporting, setReporting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConv = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("list_conversations", { p_request: id });
    const row = ((data ?? []) as Conv[])[0];
    if (!e && !row) {
      router.replace("/app/messages"); // المحادثة حُذفت أو رُفضت أو حُظر الطرف الآخر
      return;
    }
    if (row) setConv(row);
  }, [supabase, id, router]);

  const loadMessages = useCallback(async () => {
    const { data } = await supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: true });
    if (data) setMessages((cur) => mergeMessages(cur, data as Msg[]));
  }, [supabase, id]);

  useEffect(() => {
    loadConv();
    loadMessages();

    const channel = supabase
      .channel(`chat-${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${id}` },
        (payload) => {
          const m = payload.new as Msg;
          setMessages((cur) => mergeMessages(cur, [m]));
          loadConv();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chat_requests", filter: `id=eq.${id}` },
        () => {
          loadConv();
          refreshCounts();
        }
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_requests" }, (payload) => {
        if ((payload.old as { id?: string })?.id === id) router.replace("/app/messages");
      })
      .subscribe();

    // احتياطي إذا انقطع الاتصال اللحظي
    const poll = setInterval(() => {
      loadConv();
      loadMessages();
    }, 15000);

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [supabase, id, loadConv, loadMessages, refreshCounts, router]);

  useEffect(() => {
    if (!conv?.other_photo) return;
    let active = true;
    signedUrlMap(supabase, [conv.other_photo]).then((m) => {
      if (active) setPhoto(conv.other_photo ? m[conv.other_photo] ?? null : null);
    });
    return () => {
      active = false;
    };
  }, [supabase, conv?.other_photo]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const { data, error: e } = await supabase.rpc("send_message", { p_request: id, p_body: body });
    setSending(false);
    if (e) {
      setError(errMsg(e));
      return;
    }
    const r = data as { id: number; created_at: string };
    setMessages((cur) => mergeMessages(cur, [{ id: r.id, sender_id: userId, body, created_at: r.created_at }]));
    setDraft("");
    loadConv();
  }

  async function respond(accept: boolean) {
    setBusy(true);
    setError("");
    const { error: e } = await supabase.rpc("respond_to_request", { p_request: id, p_accept: accept });
    setBusy(false);
    if (e) {
      setError(errMsg(e));
      return;
    }
    refreshCounts();
    if (accept) await loadConv();
    else router.replace("/app/messages");
  }

  async function runConfirmed() {
    if (!conv || !confirm) return;
    setBusy(true);
    const { error: e } =
      confirm === "delete"
        ? await supabase.rpc("delete_conversation", { p_request: id })
        : await supabase.rpc("block_user", { p_user: conv.other_id });
    setBusy(false);
    if (e) {
      setError(errMsg(e));
      setConfirm(null);
      return;
    }
    refreshCounts();
    router.replace("/app/messages");
  }

  if (!conv) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center">
        <p className="text-sm text-zinc-500">جاري التحميل...</p>
      </main>
    );
  }

  const pendingIn = conv.status === "pending" && conv.direction === "in";
  const pendingOut = conv.status === "pending" && conv.direction === "out";
  const left = MAX_PENDING - conv.my_sent;
  const canSend = conv.status === "accepted" || (pendingOut && left > 0);

  return (
    <main dir="rtl" className="h-[100dvh] flex flex-col bg-[#0b0b0e] text-white">
      <header className="flex items-center gap-2 h-14 px-3 border-b border-zinc-800 bg-[#0b0b0e]">
        <BackButton fallback="/app/messages" />
        <Link href={`/app/user/${conv.other_id}`} className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar url={photo} name={conv.other_name} size={38} />
          <div className="min-w-0">
            <p className="font-bold truncate leading-tight">{conv.other_name}</p>
            <p className={`text-[11px] leading-tight ${isOnline(conv.other_last_seen) ? "text-emerald-400" : "text-zinc-500"}`}>
              {lastSeenText(conv.other_last_seen)}
            </p>
          </div>
        </Link>
        <DotsMenu
          items={[
            { label: "الإبلاغ عن المستخدم", danger: true, onClick: () => setReporting(true) },
            { label: "حذف المحادثة", danger: true, onClick: () => setConfirm("delete") },
            { label: "حظر المستخدم", danger: true, onClick: () => setConfirm("block") },
          ]}
        />
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-2">
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return (
            <div
              key={m.id}
              className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${
                mine ? "self-start bg-purple-700 rounded-tr-sm" : "self-end bg-[#1c1c24] rounded-tl-sm"
              }`}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`text-[10px] mt-1 ${mine ? "text-purple-200/70" : "text-zinc-500"}`}>
                {formatTime(m.created_at)}
              </p>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-xs text-red-400 text-center px-3 py-1">{error}</p>}

      {pendingIn && (
        <div className="border-t border-zinc-800 bg-purple-950/30 p-3 space-y-3">
          <p className="text-sm text-zinc-200 text-center leading-relaxed">
            وصلك طلب مراسلة من <b>{conv.other_name}</b> (توافق {conv.compat}%). اطّلع على ملفه قبل أن تقرر.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Link
              href={`/app/user/${conv.other_id}`}
              className="py-3 rounded-xl border border-zinc-600 text-center text-sm hover:border-purple-500"
            >
              عرض الملف
            </Link>
            <button
              type="button"
              onClick={() => respond(true)}
              disabled={busy}
              className="py-3 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-sm disabled:bg-zinc-800"
            >
              قبول
            </button>
            <button
              type="button"
              onClick={() => respond(false)}
              disabled={busy}
              className="py-3 rounded-xl border border-red-800 text-red-400 text-sm hover:bg-red-950/40 disabled:opacity-50"
            >
              رفض
            </button>
          </div>
        </div>
      )}

      {pendingOut && (
        <p className="text-xs text-center text-amber-400 bg-amber-950/20 border-t border-amber-900/40 py-2 px-3">
          {left > 0
            ? `بانتظار قبول طلبك. باقي لك ${left} من ${MAX_PENDING} رسائل.`
            : "أرسلت 3 رسائل. انتظر حتى يقبل الطرف الآخر طلبك."}
        </p>
      )}

      {canSend && (
        <div className="flex items-end gap-2 p-3 border-t border-zinc-800 bg-[#0b0b0e]">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder="اكتب رسالتك..."
            className="flex-1 max-h-32 resize-none rounded-2xl bg-[#141419] border border-zinc-700 focus:border-purple-500 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-zinc-600"
          />
          <button
            type="button"
            onClick={send}
            disabled={sending || draft.trim() === ""}
            aria-label="إرسال"
            className="p-3 rounded-full bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <IconSend size={20} className="-scale-x-100" />
          </button>
        </div>
      )}

      <ReportModal
        open={reporting}
        userId={conv.other_id}
        userName={conv.other_name}
        onClose={() => setReporting(false)}
        onBlock={() => setConfirm("block")}
      />

      <Modal
        open={confirm !== null}
        title={confirm === "delete" ? "حذف المحادثة؟" : `حظر ${conv.other_name}؟`}
        onClose={() => !busy && setConfirm(null)}
      >
        <p className="text-sm text-zinc-400 leading-relaxed">
          {confirm === "delete"
            ? "ستُحذف المحادثة وجميع رسائلها عند الطرفين."
            : "لن يظهر لك ولن تظهر له، وتُحذف المحادثة. يمكنك رفع الحظر لاحقاً من الإعدادات."}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={runConfirmed}
            disabled={busy}
            className="flex-1 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-500 disabled:bg-zinc-800"
          >
            {busy ? "..." : confirm === "delete" ? "حذف" : "حظر"}
          </button>
          <button
            type="button"
            onClick={() => setConfirm(null)}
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
