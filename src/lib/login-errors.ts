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

/** Better Auth's own error codes whose English messages would otherwise reach the screen. */
const AUTH_ERROR_CODES: Record<string, string> = {
  INVALID_EMAIL: "Alamat email tidak valid. Periksa lagi penulisannya.",
  FAILED_TO_GET_SESSION: "Sesi login belum bisa dibaca. Muat ulang halaman lalu coba lagi.",
  FAILED_TO_SIGN_OUT: "Gagal keluar. Coba lagi.",
};

/**
 * Message for an error from the Better Auth client. Rate limiting and Better Auth's known codes
 * get Indonesian text; other messages come from this app's own handlers, already in Indonesian.
 */
export function authErrorMessage(
  error: { message?: string; status?: number; code?: string } | null | undefined
): string {
  if (error?.status === 429) return "Terlalu banyak percobaan. Tunggu sekitar satu menit lalu coba lagi.";
  if (error?.code && AUTH_ERROR_CODES[error.code]) return AUTH_ERROR_CODES[error.code];
  if (error?.message) return error.message;
  return `Login gagal${error?.status ? ` (status ${error.status})` : ""}. Coba lagi.`;
}
