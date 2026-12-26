import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // نقبل مسارات داخل الموقع فقط (حماية من التحويل لموقع خارجي)
  const rawNext = searchParams.get("next") ?? "/pledge";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/pledge";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // رابط استعادة كلمة المرور منتهي أو فتحه من متصفح مختلف
  if (next.startsWith("/reset-password")) {
    return NextResponse.redirect(`${origin}/forgot-password?error=link`);
  }
  return NextResponse.redirect(`${origin}/`);
}
