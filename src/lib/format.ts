export function isOnline(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return Date.now() - new Date(iso).getTime() < 3 * 60 * 1000;
}

function plural(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

export function lastSeenText(iso: string | null | undefined): string {
  if (!iso) return "";
  if (isOnline(iso)) return "متصل الآن";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `آخر ظهور قبل ${plural(mins, "دقيقة", "دقيقتين", "دقائق", "دقيقة")}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور قبل ${plural(hours, "ساعة", "ساعتين", "ساعات", "ساعة")}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "آخر ظهور أمس";
  if (days < 30) return `آخر ظهور قبل ${plural(days, "يوم", "يومين", "أيام", "يوماً")}`;
  const months = Math.floor(days / 30);
  return `آخر ظهور قبل ${plural(months, "شهر", "شهرين", "أشهر", "شهراً")}`;
}

export function compatClasses(n: number): string {
  if (n >= 80) return "bg-emerald-950/60 text-emerald-300 border-emerald-700";
  if (n >= 60) return "bg-purple-950/60 text-purple-300 border-purple-700";
  if (n >= 40) return "bg-amber-950/60 text-amber-300 border-amber-700";
  return "bg-red-950/60 text-red-300 border-red-800";
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  const sameDay = new Date().toDateString() === d.toDateString();
  const time = d.toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" });
  if (sameDay) return time;
  return `${d.toLocaleDateString("ar-SA-u-nu-latn", { day: "numeric", month: "short" })} ${time}`;
}

export function formatMoney(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === "") return "";
  return Number(n).toLocaleString("en-US");
}

export function errMsg(e: unknown): string {
  if (typeof e === "object" && e !== null && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "حدث خطأ، حاول مرة أخرى.";
}

export const MARITAL_LABELS: Record<string, Record<string, string>> = {
  female: { single: "عزباء", divorced: "منفصلة", widowed: "أرملة" },
  male: { single: "أعزب", divorced: "منفصل", widowed: "أرمل", married: "متزوج (معدّد)" },
};
