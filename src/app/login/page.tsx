import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginCard } from "@/components/auth/login-card";
import { PRIVACY_PATH, TERMS_PATH } from "@/components/legal/legal-links";
import { Notice } from "@/components/ui/notice";
import { firstParam, safeNextPath } from "@/lib/auth-redirect";
import { loginErrorMessage } from "@/lib/login-errors";
import { getLoginMethods } from "@/server/auth/methods";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke BagiStruk dengan Google atau link email untuk scan struk dan menyimpan riwayat tagihan.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(firstParam(params.next));
  const viewer = await getViewer();
  if (viewer.kind === "signed-in") redirect(next);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-100 space-y-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-extrabold hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Kembali ke beranda
        </Link>
        {viewer.kind === "unconfigured" ? (
          <Notice tone="error" title="Login belum bisa dipakai">
            {viewer.message}
          </Notice>
        ) : (
          <LoginCard
            next={next}
            methods={getLoginMethods()}
            initialError={loginErrorMessage(firstParam(params.error))}
          />
        )}
        <p className="text-center text-xs leading-relaxed text-ink-soft">
          Dengan masuk, kamu menyetujui{" "}
          <Link href={TERMS_PATH} className="font-extrabold text-ink underline underline-offset-2">
            Ketentuan Layanan
          </Link>{" "}
          dan{" "}
          <Link href={PRIVACY_PATH} className="font-extrabold text-ink underline underline-offset-2">
            Kebijakan Privasi
          </Link>{" "}
          BagiStruk.
        </p>
      </div>
    </main>
  );
}
