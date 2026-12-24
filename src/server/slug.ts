const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
// Largest multiple of the alphabet size below 256, for unbiased rejection sampling.
const SAMPLING_LIMIT = 256 - (256 % ALPHABET.length);

export function randomSuffix(length: number): string {
  let result = "";
  while (result.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (byte < SAMPLING_LIMIT) result += ALPHABET[byte % ALPHABET.length];
      if (result.length === length) break;
    }
  }
  return result;
}

export function slugifyTitle(title: string, maxLength = 20): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

/** Readable prefix for WhatsApp previews plus 8 random chars (31^8 ≈ 8.5e11 combinations). */
export function createBillSlug(title: string): string {
  const base = slugifyTitle(title);
  return base ? `${base}-${randomSuffix(8)}` : randomSuffix(10);
}

export const BILL_SLUG_PATTERN = /^[a-z0-9-]{1,32}$/;
