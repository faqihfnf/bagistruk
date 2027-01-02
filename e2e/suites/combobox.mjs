import { chromium } from "playwright";
import { OUT, mockApis, overflow, scanToReview, signIn } from "../lib/helpers.mjs";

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
    await signIn(page, `combo${i}@example.com`);
    await mockApis(page);
    await scanToReview(page, browser);
    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    const input = page.getByRole("combobox", { name: "Bank atau e-wallet" });
    const list = page.getByRole("listbox");
    await input.scrollIntoViewIfNeeded();
    await input.click();
    check(`[${width}] focus opens all 12 suggestions`, (await list.getByRole("option").count()) === 12);
    await page.screenshot({ path: `${OUT}combobox-open-${width}.png` });
    await input.fill("ba");
    const filtered = await list.getByRole("option").allInnerTexts();
    check(`[${width}] typing filters`, JSON.stringify(filtered) === JSON.stringify(["Bank Jago", "SeaBank"]), JSON.stringify(filtered));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    check(`[${width}] arrow sets active descendant`, (await input.getAttribute("aria-activedescendant")) !== null);
    await page.keyboard.press("Enter");
    check(`[${width}] Enter picks SeaBank and closes`, (await input.inputValue()) === "SeaBank" && !(await list.isVisible()));
    await input.click();
    check(`[${width}] matching value shows full list with check`, (await list.getByRole("option").count()) === 12 && (await list.getByRole("option", { selected: true }).innerText()) === "SeaBank");
    await list.getByRole("option", { name: "DANA" }).click();
    check(`[${width}] click picks DANA`, (await input.inputValue()) === "DANA" && !(await list.isVisible()));
    await input.fill("Bank Neo Commerce");
    check(`[${width}] free text allowed, no matches hides list`, (await input.inputValue()) === "Bank Neo Commerce" && !(await list.isVisible()));
    await input.fill("");
    await page.keyboard.press("Escape");
    check(`[${width}] Escape closes`, !(await list.isVisible()));
    check(`[${width}] no overflow`, (await overflow(page)) === 0);
    const small = await page.evaluate(() => [...document.querySelectorAll("[role=option]")].filter((el) => el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 44).length);
    check(`[${width}] options ≥44px`, small === 0, String(small));

    await page.goto(page.url().replace(/\/dashboard\/new.*/, "/dashboard/payments"));
    await page.waitForLoadState("load");
    const addButton = page.getByRole("button", { name: /Tambah/ }).first();
    if (await addButton.count()) await addButton.click();
    const bank = page.getByRole("combobox", { name: "Nama bank" });
    await bank.click();
    const bankOptions = await page.getByRole("listbox").getByRole("option").allInnerTexts();
    check(`[${width}] dashboard bank list has banks only`, bankOptions.length === 8 && !bankOptions.includes("GoPay"), bankOptions.join(","));
    await page.screenshot({ path: `${OUT}combobox-dashboard-${width}.png` });
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
