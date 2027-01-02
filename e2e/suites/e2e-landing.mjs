import { chromium } from "playwright";
import { BASE, OUT, overflow } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll("a[href], button, summary, label:has(input[type=radio])")]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("[aria-hidden=true]"); })
  .filter((el) => el.getBoundingClientRect().height < 44)
  .map((el) => `${el.tagName.toLowerCase()}:${el.textContent.trim().slice(0, 30)}:${Math.round(el.getBoundingClientRect().height)}`));
const errors = [];
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${width}: ${m.text().slice(0, 200)}`); });
    page.on("pageerror", (e) => errors.push(`${width} pageerror: ${e.message}`));
    await page.goto(BASE + "/");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${OUT}landing-${width}.png`, fullPage: true });
    for (const w of [375, 430, 768, 1024, 1280]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(150);
      check(`[${width}] no overflow at ${w}`, (await overflow(page)) === 0);
    }
    await page.setViewportSize({ width, height: 900 });
    const small = await smallTargets(page);
    check(`[${width}] targets ≥44px`, small.length === 0, small.join(", "));

    const demo = page.locator("#coba");
    const totals = demo.getByRole("heading", { name: "Bagian tiap orang" }).locator("..");
    const rinaBefore = await totals.locator("div", { hasText: "Rika" }).locator("dd").innerText();
    check(`[${width}] demo starts balanced`, await demo.getByText(/sama persis dengan total struk/).isVisible());
    await demo.getByRole("button", { name: /Ayam Bakar Madu/ }).click();
    const sheet = page.getByRole("dialog");
    await sheet.waitFor();
    await sheet.getByRole("checkbox", { name: "Rika" }).check();
    check(`[${width}] sheet says shared by 2`, (await sheet.getByRole("status").innerText()).includes("÷2"));
    const smallSheet = await page.evaluate(() => [...document.querySelectorAll("dialog button, dialog label")].filter((el) => el.getBoundingClientRect().height < 44).length);
    check(`[${width}] sheet targets ≥44px`, smallSheet === 0, String(smallSheet));
    await page.screenshot({ path: `${OUT}landing-sheet-${width}.png` });
    await sheet.getByRole("button", { name: "Selesai" }).click();
    const rinaAfter = await totals.locator("div", { hasText: "Rika" }).locator("dd").innerText();
    check(`[${width}] ticking Rika changes her share`, rinaAfter !== rinaBefore, `${rinaBefore} -> ${rinaAfter}`);
    check(`[${width}] still balanced after sharing`, await demo.getByText(/sama persis dengan total struk/).isVisible());
    await demo.getByRole("button", { name: /Mie Goreng Jawa/ }).click();
    await sheet.getByRole("checkbox", { name: "Maryam" }).uncheck();
    await sheet.getByRole("button", { name: "Selesai" }).click();
    check(`[${width}] removing the only eater flags an unassigned menu`, await demo.getByText(/belum dipilih siapa pun/).first().isVisible());
    await page.screenshot({ path: `${OUT}landing-demo-${width}.png`, clip: await demo.boundingBox() });
    await demo.getByRole("button", { name: "Ulangi contoh" }).click();
    check(`[${width}] reset restores the example`, (await totals.locator("div", { hasText: "Rika" }).locator("dd").innerText()) === rinaBefore);

    const reminder = page.locator("#pengingat");
    const santai = await reminder.locator("figure p").innerText();
    await reminder.getByText("Bercanda", { exact: true }).click();
    const bercanda = await reminder.locator("figure p").innerText();
    check(`[${width}] tone switch rewrites the message`, santai !== bercanda && bercanda.includes("dompet"), bercanda.slice(0, 60));
    const friendAmount = await page.locator("#sisi-teman [aria-hidden=true]").getByText(/^Rp/).nth(1).innerText();
    check(`[${width}] friend preview and reminder show the same share`, bercanda.includes(friendAmount), `${friendAmount}`);
    check(`[${width}] nav links to the demo`, (await page.locator('a[href="#coba"]').count()) >= 1);
    await page.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 3).join(" "));
}
check("no console errors or warnings", errors.length === 0, errors.join(" | "));
await browser.close();
process.exitCode = results.every(Boolean) ? 0 : 1;
