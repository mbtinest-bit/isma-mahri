"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useApp } from "@/lib/app-context";
import { IconChat, IconGear, IconUser, IconUsers } from "@/components/icons";

type Tab = "browse" | "messages" | "me";

export function TabsShell({ active, children }: { active: Tab; children: ReactNode }) {
  const { pendingCount } = useApp();

  const tabs: { id: Tab; href: string; label: string; icon: ReactNode }[] = [
    { id: "browse", href: "/app", label: "تصفح", icon: <IconUsers /> },
    { id: "messages", href: "/app/messages", label: "الرسائل", icon: <IconChat /> },
    { id: "me", href: "/app/me", label: "ملفي", icon: <IconUser /> },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-[#0b0b0e] text-white">
      <header className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-[#0b0b0e]/95 backdrop-blur border-b border-zinc-800">
        <span className="text-xl font-bold text-purple-400">مهري</span>
        <Link href="/app/settings" aria-label="الإعدادات" className="p-2 rounded-full text-zinc-300 hover:bg-zinc-800">
          <IconGear />
        </Link>
      </header>

      <div className="max-w-xl mx-auto pb-24">{children}</div>

      <nav className="fixed bottom-0 inset-x-0 z-20 bg-[#101015]/95 backdrop-blur border-t border-zinc-800">
        <div className="max-w-xl mx-auto grid grid-cols-3">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-xs ${
                active === t.id ? "text-purple-400" : "text-zinc-500"
              }`}
            >
              <span className="relative">
                {t.icon}
                {t.id === "messages" && pendingCount > 0 && (
                  <span className="absolute -top-1.5 -left-2.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 text-center">
                    {pendingCount}
                  </span>
                )}
              </span>
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
