"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { routeForStep } from "@/lib/onboarding";

export type Gender = "male" | "female";

interface AppState {
  supabase: SupabaseClient;
  userId: string;
  gender: Gender;
  displayName: string;
  pendingCount: number; // عدد طلبات المراسلة الجديدة
  refreshCounts: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [session, setSession] = useState<{ userId: string; gender: Gender; displayName: string } | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState("");

  const refreshCounts = useCallback(async () => {
    const { data } = await supabase.rpc("list_conversations", { p_request: null });
    const rows = (data ?? []) as { direction: string; status: string }[];
    setPendingCount(rows.filter((r) => r.direction === "in" && r.status === "pending").length);
  }, [supabase]);

  // بوابة الدخول: لازم مسجّل ومكمّل ملفه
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
      const { data: p, error: e } = await supabase
        .from("profiles")
        .select("display_name, gender, onboarding_step")
        .eq("id", user.id)
        .single();
      if (!active) return;
      if (e || !p) {
        setError("تعذر تحميل بياناتك، حدّث الصفحة.");
        return;
      }
      if (p.onboarding_step !== "done") {
        router.replace(routeForStep(p.onboarding_step));
        return;
      }
      setSession({ userId: user.id, gender: p.gender as Gender, displayName: p.display_name ?? "" });
    })();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  // آخر ظهور: كل دقيقتين والتطبيق مفتوح
  useEffect(() => {
    if (!session) return;
    const touch = () => {
      if (document.visibilityState === "visible") {
        supabase.rpc("touch_last_seen").then(() => undefined);
      }
    };
    touch();
    const timer = setInterval(touch, 120000);
    document.addEventListener("visibilitychange", touch);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", touch);
    };
  }, [session, supabase]);

  // عدّاد الطلبات: لحظي + تحديث احتياطي كل 30 ثانية
  useEffect(() => {
    if (!session) return;
    refreshCounts();
    const channel = supabase
      .channel("app-counts")
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_requests" }, () => {
        refreshCounts();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        refreshCounts();
      })
      .subscribe();
    const poll = setInterval(refreshCounts, 30000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [session, supabase, refreshCounts]);

  if (!session) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center">
        <p className="text-sm text-zinc-400">{error || "جاري التحميل..."}</p>
      </main>
    );
  }

  return (
    <Ctx.Provider value={{ supabase, ...session, pendingCount, refreshCounts }}>{children}</Ctx.Provider>
  );
}
