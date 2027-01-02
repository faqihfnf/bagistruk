import { BadgeCheck, Copy, ListChecks, QrCode } from "lucide-react";
import type { ReactNode } from "react";
import { ParticipantBreakdown } from "@/components/bill/participant-breakdown";
import { StatusBadge } from "@/components/bill/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import { DEMO_TITLE, demoFriendView } from "./demo-bill";

const POINTS = [
  {
    icon: ListChecks,
    title: "Rincian per menu",
    body: "Teman melihat menu yang dia pesan, termasuk porsi ongkir dan potongan voucher. Bukan cuma satu angka.",
  },
  {
    icon: Copy,
    title: "Salin rekening dan nominal",
    body: "Sekali ketuk untuk menyalin nomor rekening atau nominal pas, siap ditempel di aplikasi bank.",
  },
  {
    icon: QrCode,
    title: "QRIS dengan nominal terisi",
    body: "Kalau kamu mengunggah QRIS statis, teman cukup scan: nominal bagiannya sudah terisi otomatis.",
  },
  {
    icon: BadgeCheck,
    title: "Tandai sudah bayar",
    body: "Teman menekan Saya Sudah Bayar, boleh dengan foto bukti. Kamu tinggal cek mutasi lalu tandai lunas.",
  },
] as const;

/** Static stand-in for a button inside the illustration; it looks like one but is not interactive. */
function FakeButton({ children, primary = false }: { children: ReactNode; primary?: boolean }) {
  return (
    <span
      className={
        primary
          ? "flex min-h-10 items-center justify-center rounded-xl border-2 border-ink bg-cta text-xs font-extrabold text-on-accent shadow-hard"
          : "flex min-h-9 flex-1 items-center justify-center rounded-lg border-2 border-ink bg-surface text-[11px] font-extrabold"
      }
    >
      {children}
    </span>
  );
}

export function FriendPreview() {
  const { participant, total } = demoFriendView("rina");

  return (
    <div className="grid items-center gap-8 md:grid-cols-2">
      {/* The illustration repeats what the list beside it says, so screen readers get the list only. */}
      <div aria-hidden="true" className="mx-auto w-full max-w-sm">
        <Card as="div" className="space-y-3 p-3">
          <div className="flex items-baseline justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-2">
            <p className="text-sm font-extrabold">{DEMO_TITLE}</p>
            <Money value={total} className="text-sm font-extrabold" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              <Avatar name={participant.name} color={participant.avatarColor} />
              <span className="space-y-1">
                <span className="block text-sm font-extrabold">{participant.name}</span>
                <StatusBadge status={participant.status} />
              </span>
            </span>
            <Money value={participant.finalTotal} className="text-sm font-extrabold" />
          </div>
          <ParticipantBreakdown participant={participant} />
          <div className="space-y-2 rounded-xl border-2 border-ink bg-muted p-2.5">
            <p className="text-[11px] font-extrabold uppercase">Tujuan transfer</p>
            <p className="text-xs font-extrabold">
              BCA <span className="font-mono tabular-nums">1234567890</span>
            </p>
            <div className="flex gap-2">
              <FakeButton>Salin No. Rek</FakeButton>
              <FakeButton>Salin Nominal</FakeButton>
            </div>
            <div className="flex items-center gap-2 border-t-2 border-dashed border-ink/30 pt-2">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface">
                <QrCode className="size-7" />
              </span>
              <span className="text-[11px] font-bold leading-snug">
                QRIS dengan nominal <Money value={participant.finalTotal} /> sudah terisi
              </span>
            </div>
          </div>
          <FakeButton primary>Saya Sudah Bayar</FakeButton>
        </Card>
        <p className="mt-2 text-center text-[11px] font-bold text-ink-soft">Contoh tampilan, bukan rekening sungguhan</p>
      </div>

      <ul className="space-y-4">
        {POINTS.map((point) => {
          const Icon = point.icon;
          return (
            <li key={point.title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-pending">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="space-y-0.5">
                <span className="block text-sm font-extrabold">{point.title}</span>
                <span className="block text-sm leading-relaxed text-ink/75">{point.body}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
