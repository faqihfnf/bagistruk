import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { FAQ, FEATURES, HOW_IT_WORKS } from "./content";
import { ReceiptIllustration } from "./receipt-illustration";

const SCAN_PATH = "/dashboard/new";
const container = "mx-auto w-full max-w-5xl px-4 sm:px-6";

function LandingNav() {
  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas">
      <div className={cn(container, "flex h-16 items-center justify-between gap-3")}>
        <Link href="/" className="flex min-h-11 items-center">
          <Brand className="text-xl" />
        </Link>
        <nav aria-label="Bagian halaman" className="hidden items-center gap-6 text-sm font-extrabold md:flex">
          <a href="#cara-kerja" className="flex min-h-11 items-center text-ink/80 hover:text-ink">
            Cara kerja
          </a>
          <a href="#fitur" className="flex min-h-11 items-center text-ink/80 hover:text-ink">
            Fitur
          </a>
          <a href="#faq" className="flex min-h-11 items-center text-ink/80 hover:text-ink">
            FAQ
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={buttonClasses({ size: "sm" })}>
            Masuk
          </Link>
          <Link href={SCAN_PATH} className={buttonClasses({ variant: "primary", size: "sm" })}>
            Mulai gratis
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className={cn(container, "py-8 md:py-14")}>
      <div className="grid items-center gap-8 md:grid-cols-12">
        <div className="space-y-5 md:col-span-7">
          <p className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-pending px-2.5 py-1 text-xs font-extrabold">
            <Sparkles aria-hidden="true" className="size-3.5" /> Untuk struk restoran dan pesanan online Indonesia
          </p>
          <h1 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-4xl lg:text-[42px]">
            Foto struk atau screenshot GoFood, lalu bagi tagihan per menu.
          </h1>
          <p className="text-base font-medium leading-relaxed text-ink/80">
            Vision AI membaca daftar menu dan mengabaikan harga coret promo. Pajak, ongkir, dan voucher dibagi
            proporsional. Kirim satu link ke grup WhatsApp, teman cukup cek bagiannya lalu transfer tanpa login.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={SCAN_PATH} className={buttonClasses({ variant: "primary" })}>
              Mulai scan struk <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a href="#cara-kerja" className={buttonClasses({ elevated: true })}>
              Lihat cara kerja
            </a>
          </div>
          <p className="text-xs font-bold text-ink-soft">
            Tanpa potongan admin · Teman tidak perlu login · Foto struk dihapus otomatis setelah 30 hari
          </p>
        </div>
        <div className="md:col-span-5">
          <ReceiptIllustration />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="cara-kerja" className="scroll-mt-16 border-t-2 border-ink bg-muted">
      <div className={cn(container, "py-10 md:py-12")}>
        <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Cara kerjanya</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((step) => (
            <li key={step.step}>
              <Card as="div" className="h-full space-y-2 p-4">
                <span className="inline-block rounded-md border-2 border-ink bg-pending px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums">
                  {step.step}
                </span>
                <h3 className="text-sm font-extrabold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink/75">{step.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="fitur" className="scroll-mt-16 border-t-2 border-ink bg-canvas">
      <div className={cn(container, "py-10 md:py-12")}>
        <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Dirancang untuk patungan sehari-hari</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card as="article" key={feature.title} className="space-y-2 p-4">
              <span
                className={cn("inline-block rounded-md border-2 border-ink px-2 py-0.5 text-[11px] font-extrabold", feature.tone)}
              >
                {feature.badge}
              </span>
              <h3 className="text-sm font-extrabold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-ink/75">{feature.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t-2 border-ink bg-muted">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 md:py-12">
        <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Pertanyaan umum</h2>
        <div className="space-y-2.5">
          {FAQ.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group overflow-hidden rounded-xl border-2 border-ink bg-surface shadow-hard"
            >
              <summary className="flex min-h-11 list-none items-center justify-between gap-3 p-4 text-sm font-extrabold [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="border-t-2 border-dashed border-ink/20 px-4 pb-4 pt-3 text-sm leading-relaxed text-ink/80">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t-2 border-ink bg-canvas">
      <div
        className={cn(
          container,
          "flex flex-col items-center justify-between gap-2 py-6 text-center text-xs font-bold text-ink-soft sm:flex-row sm:text-left"
        )}
      >
        <Brand className="text-base text-ink" />
        <p>Bagi tagihan makan bareng tanpa hitung manual.</p>
      </div>
    </footer>
  );
}

export function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <LandingNav />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Features />
        <Faq />
      </main>
      <LandingFooter />
    </div>
  );
}
