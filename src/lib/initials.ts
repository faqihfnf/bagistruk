/** Up to two initials for an avatar chip: "Faqih Nur Fahmi" -> "FN", falling back to the email. */
export function initials(name: string, email = ""): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("");
  const fallback = Array.from(email.trim())[0] ?? "?";
  return (letters || fallback).toLocaleUpperCase("id-ID");
}

/** First word of the account name, or null when the account has none (e.g. email sign-in). */
export function firstName(name: string): string | null {
  return name.trim().split(/\s+/)[0] || null;
}

/** First word of the name for tight spaces, or the email's local part when there is no name. */
export function shortName(name: string, email = ""): string {
  return firstName(name) || email.split("@")[0] || "Akun";
}
