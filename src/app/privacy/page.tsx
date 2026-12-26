import { LegalPage } from "@/components/legal-page";
import { PRIVACY_SECTIONS } from "@/lib/legal";

export default function PrivacyPublicPage() {
  return <LegalPage title="سياسة الخصوصية" sections={PRIVACY_SECTIONS} />;
}
