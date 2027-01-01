import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody, PageFrame } from "@/components/layout/page-frame";
import { CONTACT_EMAIL, LEGAL_UPDATED_AT, type LegalBlock, type LegalDocument } from "./content";
import { LegalLinks } from "./legal-links";

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") return <p>{block}</p>;
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-ink-soft">
      {block.list.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Shared layout of /privasi and /ketentuan: a plain reading column, no cards. */
export function LegalPage({ document }: { document: LegalDocument }) {
  return (
    <PageFrame>
      <AppHeader />
      <PageBody width="reading" className="md:pt-10">
        <article className="space-y-8">
          <header className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-[-0.02em]">{document.title}</h1>
            <p className="text-sm font-bold text-ink-soft">Terakhir diperbarui {LEGAL_UPDATED_AT}</p>
          </header>

          <section aria-labelledby="ringkasan" className="rounded-xl border-2 border-ink bg-pending-soft p-4">
            <h2 id="ringkasan" className="text-sm font-extrabold">
              Ringkasnya
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              {document.summary.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>

          {document.sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-judul`} className="scroll-mt-6">
              <h2 id={`${section.id}-judul`} className="text-lg font-extrabold tracking-[-0.01em]">
                {section.title}
              </h2>
              <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink/85">
                {section.blocks.map((block, index) => (
                  <Block key={index} block={block} />
                ))}
              </div>
            </section>
          ))}

          <section aria-labelledby="kontak" className="border-t-2 border-ink pt-6">
            <h2 id="kontak" className="text-lg font-extrabold tracking-[-0.01em]">
              Kontak
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/85">
              Pertanyaan atau permintaan soal data dan ketentuan ini bisa dikirim ke{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-extrabold text-ink underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>

        <nav aria-label="Halaman lain" className="mt-10 flex flex-wrap items-center gap-x-5 border-t-2 border-ink pt-4">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-extrabold hover:underline">
            Beranda
          </Link>
          <LegalLinks className="text-sm" />
        </nav>
      </PageBody>
    </PageFrame>
  );
}
