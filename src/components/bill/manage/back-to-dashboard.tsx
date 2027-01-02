import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** The way back from a bill's manage page to the host's list of bills. */
export function BackToDashboard() {
  return (
    <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-extrabold hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" /> Kembali ke dashboard
    </Link>
  );
}
