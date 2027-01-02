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
    let billPayload = null;
    let bills = 0;
    await signIn(page, `acct${i}-a@example.com`);
    await mockApis(page, { onBill: (b) => { billPayload = b; bills++; } });
    await scanToReview(page, browser);
    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    for (const name of ["Rina", "Dimas"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    await page.getByRole("button", { name: /Bagi rata semua menu ke 2 orang/ }).click();

    const bank = page.getByRole("combobox", { name: "Bank atau e-wallet" });
    const number = page.getByRole("textbox", { name: "Nomor rekening atau nomor HP e-wallet" });
    await bank.fill("BCA");
    await page.keyboard.press("Escape");
    await number.fill("541098231");
    const card = page.locator("section", { has: page.getByRole("heading", { name: "Tujuan transfer kamu" }) });
    check(`[${width}] no warning while typing`, !(await card.innerText()).includes("biasanya 10 digit"));
    await page.getByLabel("Atas nama").click();
    check(`[${width}] warning after leaving the field`, (await card.innerText()).includes("Nomor rekening BCA biasanya 10 digit, yang terisi 9 digit."));
    check(`[${width}] warning is linked to the input`, (await number.getAttribute("aria-describedby")) !== null);
    await page.getByLabel("Atas nama").fill("Faqih");
    await number.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}account-warning-${width}.png` });

    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.waitFor();
    const text = await sheet.innerText();
    check(`[${width}] confirm shows destination`, text.includes("541098231") && text.includes("Faqih") && text.includes("BCA"), text.replace(/\n/g, " | ").slice(0, 200));
    check(`[${width}] confirm repeats the warning`, text.includes("biasanya 10 digit"));
    check(`[${width}] confirm shows what friends owe`, /Kamu akan menagih Rp[\d.]+ dari 2 teman\./.test(text));
    await page.screenshot({ path: `${OUT}publish-confirm-${width}.png` });
    await sheet.getByRole("button", { name: "Ubah dulu" }).click();
    check(`[${width}] Ubah dulu closes without publishing`, !(await sheet.isVisible()) && bills === 0);
    await number.fill("5410982311");
    await page.getByLabel("Atas nama").click();
    check(`[${width}] fixed number clears the warning`, !(await card.innerText()).includes("biasanya"));
    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    check(`[${width}] no warning in confirm once fixed`, !(await sheet.innerText()).includes("biasanya"));
    await sheet.getByRole("button", { name: "Ya, terbitkan link" }).click();
    await page.waitForURL(/\/manage/, { timeout: 15000 });
    check(`[${width}] publishes after confirming`, bills === 1 && billPayload?.payment.accountNumber === "5410982311");
    check(`[${width}] no overflow`, (await overflow(page)) === 0);

    await page.goto(page.url().replace(/\/b\/.*/, "/dashboard/payments"));
    await page.waitForLoadState("load");
    // A click before hydration does nothing, so retry until the form shows.
    const add = page.getByRole("button", { name: "Tambah rekening atau QRIS" });
    const formHeading = page.getByRole("heading", { name: "Tambah tujuan transfer" });
    await add.waitFor();
    for (let attempt = 0; attempt < 10 && !(await formHeading.isVisible()); attempt++) {
      if (await add.isVisible()) await add.click();
      await page.waitForTimeout(500);
    }
    await page.getByRole("radio", { name: "E-wallet" }).check({ force: true });
    await page.getByRole("combobox", { name: "Nama e-wallet" }).fill("GoPay");
    await page.keyboard.press("Escape");
    await page.getByRole("textbox", { name: "Nomor HP" }).fill("12345678");
    await page.getByRole("textbox", { name: "Atas nama" }).click();
    check(`[${width}] dashboard warns on e-wallet number`, await page.getByText("Nomor GoPay biasanya nomor HP yang diawali 08").isVisible());
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
