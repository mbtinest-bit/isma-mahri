// يترجم أخطاء Supabase الشائعة للعربية
export function authError(e: unknown): string {
  const raw =
    typeof e === "object" && e !== null && "message" in e ? String((e as { message: unknown }).message) : "";
  const m = raw.toLowerCase();

  if (m.includes("invalid login credentials")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "هذا البريد مسجّل مسبقاً، سجّل دخولك أو استعد كلمة المرور.";
  if (m.includes("pwned") || m.includes("compromised") || m.includes("leaked"))
    return "كلمة المرور هذه معروفة ومسرّبة سابقاً، اختر كلمة أخرى.";
  if (m.includes("same password") || m.includes("different from the old"))
    return "كلمة المرور الجديدة يجب أن تختلف عن القديمة.";
  if (m.includes("password should be") || m.includes("weak password"))
    return "كلمة المرور ضعيفة، استخدم 8 أحرف على الأقل.";
  if (m.includes("rate limit") || m.includes("too many") || (m.includes("after") && m.includes("seconds")))
    return "محاولات كثيرة، انتظر قليلاً ثم حاول مرة أخرى.";
  if (m.includes("email not confirmed")) return "لم يتم تأكيد هذا البريد بعد.";
  if (m.includes("invalid email") || m.includes("unable to validate email")) return "البريد الإلكتروني غير صالح.";
  if (m.includes("failed to fetch")) return "تعذر الاتصال بالخادم، تأكد من الإنترنت.";
  if (m.includes("session") && m.includes("missing")) return "انتهت الجلسة، اطلب رابطاً جديداً.";
  return raw || "حدث خطأ، حاول مرة أخرى.";
}
