"use client";

import Link from "next/link";
import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { AppHeader } from "@/components/layout/app-header";
import { PageBody } from "@/components/layout/page-frame";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button, buttonClasses } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useManagedBill } from "@/hooks/use-managed-bill";
import type { PaymentStatus } from "@/lib/bill-view";
import { ApiClientError, errorMessage } from "@/lib/client/api";
import { updateParticipantStatus } from "@/lib/client/endpoints";
import { managePath, readHostToken, rememberHostToken, tokenFromManageLink } from "@/lib/client/host-tokens";
import {
  REMINDER_TONES,
  buildGroupSummary,
  buildReminderMessage,
  whatsappShareUrl,
  type ReminderTone,
} from "@/lib/wa-reminder";
import { AccessForm, type AccessProblem } from "./access-form";
import { ManageParticipant } from "./manage-participant";
import { ProgressCard } from "./progress-card";
import { ShareCard } from "./share-card";

const TONE_OPTIONS = [...REMINDER_TONES];

interface FrameProps {
  slug: string;
  homeHref?: string;
  /** Loading and error states are a single notice; the loaded page uses the full two-column width. */
  width?: "wide" | "narrow";
  children: ReactNode;
}

function Frame({ slug, homeHref, width = "narrow", children }: FrameProps) {
  return (
    <>
      <AppHeader
        homeHref={homeHref}
        aside={
          <Link href={`/b/${slug}`} className={buttonClasses({ size: "sm" })}>
            Halaman teman
          </Link>
        }
      />
      <PageBody width={width} className="space-y-4">
        {children}
      </PageBody>
    </>
  );
}

function Loading() {
  return (
    <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-ink bg-surface p-4 text-sm font-bold">
      <Spinner /> Memuat data tagihan...
    </p>
  );
}

export function ManageBillFallback({ slug }: { slug: string }) {
  return (
    <Frame slug={slug}>
      <Loading />
    </Frame>
  );
}

