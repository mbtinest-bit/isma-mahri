// خطوات التسجيل بالترتيب، وكل خطوة لها صفحتها
export type OnboardingStep =
  | "pledge1"
  | "pledge2"
  | "test"
  | "basics"
  | "hobbies"
  | "specs"
  | "photo"
  | "done";

export function routeForStep(step: string | null | undefined): string {
  switch (step) {
    case "pledge1":
    case "pledge2":
      return "/pledge";
    case "test":
      return "/test";
    case "basics":
    case "hobbies":
    case "specs":
    case "photo":
      return "/onboarding";
    case "done":
      return "/app";
    default:
      return "/pledge";
  }
}

// يوحّد الكتابة العربية عشان الفروقات البسيطة (همزة، تاء مربوطة، علامات ترقيم) ما تفشل المطابقة
export function normalizeArabic(text: string) {
  return text
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[،,.!?؟:؛;"'()]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, "")
    .trim();
}
