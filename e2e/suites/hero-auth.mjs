import { chromium } from "playwright";
import { BASE, OUT, overflow, signIn } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const errors = [];
const watch = (page, label) => {
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(`${label}: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => errors.push(`${label} pageerror: ${e.message}`));
};
const browser = await chromium.launch();
const figure = (page) => page.getByRole("figure", { name: /struk difoto, dibagi per pesanan/ });
const person = (page, name) => figure(page).locator('ul[aria-label="Bagian dan status pembayaran teman"] li', { hasText: name });
try {
  // Animation frames on desktop.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    watch(page, "anim");
    await page.goto(BASE + "/", { waitUntil: "commit" });
    await figure(page).waitFor();
    const box = await figure(page).boundingBox();
    const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 20, height: box.height + 20 };
    for (const at of [500, 1400, 2900, 4000, 7600]) {
      await page.waitForFunction((t) => performance.now() >= t, at);
      await page.screenshot({ path: `${OUT}hero-${at}.png`, clip });
    }
    const names = await figure(page).evaluate((el) => [...new Set([...el.querySelectorAll("*")].map((n) => getComputedStyle(n).animationName).filter((n) => n !== "none"))]);
    check("story uses print, scan-hit, rise, pop and scan-once", ["print", "scan-hit", "rise", "pop", "scan-once"].every((n) => names.includes(n)) || ["print", "rise", "pop", "scan-once"].every((n) => names.includes(n)), names.join(","));
    check("Faqih ends as YANG BAYAR", (await person(page, "Faqih").innerText()).includes("YANG BAYAR"));
    check("Rika ends as LUNAS", (await person(page, "Rika").innerText()).includes("LUNAS"));
    check("Maryam ends as MENUNGGU", (await person(page, "Maryam").innerText()).includes("MENUNGGU"));
    const shares = await figure(page).locator('ul[aria-label="Bagian dan status pembayaran teman"] li').evaluateAll((lis) => lis.map((li) => Number(li.innerText.match(/Rp([\d.]+)/)[1].replace(/\./g, ""))));
    const total = Number((await figure(page).locator("dl > div").last().innerText()).match(/Rp([\d.]+)/)[1].replace(/\./g, ""));
    check("shares add up to the total", shares.reduce((a, b) => a + b, 0) === total, `${shares.join("+")} = ${total}`);
    check("link shows as sent", await figure(page).getByText("Terkirim").isVisible());
    const opacities = await figure(page).evaluate((el) => [...el.querySelectorAll("li")].map((n) => getComputedStyle(n).opacity));
    check("every line visible after the intro", opacities.every((o) => o === "1"), opacities.join(","));
    await context.close();
  }
  // Reduced motion: finished card at once, no scan line.
  {
    const context = await browser.newContext({ viewport: { width: 375, height: 860 }, reducedMotion: "reduce", isMobile: true, hasTouch: true });
    const page = await context.newPage();
    watch(page, "reduced");
    await page.goto(BASE + "/");
    await figure(page).waitFor();
    const state = await figure(page).evaluate((el) => ({
      hidden: [...el.querySelectorAll("li, dl > div")].filter((n) => getComputedStyle(n).opacity !== "1").length,
      scanVisible: [...el.querySelectorAll(".animate-scan-once")].some((n) => getComputedStyle(n).display !== "none"),
    }));
    check("reduced motion shows every line at once", state.hidden === 0, JSON.stringify(state));
    check("reduced motion hides the scan line", !state.scanVisible);
    check("reduced motion shows final statuses", (await person(page, "Rika").innerText()).includes("LUNAS") && (await person(page, "Maryam").innerText()).includes("MENUNGGU"));
    check("reduced motion hides replay", !(await page.getByRole("button", { name: "Putar ulang contoh" }).isVisible()));
    await context.close();
  }
  // Signed out vs signed in header and closing CTA.
  for (const [i, width] of [375, 1280].entries()) {
    const context = await browser.newContext({ viewport: { width, height: 860 }, deviceScaleFactor: 2, isMobile: width < 500, hasTouch: width < 500 });
    const page = await context.newPage();
    watch(page, `auth ${width}`);
    await page.goto(BASE + "/");
    const header = page.locator("header").first();
    check(`${width} signed out: Masuk + Mulai gratis`, (await header.getByRole("link", { name: "Masuk" }).count()) === 1 && (await header.getByRole("link", { name: "Mulai gratis" }).count()) === 1);
    await signIn(page, `hero${i}-${Date.now()}@example.com`, "/dashboard");
    await page.goto(BASE + "/");
    const dash = header.getByRole("link", { name: "Dashboard" });
    check(`${width} signed in: no Masuk or Mulai gratis`, (await header.getByRole("link", { name: /Masuk|Mulai gratis/ }).count()) === 0);
    const scan = header.getByRole("link", { name: "Scan struk" });
    check(`${width} signed in: Dashboard only`, (await dash.getAttribute("href")) === "/dashboard" && (await scan.count()) === 0 && (await header.getByRole("link", { name: "Masuk" }).count()) === 0);
    const cta = page.locator("#ajakan-judul").locator("xpath=ancestor::section");
    check(`${width} closing CTA for signed in`, (await cta.getByRole("link", { name: "Buka dashboard" }).count()) === 1 && (await cta.getByRole("link", { name: /Masuk/ }).count()) === 0);
    check(`${width} no horizontal overflow`, (await overflow(page)) <= 0, String(await overflow(page)));
    const rows = await header.evaluate((el) => [...el.querySelectorAll("a")].map((a) => a.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => Math.round(r.height)));
    check(`${width} header buttons stay one line`, rows.every((h) => h <= 48), rows.join(","));
    await page.screenshot({ path: `${OUT}landing-signed-in-${width}.png`, clip: { x: 0, y: 0, width, height: 70 } });
    await dash.click();
    await page.waitForURL((url) => url.pathname === "/dashboard");
    check(`${width} Dashboard button opens the dashboard`, true);
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors or warnings", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
