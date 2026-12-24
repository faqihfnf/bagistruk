/** Fixed to WIB so the server-rendered page and the browser print the same text. */
const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const DATE_ONLY = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatDateTime(iso: string): string {
  return `${DATE_TIME.format(new Date(iso))} WIB`;
}

export function formatDate(iso: string): string {
  return DATE_ONLY.format(new Date(iso));
}
