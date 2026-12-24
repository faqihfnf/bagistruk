const MESSAGES: Record<string, string> = {
  INVALID_TOKEN: "Link masuk tidak berlaku: sudah dipakai atau lewat 10 menit. Minta link baru di bawah.",
  EXPIRED_TOKEN: "Link masuk sudah kedaluwarsa. Minta link baru di bawah.",
  access_denied: "Login Google dibatalkan. Pilih akun Google lagi atau masuk lewat email.",
  state_mismatch: "Sesi login Google kedaluwarsa. Ulangi dari tombol Google.",
  please_restart_the_process: "Sesi login Google kedaluwarsa. Ulangi dari tombol Google.",
  unable_to_link_account: "Email ini sudah terdaftar dengan cara masuk lain. Masuk lewat link email dulu.",
  email_not_found: "Akun Google tidak membagikan alamat email. Masuk lewat link email.",
  failed_to_create_user: "Akun belum bisa dibuat. Coba lagi sebentar lagi.",
  failed_to_create_session: "Sesi login belum bisa dibuat. Coba lagi sebentar lagi.",
};

/** Human message for the `?error=` code Better Auth appends when a login redirect fails. */
export function loginErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  if (MESSAGES[code]) return MESSAGES[code];
  const safeCode = /^[A-Za-z0-9_-]{1,64}$/.test(code) ? code : "tidak dikenal";
  return `Login gagal (kode: ${safeCode}). Coba lagi.`;
}
