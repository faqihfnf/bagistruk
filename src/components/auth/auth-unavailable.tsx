import { AppHeader } from "@/components/layout/app-header";
import { PageBody, PageFrame } from "@/components/layout/page-frame";
import { Notice } from "@/components/ui/notice";

/** Shown on host-only pages when the server is missing the keys that login needs. */
export function AuthUnavailable({ message }: { message: string }) {
  return (
    <PageFrame>
      <AppHeader />
      <PageBody width="narrow">
        <Notice tone="error" title="Login belum bisa dipakai">
          {message}
        </Notice>
      </PageBody>
    </PageFrame>
  );
}
