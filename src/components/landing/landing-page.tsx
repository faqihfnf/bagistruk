import { ArrowRight, Briefcase, ChevronDown, House, PartyPopper, Repeat } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { CONTACT_EMAIL } from "@/components/legal/content";
import { LegalLinks } from "@/components/legal/legal-links";
import { AUTHOR_URL } from "@/lib/site";
import { FAQ, FEATURES, HOW_IT_WORKS, USE_CASES } from "./content";
import { demoFriendView } from "./demo-bill";
import { FriendPreview } from "./friend-preview";
import { ReceiptIllustration } from "./receipt-illustration";
import { Reveal } from "./reveal";
import { ReminderPreview } from "./reminder-preview";
import { SplitDemo } from "./split-demo";

const SCAN_PATH = "/dashboard/new";
const DASHBOARD_PATH = "/dashboard";
const container = "mx-auto w-full max-w-5xl px-4 sm:px-6";
/** Gap between cards of one row as they scroll in, in ms. */
const STAGGER = 90;

const NAV_LINKS = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#coba", label: "Coba" },
  { href: "#fitur", label: "Fitur" },
  { href: "#faq", label: "FAQ" },
] as const;

const USE_CASE_ICONS = { office: Briefcase, home: House, party: PartyPopper, repeat: Repeat } as const;

