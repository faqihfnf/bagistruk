/**
 * Soft format check for the host's transfer destination. It only catches typos (a digit missing
 * or extra); it cannot tell whether the account exists or whose it is. Banks not listed here, or
 * whose lengths vary, get no warning rather than a wrong one.
 */

interface BankRule {
  name: string;
  aliases: string[];
  lengths: number[];
}

// Lengths as published for personal accounts; a bank with several products lists each length.
const BANK_RULES: BankRule[] = [
  { name: "BCA", aliases: ["bca", "bank bca", "bank central asia"], lengths: [10] },
  { name: "BNI", aliases: ["bni", "bank bni", "bank negara indonesia"], lengths: [10] },
  { name: "BRI", aliases: ["bri", "bank bri", "bank rakyat indonesia"], lengths: [15] },
  { name: "Mandiri", aliases: ["mandiri", "bank mandiri"], lengths: [13] },
  { name: "BSI", aliases: ["bsi", "bank bsi", "bank syariah indonesia"], lengths: [10, 16] },
  { name: "CIMB Niaga", aliases: ["cimb", "cimb niaga", "bank cimb niaga"], lengths: [12, 13] },
];

/** E-wallets are addressed by the phone number the account was opened with. */
const EWALLETS = ["gopay", "ovo", "dana", "shopeepay", "linkaja"];

const normalizeLabel = (label: string) => label.trim().toLocaleLowerCase("id-ID").replace(/\s+/g, " ");

export type AccountWarning = string | null;

/** A typo warning for the account number under the chosen bank or e-wallet, or null. */
export function accountNumberWarning(methodLabel: string, accountNumber: string): AccountWarning {
  const raw = accountNumber.trim();
  if (raw === "") return null;
  if (/[^\d\s.+-]/.test(raw)) return "Nomor hanya boleh berisi angka.";

  const label = normalizeLabel(methodLabel);
  const digits = raw.replace(/\D/g, "");

  if (EWALLETS.includes(label.replace(/\s/g, ""))) {
    const local = digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
    if (/^08\d{8,11}$/.test(local)) return null;
    return `Nomor ${methodLabel.trim()} biasanya nomor HP yang diawali 08, 10 sampai 13 digit.`;
  }

  const rule = BANK_RULES.find((bank) => bank.aliases.includes(label));
  if (!rule || rule.lengths.includes(digits.length)) return null;
  const expected = rule.lengths.join(" atau ");
  return `Nomor rekening ${rule.name} biasanya ${expected} digit, yang terisi ${digits.length} digit.`;
}
