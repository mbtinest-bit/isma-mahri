"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { IconBack, IconDots } from "@/components/icons";

export const inputClass =
  "w-full rounded-xl bg-[#0f0f13] border border-zinc-700 focus:border-purple-500 focus:outline-none p-3 text-sm text-white placeholder:text-zinc-600";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm text-zinc-300">{label}</label>
      {children}
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function Choice({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { v: string; l: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`px-4 py-2 rounded-xl border text-sm transition ${
            value === o.v
              ? "border-purple-500 bg-purple-950/50 text-white"
              : "border-zinc-700 bg-[#0f0f13] text-zinc-300 hover:border-purple-500"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

export function YesNo({
  value,
  onChange,
  yes = "نعم",
  no = "لا",
}: {
  value: boolean | null;
  onChange: (v: boolean) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <Choice
      value={value === null ? "" : value ? "y" : "n"}
      options={[
        { v: "y", l: yes },
        { v: "n", l: no },
      ]}
      onChange={(v) => onChange(v === "y")}
    />
  );
}

// زر الرجوع داخل التطبيق (مهم للآيفون لأنه ما فيه زر رجوع)
export function BackButton({ fallback = "/app" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="رجوع"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="p-2 rounded-full text-zinc-200 hover:bg-zinc-800"
    >
      <IconBack />
    </button>
  );
}

export function PageHeader({ title, children }: { title?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-2 h-14 px-3 bg-[#0b0b0e]/95 backdrop-blur border-b border-zinc-800">
      <BackButton />
      <div className="flex-1 min-w-0 font-bold truncate">{title}</div>
      {children}
    </header>
  );
}

export function Avatar({ url, name, size = 48 }: { url?: string | null; name: string; size?: number }) {
  const style = { width: size, height: size };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} style={style} className="rounded-full object-cover shrink-0 bg-zinc-800" />;
  }
  return (
    <div
      style={{ ...style, fontSize: size * 0.4 }}
      className="rounded-full shrink-0 bg-purple-950 text-purple-300 flex items-center justify-center font-bold"
    >
      {name.trim().charAt(0) || "؟"}
    </div>
  );
}

export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir="rtl"
        className="w-full max-w-md bg-[#141419] border border-zinc-800 rounded-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-bold text-lg">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// قائمة النقاط الثلاث
export function DotsMenu({ items }: { items: { label: string; danger?: boolean; onClick: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="المزيد"
        onClick={() => setOpen((o) => !o)}
        className="p-2 rounded-full text-zinc-200 hover:bg-zinc-800"
      >
        <IconDots />
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-30 min-w-44 bg-[#1c1c24] border border-zinc-700 rounded-xl shadow-xl overflow-hidden">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              onClick={() => {
                setOpen(false);
                it.onClick();
              }}
              className={`w-full text-right px-4 py-3 text-sm hover:bg-zinc-800 ${
                it.danger ? "text-red-400" : "text-zinc-200"
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
