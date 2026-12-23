"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { routeForStep } from "@/lib/onboarding";

// صفحة مؤقتة، تُستبدل في الخطوة 5 بالتطبيق الرئيسي (تصفح / ملفي / رسائل)
export default function AppHome() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [name, setName] = useState("");

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("display_name, onboarding_step")
        .eq("id", user.id)
        .single();
      if (data && data.onboarding_step !== "done") {
        router.replace(routeForStep(data.onboarding_step));
        return;
      }
      setName(data?.display_name ?? "");
    })();
  }, [router, supabase]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#141419] border border-zinc-800 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-purple-400">أهلاً {name} 👋</h1>
        <p className="text-sm text-zinc-400">اكتمل ملفك. صفحة التصفح والرسائل قيد البناء في الخطوة القادمة.</p>
        <button onClick={logout} className="text-sm text-zinc-400 hover:text-white underline">
          تسجيل الخروج
        </button>
      </div>
    </main>
  );
}
