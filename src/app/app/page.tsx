"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TabsShell } from "@/components/tabs-shell";
import { Avatar, inputClass } from "@/components/ui";
import { IconFilter } from "@/components/icons";
import { useApp } from "@/lib/app-context";
import { useSignedUrls } from "@/lib/photos";
import { compatClasses, errMsg, formatMoney, isOnline, lastSeenText } from "@/lib/format";

interface Row {
  id: string;
  display_name: string;
  gender: string;
  age: number;
  city: string;
  mahr: number | null;
  job_title: string | null;
  photo_path: string | null;
  last_seen: string;
  compat: number;
  inactive: boolean;
}

interface Filters {
  sort: "recent" | "compat";
  minAge: string;
  maxAge: string;
  minMahr: string;
  maxMahr: string;
  city: string;
}

const PAGE = 30;
const EMPTY: Filters = { sort: "recent", minAge: "", maxAge: "", minMahr: "", maxMahr: "", city: "" };

function toNum(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function Browse() {
  const { supabase, gender } = useApp();
  const seekingWomen = gender === "male"; // الرجل يتصفح البنات (ويظهر المهر)

  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [showFilters, setShowFilters] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  const photos = useSignedUrls(
    supabase,
    rows.map((r) => r.photo_path)
  );

  const load = useCallback(
    async (f: Filters, offset: number) => {
      setLoading(true);
      setError("");
      const { data, error: e } = await supabase.rpc("browse_profiles", {
        p_sort: f.sort,
        p_min_age: toNum(f.minAge),
        p_max_age: toNum(f.maxAge),
        p_min_mahr: toNum(f.minMahr),
        p_max_mahr: toNum(f.maxMahr),
        p_city: f.city.trim() === "" ? null : f.city.trim(),
        p_limit: PAGE,
        p_offset: offset,
      });
      if (e) {
        setError(errMsg(e));
      } else {
        const list = (data ?? []) as Row[];
        setRows((cur) => (offset === 0 ? list : [...cur, ...list]));
        setHasMore(list.length === PAGE);
      }
      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    load(applied, 0);
  }, [applied, load]);

  function setSort(sort: "recent" | "compat") {
    const next = { ...draft, sort };
    setDraft(next);
    setApplied(next);
  }

  const activeFilters =
    [applied.minAge, applied.maxAge, applied.minMahr, applied.maxMahr, applied.city].filter((x) => x.trim() !== "").length;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex-1 flex gap-2">
          <button
            type="button"
            onClick={() => setSort("recent")}
            className={`flex-1 py-2 rounded-xl border text-sm ${
              applied.sort === "recent" ? "border-purple-500 bg-purple-950/50" : "border-zinc-700 text-zinc-400"
            }`}
          >
            الأحدث ظهوراً
          </button>
          <button
            type="button"
            onClick={() => setSort("compat")}
            className={`flex-1 py-2 rounded-xl border text-sm ${
              applied.sort === "compat" ? "border-purple-500 bg-purple-950/50" : "border-zinc-700 text-zinc-400"
            }`}
          >
            أعلى توافق
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          aria-label="الفلاتر"
          className={`relative p-2.5 rounded-xl border ${
            showFilters || activeFilters > 0 ? "border-purple-500 text-purple-300" : "border-zinc-700 text-zinc-400"
          }`}
        >
          <IconFilter size={20} />
          {activeFilters > 0 && (
            <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-purple-600 text-[10px] leading-4 text-center text-white">
              {activeFilters}
            </span>
          )}
        </button>
      </div>

      {showFilters && (
        <div className="bg-[#141419] border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">العمر من</label>
              <input
                className={inputClass}
                type="number"
                inputMode="numeric"
                value={draft.minAge}
                onChange={(e) => setDraft({ ...draft, minAge: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">إلى</label>
              <input
                className={inputClass}
                type="number"
                inputMode="numeric"
                value={draft.maxAge}
                onChange={(e) => setDraft({ ...draft, maxAge: e.target.value })}
              />
            </div>
            {seekingWomen && (
              <>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">المهر من (ريال)</label>
                  <input
                    className={inputClass}
                    type="number"
                    inputMode="numeric"
                    value={draft.minMahr}
                    onChange={(e) => setDraft({ ...draft, minMahr: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">إلى</label>
                  <input
                    className={inputClass}
                    type="number"
                    inputMode="numeric"
                    value={draft.maxMahr}
                    onChange={(e) => setDraft({ ...draft, maxMahr: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>
          <div className="space-y-1">
            <label className="text-xs text-zinc-400">المدينة</label>
            <input
              className={inputClass}
              placeholder="اكتب اسم المدينة"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setApplied(draft)}
              className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-sm"
            >
              تطبيق
            </button>
            <button
              type="button"
              onClick={() => {
                const cleared = { ...EMPTY, sort: draft.sort };
                setDraft(cleared);
                setApplied(cleared);
              }}
              className="px-5 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 text-sm"
            >
              مسح
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-400 text-center">{error}</p>}

      <div className="space-y-3">
        {rows.map((r) => (
          <Link
            key={r.id}
            href={`/app/user/${r.id}`}
            className={`flex gap-3 items-center bg-[#141419] border border-zinc-800 hover:border-purple-500/60 rounded-2xl p-3 transition ${
              r.inactive ? "opacity-60" : ""
            }`}
          >
            <div className="relative">
              <Avatar url={r.photo_path ? photos[r.photo_path] : null} name={r.display_name} size={72} />
              {isOnline(r.last_seen) && (
                <span className="absolute bottom-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#141419]" />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold truncate">{r.display_name}</h3>
                <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-full border ${compatClasses(r.compat)}`}>
                  توافق {r.compat}%
                </span>
              </div>
              <p className="text-sm text-zinc-300">
                {r.age} سنة · {r.city}
              </p>
              {r.gender === "female" && r.mahr !== null && (
                <p className="text-sm text-purple-300">المهر: {formatMoney(r.mahr)} ريال</p>
              )}
              {r.gender === "male" && r.job_title && <p className="text-sm text-zinc-400">{r.job_title}</p>}
              <p className="text-xs text-zinc-500">{lastSeenText(r.last_seen)}</p>
            </div>
          </Link>
        ))}
      </div>

      {loading && <p className="text-center text-sm text-zinc-500 py-4">جاري التحميل...</p>}

      {!loading && rows.length === 0 && !error && (
        <p className="text-center text-sm text-zinc-500 py-10">
          لا توجد نتائج الآن. جرّب تغيير الفلاتر أو عد لاحقاً.
        </p>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          onClick={() => load(applied, rows.length)}
          className="w-full py-3 rounded-xl border border-zinc-700 text-sm text-zinc-300 hover:border-purple-500"
        >
          عرض المزيد
        </button>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <TabsShell active="browse">
      <Browse />
    </TabsShell>
  );
}
