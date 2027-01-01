import type { Metadata } from "next";
import { PRIVACY_POLICY } from "@/components/legal/content";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: PRIVACY_POLICY.title,
  description: PRIVACY_POLICY.description,
};

export default function PrivacyPage() {
  return <LegalPage document={PRIVACY_POLICY} />;
}
