import { LegalPage } from "@/components/legal-page";
import { SUPPORT_SECTIONS } from "@/lib/legal";

export default function SupportPage() {
  return <LegalPage title="الدعم والتواصل" sections={SUPPORT_SECTIONS} />;
}