export function ManageBill({ slug }: { slug: string }) {
  use(browser("Token kelola Host hanya tersimpan di browser Host."));

  const [token, setToken] = useState(() => tokenFromManageLink(window.location.hash) ?? readHostToken(slug));
  const { state, retry, patchParticipant } = useManagedBill(slug, token);
  // Null until the host picks one here; until then the owner's saved default applies.
  const [toneChoice, setTone] = useState<ReminderTone | null>(null);
  const [proofFor, setProofFor] = useState<string | null>(null);
  const toast = useToast();

  // Saved only once the server accepted the token itself (not the owner's session), so a mistyped
  // link never replaces a working token. Then the token leaves the address bar, so a screenshot or
  // a copied URL does not leak it. This runs after the first fetch, well after the router has set
  // up its own history entry.
  const verified = state.phase === "ready" && state.data.grantedBy === "token";
  useEffect(() => {
    if (!verified || !token) return;
    rememberHostToken(slug, token);
    if (tokenFromManageLink(window.location.hash)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }, [verified, token, slug]);

  const acceptToken = (next: string) => {
    setToken(next);
    retry();
  };

  if (state.phase === "loading") {
    return (
      <Frame slug={slug}>
        <Loading />
      </Frame>
    );
  }

  if (state.phase === "error") {
    const status = state.error instanceof ApiClientError ? state.error.status : 0;
    const problem: AccessProblem | null =
      status === 403 ? "other-account" : status === 401 ? (token ? "rejected" : "missing") : null;
    return (
      <Frame slug={slug}>
        {problem ? (
          <AccessForm slug={slug} reason={problem} onToken={acceptToken} />
        ) : status === 404 ? (
          <Notice tone="warning" title="Tagihan tidak ditemukan">
            Link ini salah ketik atau tagihannya sudah dihapus.
          </Notice>
        ) : (
          <Notice
            tone="error"
            title="Data tagihan gagal dimuat"
            action={
              <Button variant="dark" onClick={retry}>
                Coba lagi
              </Button>
            }
          >
            {errorMessage(state.error)}
          </Notice>
        )}
      </Frame>
    );
  }

  const { bill, media, proofUrls, grantedBy, defaultTone } = state.data;
  const tone = toneChoice ?? defaultTone;
  const origin = window.location.origin;
  const publicUrl = `${origin}/b/${slug}`;
  const groupSummary = buildGroupSummary({
    title: bill.title,
    total: bill.progress.collected + bill.progress.outstanding,
    participants: bill.participants,
    link: publicUrl,
  });
  const proofParticipant = bill.participants.find((p) => p.id === proofFor) ?? null;
  const proofUrl = proofFor ? proofUrls[proofFor] : undefined;

  const setStatus = async (participantId: string, status: PaymentStatus): Promise<string | null> => {
    try {
      const result = await updateParticipantStatus(slug, token, participantId, status);
      patchParticipant(participantId, { status: result.status, paidAt: result.paidAt });
      toast(status === "PAID" ? "Ditandai lunas" : "Dikembalikan ke belum bayar");
      return null;
    } catch (error) {
      return errorMessage(error, "Status gagal diubah. Coba lagi.");
    }
  };

  return (
    <Frame slug={slug} homeHref={grantedBy === "account" ? "/dashboard" : undefined} width="wide">
      {/* Desktop: progress, notices and sharing on the left; the payment list gets the wider column.
          The left column is not sticky: with the private-link card it can be taller than a laptop screen. */}
      <div className="space-y-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <ProgressCard bill={bill} />

          {state.refreshError !== null && (
            <Notice
              tone="warning"
              title="Data terbaru gagal dimuat"
              action={
                <Button size="sm" onClick={retry}>
                  Muat ulang
                </Button>
              }
            >
              {errorMessage(state.refreshError)} Yang tampil sekarang adalah data terakhir yang berhasil dimuat.
            </Notice>
          )}
          {bill.isExpired && (
            <Notice tone="warning" title="Tagihan sudah kedaluwarsa">
              Teman tidak bisa lagi menandai sudah bayar, dan foto struk serta bukti transfer sudah dihapus otomatis.
              Kamu masih bisa mengubah status di sini.
            </Notice>
          )}
          {media.unavailableReason && (
            <Notice tone="info" title="Gambar belum bisa ditampilkan">
              {media.unavailableReason}
            </Notice>
          )}
          {bill.progress.pendingCount > 0 && (
            <Notice tone="warning" title={`${bill.progress.pendingCount} orang menunggu konfirmasi`}>
              Cek mutasi rekeningmu, lalu tandai lunas yang uangnya sudah masuk.
            </Notice>
          )}

          <ShareCard
            publicUrl={publicUrl}
            manageUrl={grantedBy === "token" && token ? `${origin}${managePath(slug, token)}` : undefined}
            groupSummary={groupSummary}
          />
        </div>

        <section aria-labelledby="manage-participants" className="space-y-3">
          <h2 id="manage-participants" className="text-xs font-extrabold uppercase">
            Status pembayaran
          </h2>
          <SegmentedControl legend="Nada pengingat WA" value={tone} options={TONE_OPTIONS} onChange={setTone} />
          {bill.participants.map((participant) => (
            <ManageParticipant
              key={participant.id}
              participant={participant}
              reminderUrl={whatsappShareUrl(
                buildReminderMessage({
                  tone,
                  name: participant.name,
                  title: bill.title,
                  amount: participant.finalTotal,
                  link: publicUrl,
                })
              )}
              onSetStatus={(status) => setStatus(participant.id, status)}
              onShowProof={() => setProofFor(participant.id)}
            />
          ))}
        </section>
      </div>

      <Link href="/dashboard/new" className={buttonClasses({ block: true, variant: "muted", className: "lg:w-auto" })}>
        Buat tagihan baru
      </Link>

      <BottomSheet
        open={proofParticipant !== null}
        onClose={() => setProofFor(null)}
        title={proofParticipant ? `Bukti transfer ${proofParticipant.name}` : "Bukti transfer"}
      >
        {proofUrl ? (
          <img
            src={proofUrl}
            alt={`Bukti transfer dari ${proofParticipant?.name ?? "peserta"}`}
            className="h-auto w-full rounded-lg border-2 border-ink"
          />
        ) : (
          <p className="text-sm text-ink-soft">
            {media.unavailableReason ?? "Bukti transfer belum bisa ditampilkan. Muat ulang halaman ini."}
          </p>
        )}
      </BottomSheet>
    </Frame>
  );
}
