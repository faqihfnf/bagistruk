import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import QRCode from "qrcode";

export const BASE = process.env.BASE ?? "http://localhost:3123";
export const OUT = fileURLToPath(new URL("../.tmp/shots/", import.meta.url));
mkdirSync(OUT, { recursive: true });

export const receipt = {
  merchant_name: "Ayam Bakar Mas Mono - Kuningan (GoFood)",
  receipt_date: null,
  source_type: "food_delivery_screenshot",
  items: [
    { name: "Paket Ayam Bakar Komplit", qty: 1, unit_price: 42000, line_total: 42000, confidence: "high" },
    { name: "Nasi Goreng Kampung Spesial", qty: 1, unit_price: 38000, line_total: 38000, confidence: "high" },
    { name: "Mie Goreng Jawa Pedas", qty: 1, unit_price: 36000, line_total: 36000, confidence: "low" },
    { name: "Tahu Tempe Mendoan", qty: 1, unit_price: 25000, line_total: 25000, confidence: "high" },
    { name: "Es Teh Manis Jumbo", qty: 2, unit_price: 8000, line_total: 16000, confidence: "high" },
  ],
  fees: [
    { label: "Biaya Pengiriman", amount: 14000, allocation: "equal" },
    { label: "Biaya Layanan & Bungkus", amount: 11500, allocation: "proportional" },
  ],
  discounts: [{ label: "Voucher Promo GoFood", amount: 20000, allocation: "proportional" }],
  receipt_grand_total: 162500,
};

function crc(input) {
  let c = 0xffff;
  for (let i = 0; i < input.length; i++) {
    c ^= input.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}
const tlv = (fields) => fields.map(([t, v]) => `${t}${String(v.length).padStart(2, "0")}${v}`).join("");
export function sampleQris() {
  const body = tlv([
    ["00", "01"], ["01", "11"],
    ["26", tlv([["00", "ID.CO.EXAMPLE.WWW"], ["01", "936000000000000001"]])],
    ["51", tlv([["00", "ID.CO.QRIS.WWW"], ["02", "ID1020000000001"]])],
    ["52", "5812"], ["53", "360"], ["58", "ID"], ["59", "WARUNG CONTOH"], ["60", "JAKARTA"],
  ]);
  return `${body}6304${crc(body + "6304")}`;
}
export const qrisPng = () => QRCode.toBuffer(sampleQris(), { width: 600, margin: 4 });

export async function makeTallPng(browser, width, height) {
  const page = await browser.newPage();
  const b64 = await page.evaluate(async ({ width, height }) => {
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, width, height);
    g.fillStyle = "#111"; g.font = "32px sans-serif";
    for (let y = 60; y < height; y += 60) g.fillText(`Baris ${y / 60}`, 40, y);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ""; for (const b of buf) s += String.fromCharCode(b);
    return btoa(s);
  }, { width, height });
  await page.close();
  return Buffer.from(b64, "base64");
}

export async function mockApis(page, { onBill } = {}) {
  let n = 0;
  await page.route("**/api/uploads", (route) => {
    const purpose = JSON.parse(route.request().postData()).purpose;
    const prefix = { receipt: "receipts", qris: "qris", proof: "proofs" }[purpose];
    n++;
    route.fulfill({ json: { key: `${prefix}/2026/12/3f2b8c1e-7d4a-4c9b-8e2f-1a2b3c4d5e${String(n).padStart(2, "0")}.webp`, uploadUrl: "https://r2.mock/put", expiresIn: 300, headers: { "Content-Type": "image/webp" } } });
  });
  await page.route("https://r2.mock/**", (route) => route.fulfill({ status: 200, body: "", headers: { "access-control-allow-origin": "*" } }));
  await page.route("**/api/receipts/parse", (route) => route.fulfill({ json: { receipt } }));
  await page.route("**/api/bills", async (route) => {
    const body = JSON.parse(route.request().postData());
    onBill?.(body);
    await route.fulfill({ status: 201, json: { slug: "makan-siang-tim-k7m2p9xq", hostToken: "tok_abc123" } });
  });
}

/** Signs in through the email magic link captured by the SMTP mock. */
/**
 * Gives the page its own client IP for /api/auth requests. Every suite shares one server and one
 * real IP, so without this Better Auth's per-IP limit on magic-link requests answers 429.
 * The app reads cf-connecting-ip first (src/server/auth/auth.ts); other requests are untouched.
 */
export async function ownClientIp(page) {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  const ip = `10.${octet()}.${octet()}.${octet()}`;
  await page.route(`${BASE}/api/auth/**`, (route) => route.continue({ headers: { ...route.request().headers(), "cf-connecting-ip": ip } }));
}

export async function signIn(page, email, next = "/dashboard/new") {
  await ownClientIp(page);
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`);
  await page.waitForLoadState("load");
  // Turnstile test keys solve themselves; wait for the token before submitting.
  if (await page.locator("[name=cf-turnstile-response]").count()) {
    await page.waitForFunction(() => document.querySelector("[name=cf-turnstile-response]")?.value, null, { timeout: 20000 });
  }
  await page.getByLabel("Alamat email").fill(email);
  await page.getByRole("button", { name: "Kirim link masuk" }).click();
  await page.getByText("Link masuk sudah dikirim").waitFor({ timeout: 15000 });
  const emails = await (await fetch("http://127.0.0.1:4466/emails")).json();
  const mail = emails.filter((e) => e.to.includes(email)).at(-1);
  const link = mail.text.split("\n").find((line) => line.startsWith("http"));
  await page.goto(link);
  await page.waitForURL((url) => url.pathname === next.split("?")[0], { timeout: 20000 });
  return link;
}

export async function scanToReview(page, browser) {
  await page.goto(BASE + "/dashboard/new");
  await page.getByLabel("Judul acara (opsional)").fill("Makan Siang Tim");
  const png = await makeTallPng(browser, 1080, 4000);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Pilih foto struk" }).click();
  await (await chooser).setFiles({ name: "gofood.png", mimeType: "image/png", buffer: png });
  await page.getByRole("heading", { name: "Cek ulang isi struk" }).waitFor({ timeout: 20000 });
}

export const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
