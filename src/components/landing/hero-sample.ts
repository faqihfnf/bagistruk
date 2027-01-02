import { AVATAR_COLORS } from "@/lib/bill-draft";
import type { PaymentStatus } from "@/lib/bill-view";
import { calculateSplit } from "@/lib/split-calculator";

/*
 * The sample bill the landing shows off: the animated hero receipt and the Open Graph image both
 * draw it, so a shared link and the page tell the same story. Timelines are ms after the hero
 * story starts; the last entry is the status a still picture shows.
 */
export interface SamplePerson {
  id: string;
  name: string;
  color: string;
  host?: boolean;
  /** Status changes after the link goes out, as if each friend just paid: [ms, status]. */
  timeline: [number, PaymentStatus][];
}

export const PEOPLE: SamplePerson[] = [
  { id: "faqih", name: "Faqih", color: AVATAR_COLORS[0], host: true, timeline: [[0, "PAID"]] },
  {
    id: "rika",
    name: "Rika",
    color: AVATAR_COLORS[1],
    timeline: [
      [0, "UNPAID"],
      [5200, "PENDING"],
      [6400, "PAID"],
    ],
  },
  {
    id: "maryam",
    name: "Maryam",
    color: AVATAR_COLORS[2],
    timeline: [
      [0, "UNPAID"],
      [6900, "PENDING"],
    ],
  },
];

/** Illustration data. The total and each person's share come from the split calculator below. */
export const SAMPLE = {
  merchant: "Ayam Bakar Mas Mono",
  meta: "Meja 7 · 19.42",
  link: "bagistruk.my.id/b/mas-mono",
  items: [
    { id: "taichan", qty: 1, name: "Sate Taichan Dada", lineTotal: 36_000, struck: 42_000, by: ["faqih"] },
    { id: "cakalang", qty: 1, name: "Nasi Bakar Cakalang", lineTotal: 28_000, struck: null, by: ["rika"] },
    { id: "madu", qty: 1, name: "Ayam Bakar Madu", lineTotal: 32_000, struck: null, by: ["maryam"] },
    { id: "kulit", qty: 3, name: "Sate Kulit", lineTotal: 54_000, struck: null, by: ["faqih", "rika", "maryam"] },
  ],
  fee: { id: "ongkir", label: "Ongkir dan layanan", amount: 20_500 },
  discount: { id: "voucher", label: "Voucher", amount: 25_000 },
};

export const SPLIT = calculateSplit(
  SAMPLE.items.map(({ id, name, lineTotal }) => ({ id, name, lineTotal })),
  [
    { ...SAMPLE.fee, type: "FEE", allocation: "PROPORTIONAL" },
    { ...SAMPLE.discount, type: "DISCOUNT", allocation: "PROPORTIONAL" },
  ],
  PEOPLE.map(({ id, name }) => ({ id, name })),
  SAMPLE.items.flatMap((item) => item.by.map((participantId) => ({ billItemId: item.id, participantId })))
);

export const shareOf = (id: string) => SPLIT.participants.find((p) => p.participantId === id)?.finalTotal ?? 0;
export const personById = (id: string) => PEOPLE.find((person) => person.id === id);

/** The status a person ends the story with, for still pictures. */
export const finalStatus = (person: SamplePerson): PaymentStatus => person.timeline[person.timeline.length - 1][1];
