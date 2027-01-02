import { chromium } from "playwright";
import { BASE, OUT } from "../lib/helpers.mjs";
const browser = await chromium.launch();
let failed = 0;
for (const width of [375, 1280]) {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const footer = page.locator("footer");
  await footer.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const link = footer.getByRole("link", { name: "Faqih Nur Fahmi" });
  const href = await link.getAttribute("href");
  const box = await link.boundingBox();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const ok = href === "https://faqih.id" && box.height >= 44 && over === 0;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${width}: href=${href} h=${box.height} overflow=${over}`);
  await footer.screenshot({ path: `${OUT}footer-${width}.png` });
}
await browser.close();
process.exit(failed ? 1 : 0);
