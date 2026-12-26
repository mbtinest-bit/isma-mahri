import { LegalPage } from "@/components/legal-page";
import { TERMS_SECTIONS } from "@/lib/legal";

export default function TermsPage() {
  return <LegalPage title="شروط الاستخدام" sections={TERMS_SECTIONS} fallback="/app/settings" />;
}
