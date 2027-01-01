/**
 * Builds the raw RFC 5322 message that the SMTP client sends after DATA: a multipart/alternative
 * email with a plain-text and an HTML part, both UTF-8 and base64 encoded.
 */

export interface Mailbox {
  name?: string;
  address: string;
}

const ADDRESS = /^[^\s<>@"]+@[^\s<>@"]+\.[^\s<>@"]+$/;
const LINE_BREAK = /[\r\n]/;

/** Parses `Name <user@domain>` or a bare `user@domain`; null when it is not one address. */
export function parseMailbox(value: string): Mailbox | null {
  const trimmed = value.trim();
  if (LINE_BREAK.test(trimmed)) return null;

  const named = /^(.*?)\s*<([^<>]+)>$/.exec(trimmed);
  if (named) {
    const address = named[2].trim();
    if (!ADDRESS.test(address)) return null;
    const name = named[1].trim().replace(/^"(.*)"$/, "$1").trim();
    return name === "" ? { address } : { name, address };
  }
  return ADDRESS.test(trimmed) ? { address: trimmed } : null;
}

function toBase64(value: string): string {
  return Buffer.from(value, "utf8").toString("base64");
}

/** RFC 2047 encoded-word for header text that is not plain ASCII. */
export function encodeHeaderText(value: string): string {
  if (LINE_BREAK.test(value)) throw new Error("Header email tidak boleh berisi baris baru.");
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${toBase64(value)}?=`;
}

export function formatMailbox(mailbox: Mailbox): string {
  if (!mailbox.name) return `<${mailbox.address}>`;
  const name = /^[\x20-\x7e]*$/.test(mailbox.name)
    ? `"${mailbox.name.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`
    : encodeHeaderText(mailbox.name);
  return `${name} <${mailbox.address}>`;
}

/** Base64 body wrapped at 76 characters, as RFC 2045 requires. */
function base64Body(value: string): string {
  return toBase64(value).replace(/.{1,76}/g, "$&\r\n");
}

export interface MailContent {
  from: Mailbox;
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function buildMessage(
  content: MailContent,
  { date = new Date(), id = crypto.randomUUID() }: { date?: Date; id?: string } = {}
): string {
  if (!ADDRESS.test(content.to)) throw new Error("Alamat email tujuan tidak valid.");
  const domain = content.from.address.split("@")[1];
  const boundary = `bagistruk-${id}`;

  const headers = [
    `From: ${formatMailbox(content.from)}`,
    `To: <${content.to}>`,
    `Subject: ${encodeHeaderText(content.subject)}`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: <${id}@${domain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type: string, body: string) =>
    [
      `--${boundary}`,
      `Content-Type: ${type}; charset=UTF-8`,
      "Content-Transfer-Encoding: base64",
      "",
      base64Body(body),
    ].join("\r\n");

  return [...headers, "", part("text/plain", content.text), part("text/html", content.html), `--${boundary}--`, ""].join(
    "\r\n"
  );
}
