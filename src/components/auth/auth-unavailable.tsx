import { AppHeader } from "@/components/layout/app-header";
import { MobileFrame } from "@/components/layout/mobile-frame";
import { Notice } from "@/components/ui/notice";

/** Shown on host-only pages when the server is missing the keys that login needs. */
export function AuthUnavailable({ message }: { message: string }) {
  return (
    <MobileFrame>
      <AppHeader />
      <main className="flex-1 px-4 py-5">
        <Notice tone="error" title="Login belum bisa dipakai">
          {message}
        </Notice>
      </main>
    </MobileFrame>
  );
}
