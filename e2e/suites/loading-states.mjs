import { chromium } from "playwright";
import { BASE, OUT, makeTallPng, mockApis, overflow, signIn, receipt } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const errors = [];
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

  // Pointer cursor on segmented tabs (landing reminder tones) and buttons.
  await page.goto(BASE + "/");
  const cursors = await page.evaluate(() => {
    const seg = [...document.querySelectorAll("label")].find((l) => l.textContent.trim() === "Bercanda");
    const btn = document.querySelector("button:not(:disabled)");
    return { seg: seg && getComputedStyle(seg).cursor, btn: btn && getComputedStyle(btn).cursor };
  });
  check("segmented tab shows pointer", cursors.seg === "pointer", JSON.stringify(cursors));
  check("buttons show pointer", cursors.btn === "pointer");

  await signIn(page, "loading-a@example.com");
  await mockApis(page);
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await page.route("**/api/receipts/parse", async (route) => { await gate; await route.fulfill({ json: { receipt } }); });
  await page.goto(BASE + "/dashboard/new");
  const png = await makeTallPng(browser, 1080, 4000);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Pilih foto struk" }).click();
  await (await chooser).setFiles({ name: "gofood.png", mimeType: "image/png", buffer: png });
  await page.getByText("Menyimpan foto dan membaca isi struk").waitFor();
  await page.getByRole("img", { name: "Struk yang sedang dibaca" }).waitFor({ timeout: 10000 });
  const anim = await page.evaluate(() => {
    const bar = document.querySelector(".animate-receipt-scan");
    return bar ? getComputedStyle(bar).animationName : null;
  });
  check("scan line animates during AI reading", anim === "receipt-scan", String(anim));
  check("no spinner while scanning", (await page.locator(".animate-spin").count()) === 0);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}scan-anim-375.png` });
  release();
  await page.getByRole("heading", { name: "Cek ulang isi struk" }).waitFor({ timeout: 20000 });

  // Manage page skeleton while its API is held back.
  let releaseManage;
  const manageGate = new Promise((resolve) => (releaseManage = resolve));
  await page.route("**/api/bills/*/manage", async (route) => { await manageGate; await route.fulfill({ status: 404, json: { error: "Tagihan tidak ditemukan." } }); });
  await page.goto(BASE + "/b/makan-siang-tim-k7m2p9xq/manage#t=tok_abc123");
  await page.getByRole("status").filter({ hasText: "Memuat data tagihan" }).waitFor({ timeout: 10000 });
  check("manage shows skeleton, no spinner", (await page.locator(".animate-spin").count()) === 0 && (await page.locator("[aria-busy=true] .animate-pulse").count()) > 5);
  check("skeleton fits 375", (await overflow(page)) <= 0);
  await page.screenshot({ path: `${OUT}manage-skeleton-375.png` });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.screenshot({ path: `${OUT}manage-skeleton-1280.png` });
  releaseManage();
  await page.getByRole("status").filter({ hasText: "Memuat data tagihan" }).waitFor({ state: "detached", timeout: 10000 });
  check("skeleton leaves once the request ends", true);
  await context.close();
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
