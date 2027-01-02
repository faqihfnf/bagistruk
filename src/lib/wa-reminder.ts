import type { PaymentStatus } from "./bill-view";
import { formatRupiah } from "./money";

export const REMINDER_TONES = [
  { value: "formal", label: "Formal" },
  { value: "santai", label: "Santai" },
  { value: "bercanda", label: "Bercanda" },
] as const;

export type ReminderTone = (typeof REMINDER_TONES)[number]["value"];

interface ReminderInput {
  tone: ReminderTone;
  name: string;
  title: string;
  amount: number;
  link: string;
}

export function buildReminderMessage({ tone, name, title, amount, link }: ReminderInput): string {
  const amountText = formatRupiah(amount);
  switch (tone) {
    case "formal":
      return `Halo ${name}, izin mengingatkan patungan ${title} sebesar ${amountText}. Rincian dan tujuan transfer ada di ${link}. Terima kasih.`;
    case "bercanda":
      return `Halo ${name}, dompet yang nalangin ${title} mulai kurus nih. Bagianmu ${amountText} ya, cek rinciannya di ${link} biar transfernya makin ikhlas.`;
    case "santai":
      return `Hai ${name}, buat patungan ${title} bagianmu ${amountText} ya. Rincian dan nomor rekeningnya ada di sini: ${link}`;
  }
}

const SUMMARY_STATUS: Record<PaymentStatus, string> = {
  PAID: "lunas",
  PENDING: "menunggu konfirmasi",
  UNPAID: "belum bayar",
};

interface SummaryInput {
  title: string;
  total: number;
  participants: Array<{ name: string; finalTotal: number; status: PaymentStatus; isHost: boolean }>;
  link: string;
}

/** Plain-text recap for a WhatsApp group; *asterisks* render as bold there. */
export function buildGroupSummary({ title, total, participants, link }: SummaryInput): string {
  const friends = participants.filter((p) => !p.isHost);
  const paidCount = friends.filter((p) => p.status === "PAID").length;
  const lines = participants.map(
    (p, index) =>
      `${index + 1}. ${p.name}: ${formatRupiah(p.finalTotal)} (${p.isHost ? "yang bayar" : SUMMARY_STATUS[p.status]})`
  );
  return [
    `*Patungan ${title}*`,
    `Total ${formatRupiah(total)}, ${paidCount} dari ${friends.length} orang sudah lunas.`,
    "",
    ...lines,
    "",
    `Rincian dan tujuan transfer: ${link}`,
  ].join("\n");
}

/** No phone number: the schema stores none, so WhatsApp asks the Host to pick the chat. */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
