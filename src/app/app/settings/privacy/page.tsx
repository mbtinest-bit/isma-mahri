import { LegalPage } from "@/components/legal-page";
import { PRIVACY_SECTIONS } from "@/lib/legal";

export default function PrivacyPage() {
  return <LegalPage title="سياسة الخصوصية" sections={PRIVACY_SECTIONS} fallback="/app/settings" />;
}