/** One landing section: a full-width band with a heading and an optional lead line. */
function Section({
  id,
  tone,
  title,
  intro,
  revealsItself = false,
  children,
}: {
  id?: string;
  tone: "canvas" | "muted";
  title: string;
  intro?: string;
  /** Set when the content staggers its own cards in, so it is not revealed twice. */
  revealsItself?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-judul` : undefined}
      className={cn("scroll-mt-16 border-t-2 border-ink", tone === "muted" ? "bg-muted" : "bg-canvas")}
    >
      <div className={cn(container, "py-10 md:py-12")}>
        <Reveal className="mb-5 max-w-2xl space-y-1.5">
          <h2 id={id ? `${id}-judul` : undefined} className="text-xl font-extrabold tracking-[-0.02em]">
            {title}
          </h2>
          {intro && <p className="text-sm leading-relaxed text-ink/75">{intro}</p>}
        </Reveal>
        {revealsItself ? children : <Reveal delay={120}>{children}</Reveal>}
      </div>
    </section>
  );
}

function LandingNav({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas">
      <div className={cn(container, "flex h-16 items-center justify-between gap-3")}>
        <Link href="/" className="flex min-h-11 items-center">
          <Brand className="text-xl" />
        </Link>
        <nav aria-label="Bagian halaman" className="hidden items-center gap-6 text-sm font-extrabold md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="flex min-h-11 items-center text-ink/80 hover:text-ink">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            // One way in for a signed-in host: the dashboard has its own scan button.
            <Link href={DASHBOARD_PATH} className={buttonClasses({ variant: "primary", size: "sm" })}>
              Dashboard <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ size: "sm" })}>
                Masuk
              </Link>
              <Link href={SCAN_PATH} className={buttonClasses({ variant: "primary", size: "sm" })}>
                Mulai gratis
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    // On landscape screens (laptops, desktops) the hero fills the first screen, minus the 4rem
    // header and its border, up to 44rem: past that the centred content would float in wide empty
    // bands. Portrait tablets keep the natural height for the same reason.
    <section className={cn(container, "py-8 md:py-14 md:landscape:flex md:landscape:min-h-[min(calc(100svh-4rem-2px),44rem)] md:landscape:items-center")}>
      <div className="grid w-full items-center gap-8 md:grid-cols-12">
        <div className="space-y-5 md:col-span-7">
          <h1 className="text-[36px] font-extrabold leading-[1.2] min-[390px]:text-[40px] tracking-[-0.02em] sm:text-5xl lg:text-6xl lg:leading-[1.15]">
            {/* One step per line: photo, split, send. */}
            <span className="block">
              Foto{" "}
              <span className="inline-block -rotate-2 rounded-xl border-2 border-ink bg-cta px-2 text-on-accent shadow-hard">
                struk
              </span>
              ,
            </span>
            <span className="block">
              bagi <HeroUnderline>pesanan</HeroUnderline>,
            </span>
            <span className="block">
              kirim <HeroUnderline>link tagihan</HeroUnderline>.
            </span>
          </h1>
          <p className="text-base font-medium leading-relaxed text-ink/80">
            AI membaca menu dan melewati harga coret. Pajak, ongkir, dan diskon ikut dibagi sesuai pesanan
            masing-masing. Teman cukup buka link, tanpa daftar.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={SCAN_PATH} className={buttonClasses({ variant: "primary" })}>
              Mulai scan struk <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a href="#coba" className={buttonClasses({ elevated: true })}>
              Coba tanpa daftar
            </a>
          </div>
          <p className="text-xs font-bold text-ink-soft">
            Gratis, tanpa potongan admin · Foto struk dihapus otomatis setelah 30 hari
          </p>
        </div>
        <div className="md:col-span-5">
          <ReceiptIllustration />
        </div>
      </div>
    </section>
  );
}

/** The two lighter stresses in the hero headline, so the "struk" sticker stays the one focal point. */
function HeroUnderline({ children }: { children: string }) {
  return (
    <span className="whitespace-nowrap underline decoration-cta decoration-[5px] underline-offset-[6px] [text-decoration-skip-ink:none] sm:decoration-[6px] sm:underline-offset-[8px]">
      {children}
    </span>
  );
}

function HowItWorks() {
  return (
    <section id="cara-kerja" className="scroll-mt-16 border-t-2 border-ink bg-muted">
      <div className={cn(container, "py-10 md:py-12")}>
        <Reveal>
          <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Cara kerjanya</h2>
        </Reveal>
        <ol className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((step, index) => (
            <Reveal as="li" key={step.step} delay={STAGGER * (index + 1)}>
              <Card as="div" className="h-full space-y-2 p-4">
                <span className="inline-block rounded-md border-2 border-ink bg-pending px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums">
                  {step.step}
                </span>
                <h3 className="text-sm font-extrabold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink/75">{step.body}</p>
              </Card>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="fitur" className="scroll-mt-16 border-t-2 border-ink bg-muted">
      <div className={cn(container, "py-10 md:py-12")}>
        <Reveal>
          <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Dirancang untuk patungan sehari-hari</h2>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={STAGGER * (index + 1)}>
              <Card as="article" className="h-full space-y-2 p-4">
                <span
                  className={cn("inline-block rounded-md border-2 border-ink px-2 py-0.5 text-[11px] font-extrabold", feature.tone)}
                >
                  {feature.badge}
                </span>
                <h3 className="text-sm font-extrabold">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-ink/75">{feature.body}</p>
              </Card>
            </Reveal>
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
        <Reveal>
          <h2 className="mb-5 text-xl font-extrabold tracking-[-0.02em]">Pertanyaan umum</h2>
        </Reveal>
        <div className="space-y-2.5">
          {FAQ.map((item, index) => (
            <Reveal key={item.question} delay={60 * (index + 1)}>
              <details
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
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function TryIt() {
  return (
    <Section
      id="coba"
      tone="canvas"
      title="Coba bagi struk ini, tanpa daftar"
      intro="Ini langkah yang sama dengan di aplikasi. Ketuk menu, lalu centang siapa yang memesannya. Ongkir dan voucher langsung terbagi sesuai porsi."
    >
      <SplitDemo startHref={SCAN_PATH} />
    </Section>
  );
}

function FriendSide() {
  return (
    <Section
      id="sisi-teman"
      tone="muted"
      title="Yang dilihat teman saat membuka link"
      intro="Tanpa daftar akun dan tanpa instal aplikasi. Cukup buka link dari grup WhatsApp di browser HP."
    >
      <FriendPreview />
    </Section>
  );
}

function Reminders() {
  return (
    <Section id="pengingat" tone="canvas" title="Mengingatkan tanpa canggung">
      <ReminderPreview amount={demoFriendView("rika").participant.finalTotal} />
    </Section>
  );
}

function UseCases() {
  return (
    <Section id="untuk-siapa" tone="canvas" title="Cocok untuk patungan apa saja" revealsItself>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {USE_CASES.map((useCase, index) => {
          const Icon = USE_CASE_ICONS[useCase.icon];
          return (
            <Reveal as="li" key={useCase.title} delay={STAGGER * index}>
              <Card as="div" className="h-full space-y-2 p-4">
                <span className="flex size-10 items-center justify-center rounded-lg border-2 border-ink bg-info">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="text-sm font-extrabold">{useCase.title}</h3>
                <p className="text-sm leading-relaxed text-ink/75">{useCase.body}</p>
              </Card>
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}

function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section aria-labelledby="ajakan-judul" className="border-t-2 border-ink bg-ink text-canvas">
      <div className={cn(container, "flex flex-col gap-5 py-10 md:flex-row md:items-center md:justify-between md:py-12")}>
        <Reveal className="max-w-xl space-y-1.5">
          <h2 id="ajakan-judul" className="text-2xl font-extrabold tracking-[-0.02em]">
            Tagihan berikutnya, cukup foto strukmu.
          </h2>
          <p className="text-sm leading-relaxed text-canvas/80">
            Gratis, tanpa potongan admin. Teman yang kamu tagih tidak perlu daftar.
          </p>
        </Reveal>
        <Reveal delay={STAGGER} className="flex flex-col gap-3 sm:flex-row">
          <Link href={SCAN_PATH} className={buttonClasses({ variant: "primary" })}>
            {signedIn ? "Scan struk baru" : "Mulai gratis"} <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          {signedIn ? (
            <Link href={DASHBOARD_PATH} className={buttonClasses()}>
              Buka dashboard
            </Link>
          ) : (
            <Link href="/login" className={buttonClasses()}>
              Sudah punya akun? Masuk
            </Link>
          )}
        </Reveal>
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
        <div className="space-y-1">
          <Brand className="text-base text-ink" />
          <p>Bagi tagihan makan bareng tanpa hitung manual.</p>
          {/* The link keeps a 44px touch target; pull the line up so it sits close to the tagline. */}
          <p className="-mt-2.5">
            Dibuat oleh{" "}
            <a href={AUTHOR_URL} className="inline-flex min-h-11 items-center font-extrabold text-ink underline decoration-2 underline-offset-2 hover:decoration-cta">
              Faqih Nur Fahmi
            </a>
          </p>
        </div>
        <nav aria-label="Informasi" className="flex flex-wrap items-center justify-center gap-x-5 text-ink">
          <LegalLinks className="text-xs" />
          <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-11 items-center text-xs font-extrabold hover:underline">
            {CONTACT_EMAIL}
          </a>
        </nav>
      </div>
    </footer>
  );
}

/** `signedIn` swaps the login and sign-up buttons for the way into the dashboard. */
export function LandingPage({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <LandingNav signedIn={signedIn} />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <TryIt />
        <FriendSide />
        <Reminders />
        <Features />
        <UseCases />
        <Faq />
        <ClosingCta signedIn={signedIn} />
      </main>
      <LandingFooter />
    </div>
  );
}
