import { chromium } from "playwright";
import { BASE, OUT, overflow, scanToReview, signIn } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=radio]")]
  .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !el.closest(".sr-only"); })
  .filter((el) => { const r = el.getBoundingClientRect(); const target = el.closest("label") ?? el; const t = target.getBoundingClientRect(); return Math.max(r.height, t.height) < 44 && el.type !== "checkbox" && el.type !== "radio"; })
  .map((el) => `${el.tagName.toLowerCase()}:${(el.textContent || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 30)}:${Math.round(el.getBoundingClientRect().height)}`));
const box = (loc) => loc.boundingBox();
const r2 = (context) => context.route(/r2\.cloudflarestorage\.com/, (route) => route.fulfill({ status: 200, body: "", headers: { "access-control-allow-origin": "*" } }));
const consoleErrors = [];
const watch = (page) => { page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); }); page.on("pageerror", (e) => consoleErrors.push("pageerror " + e.message)); };

async function sweep(page, label, widths = [375, 430, 768, 1024, 1280]) {
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(250);
    const o = await overflow(page);
    check(`${label} no overflow at ${w}`, o === 0, String(o));
  }
}

const browser = await chromium.launch();
const stamp = Date.now();
let slug;
try {
  // ---------- Desktop host ----------
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await r2(context);
    const page = await context.newPage();
    watch(page);
    await signIn(page, `resp-desk-${stamp}@contoh.test`);
    check("scan page shows the dashboard top nav", await page.getByRole("navigation", { name: "Menu dashboard" }).first().isVisible());
    check("step header marks step 1", (await page.locator('[aria-current="step"]').innerText()).includes("Foto struk"));
    const upload = await box(page.getByRole("button", { name: "Pilih foto struk" }));
    const title = await box(page.getByLabel("Judul acara (opsional)"));
    check("step 1: upload panel sits right of the title field", upload.x > title.x + title.width, `${Math.round(upload.x)} vs ${Math.round(title.x + title.width)}`);
    await page.screenshot({ path: OUT + "resp-step1-1280.png", fullPage: true });

    await scanToReview(page, browser);
    check("step 2: receipt photo panel visible beside items", await page.getByRole("button", { name: "Perbesar" }).isVisible());
    check("step 2: 'Lihat struk asli' button hidden on desktop", !(await page.getByRole("button", { name: "Lihat struk asli" }).isVisible()));
    const aside = await box(page.getByRole("complementary", { name: "Total dan langkah berikutnya" }));
    const items = await box(page.getByLabel("Nama restoran atau merchant"));
    check("step 2: totals column right of the items", aside.x > items.x + 200);
    await page.screenshot({ path: OUT + "resp-step2-1280.png", fullPage: false });
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(300);
    const asideAfter = await box(page.getByRole("complementary", { name: "Total dan langkah berikutnya" }));
    check("step 2: totals column sticks while scrolling", Math.abs(asideAfter.y - 96) < 4, `y=${Math.round(asideAfter.y)}`);
    const asideFits = await page.getByRole("complementary", { name: "Total dan langkah berikutnya" }).evaluate((el) => el.scrollHeight <= el.clientHeight + 1);
    check("step 2: right column fits a 900px-tall window without inner scrolling", asideFits);
    await page.screenshot({ path: OUT + "resp-step2-1280-scrolled.png" });
    await page.getByRole("button", { name: "Perbesar" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    const d = await box(dialog);
    check("receipt viewer is a centered dialog on desktop", Math.abs(d.x + d.width / 2 - 640) < 2 && d.y > 20 && d.y + d.height < 880, JSON.stringify(d));
    await page.screenshot({ path: OUT + "resp-dialog-1280.png" });
    await dialog.getByRole("button", { name: "Tutup" }).click();

    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    for (const name of ["Rina", "Budi", "Sari"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    await page.getByRole("button", { name: /Bagi rata semua menu/ }).click();
    await page.getByRole("combobox", { name: "Bank atau e-wallet" }).fill("BCA");
    await page.getByLabel("Nomor rekening atau nomor HP e-wallet").fill("5410982311");
    await page.getByLabel("Atas nama").fill("Budi Santoso");
    const totals = page.getByRole("heading", { name: "Bagian tiap orang" });
    check("step 3: per-person totals shown", await totals.isVisible());
    const tb = await box(totals); const ib = await box(page.getByRole("heading", { name: "Siapa pesan apa?" }));
    check("step 3: totals and payment in the right column", tb.x > ib.x + 300);
    await page.screenshot({ path: OUT + "resp-step3-1280.png", fullPage: true });
    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Ya, terbitkan link" }).click();
    await page.waitForURL(/\/b\/[a-z0-9-]+\/manage/, { timeout: 20000 });
    slug = new URL(page.url()).pathname.split("/")[2];
    await page.getByRole("heading", { name: "Status pembayaran" }).waitFor();
    const status = await box(page.getByRole("heading", { name: "Status pembayaran" }));
    check("manage: payment list in the right column", status.x > 400, `x=${Math.round(status.x)}`);
    await page.screenshot({ path: OUT + "resp-manage-1280.png", fullPage: true });
    await sweep(page, "manage");

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${BASE}/b/${slug}`);
    await page.getByRole("heading", { name: "Ketuk namamu untuk bayar" }).waitFor();
    const list = await box(page.getByRole("heading", { name: "Ketuk namamu untuk bayar" }));
    const head = await box(page.getByRole("heading", { level: 1 }));
    check("public: name list right of the bill summary", list.x > head.x + 250);
    await page.getByRole("button", { name: /Rina/ }).click();
    await page.getByText("Tujuan transfer").first().waitFor();
    await page.screenshot({ path: OUT + "resp-public-1280.png", fullPage: true });
    await sweep(page, "public");
    await context.close();
  }

  // ---------- Phone host ----------
  {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    await r2(context);
    const page = await context.newPage();
    watch(page);
    await signIn(page, `resp-hp-${stamp}@contoh.test`);
    check("phone: no bottom tab bar during the scan flow", (await page.getByRole("navigation", { name: "Menu dashboard" }).count()) === 0);
    check("phone: step 1 overflow 0", (await overflow(page)) === 0);
    const st1 = await smallTargets(page);
    check("phone: step 1 targets ≥44px", st1.length === 0, st1.join(", "));
    const order = await page.evaluate(() => {
      const y = (sel) => document.evaluate(sel, document, null, 9, null).singleNodeValue?.getBoundingClientRect().top ?? -1;
      return { title: y("//label[contains(., 'Judul acara')]"), upload: y("//button[normalize-space()='Pilih foto struk']"), trust: y("//p[contains(., 'Teman tidak perlu login')]") };
    });
    check("phone: order title → upload → trust note", order.title < order.upload && order.upload < order.trust, JSON.stringify(order));
    await page.screenshot({ path: OUT + "resp-step1-375.png", fullPage: true });
    await scanToReview(page, browser);
    check("phone: 'Lihat struk asli' button visible", await page.getByRole("button", { name: "Lihat struk asli" }).isVisible());
    check("phone: photo panel hidden", !(await page.getByRole("button", { name: "Perbesar" }).isVisible()));
    check("phone: step 2 overflow 0", (await overflow(page)) === 0);
    await page.getByRole("button", { name: "Lihat struk asli" }).click();
    const d = await box(page.getByRole("dialog"));
    check("phone: receipt viewer slides from the bottom", Math.abs(d.y + d.height - 812) < 2, JSON.stringify(d));
    await page.getByRole("dialog").getByRole("button", { name: "Tutup" }).click();
    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    for (const name of ["Rina", "Budi"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    await page.getByRole("button", { name: /Bagi rata semua menu/ }).click();
    check("phone: step 3 overflow 0", (await overflow(page)) === 0);
    const st3 = await smallTargets(page);
    check("phone: step 3 targets ≥44px", st3.length === 0, st3.join(", "));
    await page.screenshot({ path: OUT + "resp-step3-375.png", fullPage: true });
    await page.goto(`${BASE}/b/${slug}`);
    await page.getByRole("heading", { name: "Ketuk namamu untuk bayar" }).waitFor();
    const h1 = await box(page.getByRole("heading", { level: 1 }));
    const lst = await box(page.getByRole("heading", { name: "Ketuk namamu untuk bayar" }));
    check("phone: public page is one column (summary above list)", lst.y > h1.y && Math.abs(lst.x - h1.x) < 20);
    await page.screenshot({ path: OUT + "resp-public-375.png", fullPage: true });
    await page.goto(`${BASE}/dashboard`);
    await page.getByRole("heading", { name: /Struk saya/ }).first().waitFor();
    check("phone: tab bar still shows on the dashboard", (await page.getByRole("navigation", { name: "Menu dashboard" }).count()) === 1);
    await context.close();
  }

  // ---------- Narrow notice pages ----------
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    watch(page);
    await page.goto(`${BASE}/b/tidak-ada-tagihan-ini`);
    const n = await box(page.getByRole("alert").or(page.getByRole("status")).first());
    check("not-found notice stays narrow on desktop", n.width <= 600, `w=${Math.round(n.width)}`);
    await page.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
const noisy = consoleErrors.filter((e) => !/404|Failed to load resource/.test(e));
check("no console errors", noisy.length === 0, noisy.join(" | "));
await browser.close();
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
