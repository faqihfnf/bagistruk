import type { Metadata } from "next";
import { TERMS_OF_SERVICE } from "@/components/legal/content";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: TERMS_OF_SERVICE.title,
  description: TERMS_OF_SERVICE.description,
};

export default function TermsPage() {
  return <LegalPage document={TERMS_OF_SERVICE} />;
}
