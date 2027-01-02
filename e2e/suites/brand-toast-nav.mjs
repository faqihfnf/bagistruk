import { chromium } from "playwright";
import { BASE, OUT, mockApis, overflow, scanToReview, signIn } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const errors = [];
const browser = await chromium.launch();
try {
  for (const [i, width] of [375, 1280].entries()) {
    const context = await browser.newContext({ viewport: { width, height: 860 }, deviceScaleFactor: 2, isMobile: width < 500, hasTouch: width < 500 });
    const page = await context.newPage();
    page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errors.push(`${width}: ${m.text().slice(0, 200)}`); });
    page.on("pageerror", (e) => errors.push(`${width} pageerror: ${e.message}`));

    await page.goto(BASE + "/");
    const mark = page.locator("header svg").first();
    check(`${width} landing header shows the logo mark`, (await mark.boundingBox())?.width >= 24);
    await page.screenshot({ path: `${OUT}brand-landing-${width}.png`, clip: { x: 0, y: 0, width, height: 80 } });

    await signIn(page, `brand${i}-${Date.now()}@example.com`, "/dashboard/settings");
    await page.waitForLoadState("load");
    await page.getByText("Bercanda", { exact: true }).click();
    const toast = page.getByText("Nada pengingat diubah ke Bercanda");
    await toast.waitFor({ timeout: 8000 });
    const box = await toast.boundingBox();
    const bg = await toast.evaluate((el) => getComputedStyle(el.closest("p")).backgroundColor);
    check(`${width} toast sits at the top`, box.y < 80, `y=${Math.round(box.y)}`);
    check(`${width} toast is not black`, bg !== "rgb(23, 23, 23)", bg);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}toast-top-${width}.png`, clip: { x: 0, y: 0, width, height: 160 } });

    await mockApis(page);
    await page.unroute("**/api/bills");
    await scanToReview(page, browser);
    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    for (const name of ["Rina", "Dimas"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    await page.getByRole("button", { name: /Bagi rata semua menu/ }).click();
    await page.getByRole("combobox", { name: "Bank atau e-wallet" }).fill("BCA");
    await page.keyboard.press("Escape");
    await page.getByRole("textbox", { name: "Nomor rekening atau nomor HP e-wallet" }).fill("5410982311");
    await page.getByLabel("Atas nama").fill("Faqih");
    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Ya, terbitkan link" }).click();
    await page.waitForURL(/\/manage/, { timeout: 20000 });
    await page.getByRole("heading", { name: "Status pembayaran" }).waitFor({ timeout: 20000 });
    const back = page.getByRole("link", { name: "Kembali ke dashboard" });
    check(`${width} manage page links back to the dashboard`, (await back.getAttribute("href")) === "/dashboard");
    check(`${width} back link is a 44px target`, (await back.boundingBox()).height >= 44);
    check(`${width} no horizontal overflow`, (await overflow(page)) <= 0);
    await page.screenshot({ path: `${OUT}manage-back-${width}.png`, clip: { x: 0, y: 0, width, height: 360 } });
    await back.click();
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 15000 });
    check(`${width} back link opens the dashboard`, true);
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
