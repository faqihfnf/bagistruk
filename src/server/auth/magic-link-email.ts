/**
 * The sign-in email. Email clients ignore <style> blocks and most modern CSS, so the HTML is a
 * table layout with inline styles; colors follow docs/design-tokens.md. Shadows and rounded
 * corners are extras that some clients drop, and the layout still reads without them.
 */

export const MAGIC_LINK_TTL_MINUTES = 10;

const INK = "#171717";
const INK_SOFT = "#525252";
const CANVAS = "#FFFDF5";
const MUTED = "#F4EFE2";
const CTA = "#FF6B35";
const FONT = "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
const MONO = "'JetBrains Mono', Consolas, 'Courier New', monospace";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export interface MagicLinkEmail {
  subject: string;
  text: string;
  html: string;
}

/** `url` is the magic link; its origin also serves the logo and the footer link. */
export function magicLinkEmail(url: string): MagicLinkEmail {
  const origin = new URL(url).origin;
  const host = new URL(url).host;
  const href = escapeHtml(url);
  const validity = `Link berlaku ${MAGIC_LINK_TTL_MINUTES} menit dan hanya bisa dipakai sekali.`;
  const ignore = "Kalau kamu tidak meminta link ini, abaikan email ini.";

  const text = [
    "Masuk ke BagiStruk",
    "",
    "Klik link ini untuk masuk ke BagiStruk:",
    url,
    "",
    validity,
    ignore,
    "",
    "--",
    `BagiStruk · ${host}`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>Link masuk BagiStruk</title>
</head>
<body style="margin:0;padding:0;background:${CANVAS};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${validity}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CANVAS};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;font-family:${FONT};color:${INK};">
<tr><td style="padding:0 0 20px;">
<a href="${escapeHtml(origin)}" style="text-decoration:none;color:${INK};">
<img src="${escapeHtml(origin)}/apple-icon" width="36" height="36" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:8px;">
<span style="display:inline-block;vertical-align:middle;margin-left:8px;font-size:22px;font-weight:800;letter-spacing:-0.4px;">BagiStruk<span style="color:${CTA};">.</span></span>
</a>
</td></tr>
<tr><td style="background:#FFFFFF;border:2px solid ${INK};border-radius:16px;box-shadow:4px 4px 0 ${INK};padding:28px 24px;">
<h1 style="margin:0 0 8px;font-size:24px;line-height:1.25;font-weight:800;letter-spacing:-0.4px;">Masuk ke BagiStruk</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:${INK_SOFT};">Klik tombol di bawah untuk masuk. ${validity}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="background:${CTA};border:2px solid ${INK};border-radius:12px;box-shadow:3px 3px 0 ${INK};">
<a href="${href}" style="display:inline-block;padding:14px 22px;font-size:16px;font-weight:800;color:${INK};text-decoration:none;">Masuk ke BagiStruk &rarr;</a>
</td>
</tr></table>
<p style="margin:28px 0 8px;font-size:13px;line-height:1.5;color:${INK_SOFT};">Kalau tombol tidak bisa ditekan, salin link ini ke browser:</p>
<p style="margin:0;padding:10px 12px;background:${MUTED};border-radius:8px;font-family:${MONO};font-size:12px;line-height:1.5;word-break:break-all;"><a href="${href}" style="color:${INK};text-decoration:underline;">${href}</a></p>
<p style="margin:24px 0 0;padding-top:16px;border-top:2px dashed #D4D4D4;font-size:13px;line-height:1.5;color:${INK_SOFT};">${ignore}</p>
</td></tr>
<tr><td align="center" style="padding:20px 0 0;font-size:12px;line-height:1.6;color:${INK_SOFT};">
BagiStruk &middot; Patungan dari foto struk<br>
<a href="${escapeHtml(origin)}" style="color:${INK_SOFT};">${escapeHtml(host)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject: "Link masuk BagiStruk", text, html };
}
