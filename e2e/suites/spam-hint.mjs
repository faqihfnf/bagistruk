import { chromium } from "playwright";
import { BASE, OUT, overflow, ownClientIp, signIn } from "../lib/helpers.mjs";

let failed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + detail}`); if (!ok) failed++; };
const browser = await chromium.launch();
const stamp = Date.now();

for (const width of [375, 1280]) {
  const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
  await ownClientIp(page);
  await page.goto(`${BASE}/login`);
  await page.waitForLoadState("load");
  if (await page.locator("[name=cf-turnstile-response]").count()) {
    await page.waitForFunction(() => document.querySelector("[name=cf-turnstile-response]")?.value, null, { timeout: 20000 });
  }
  await page.getByLabel("Alamat email").fill(`spam-${width}-${stamp}@contoh.test`);
  await page.getByRole("button", { name: "Kirim link masuk" }).click();
  const status = page.getByRole("status").filter({ hasText: "Link masuk sudah dikirim" });
  await status.waitFor({ timeout: 15000 });
  const text = (await status.innerText()).replace(/\s+/g, " ");
  check(`${width}: hint names the sender`, text.includes("Tidak ada di kotak masuk? Cek folder Spam, atau cari email dari login@bagistruk.test."), text);
  check(`${width}: old inline spam sentence gone`, !text.includes("Cek folder spam."), text);
  check(`${width}: no horizontal overflow`, (await overflow(page)) === 0);
  await status.screenshot({ path: `${OUT}spam-hint-${width}.png` });
}

const emails = await (await fetch("http://127.0.0.1:4466/emails")).json();
const mail = emails.filter((e) => JSON.stringify(e.to).includes(`spam-375-${stamp}`)).at(-1);
check("email text part has the new footer", !!mail && mail.text.includes(`BagiStruk · ${new URL(BASE).host}`), mail ? mail.text : "no mail");

const page = await (await browser.newContext()).newPage();
await signIn(page, `spam-login-${stamp}@contoh.test`);
check("magic link from new template signs in", new URL(page.url()).pathname === "/dashboard/new", page.url());

await browser.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
