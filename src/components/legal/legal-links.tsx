import Link from "next/link";
import { cn } from "@/components/ui/cn";

export const PRIVACY_PATH = "/privasi";
export const TERMS_PATH = "/ketentuan";

const LINKS = [
  { href: PRIVACY_PATH, label: "Kebijakan Privasi" },
  { href: TERMS_PATH, label: "Ketentuan Layanan" },
] as const;

/** Footer links to the legal pages; each one is a 44px tap target. Pass the text size in className. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <>
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn("inline-flex min-h-11 items-center font-extrabold hover:underline", className)}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}
