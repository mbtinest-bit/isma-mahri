import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

// الصور خاصة، فنطلب روابط مؤقتة (ساعة) لعرضها
export async function signedUrlMap(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[]
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter((p): p is string => !!p)));
  const map: Record<string, string> = {};
  if (unique.length === 0) return map;
  const { data } = await supabase.storage.from("photos").createSignedUrls(unique, 3600);
  (data ?? []).forEach((item) => {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  });
  return map;
}

export function useSignedUrls(supabase: SupabaseClient, paths: (string | null | undefined)[]) {
  const key = paths.filter(Boolean).join("|");
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    signedUrlMap(supabase, key ? key.split("|") : []).then((m) => {
      if (active) setMap(m);
    });
    return () => {
      active = false;
    };
  }, [supabase, key]);
  return map;
}
