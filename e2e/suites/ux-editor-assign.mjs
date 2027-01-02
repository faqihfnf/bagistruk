import { chromium } from "playwright";
import { OUT, mockApis, overflow, scanToReview, signIn } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const smallTargets = (page, scope = "body") => page.evaluate((scope) => [...document.querySelector(scope).querySelectorAll("a[href], button, label:has(input)")]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("[aria-hidden=true]"); })
  .filter((el) => el.getBoundingClientRect().height < 44 || (el.tagName === "BUTTON" && el.getBoundingClientRect().width < 44))
  .map((el) => `${el.tagName.toLowerCase()}:${el.textContent.trim().slice(0, 24)}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`), scope);
const errors = [];
const browser = await chromium.launch();
try {
  for (const [i, width] of [375, 1280].entries()) {
    const context = await browser.newContext({ viewport: { width, height: 860 }, deviceScaleFactor: 2, isMobile: width < 500, hasTouch: width < 500 });
    const page = await context.newPage();
    page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errors.push(`${width}: ${m.text().slice(0, 200)}`); });
    page.on("pageerror", (e) => errors.push(`${width} pageerror: ${e.message}`));
    let billPayload = null;
    await signIn(page, `ux${i}-r6@example.com`);
    await mockApis(page, { onBill: (b) => (billPayload = b) });
    await scanToReview(page, browser);

    // Qty: clear then type 3 â†’ 3 (not 13), unit price kept.
    const esTeh = page.locator("li", { has: page.getByRole("button", { name: /Tambah qty Es Teh/ }) });
    const qty = esTeh.getByRole("textbox", { name: "Qty" });
    const unit = esTeh.getByRole("textbox", { name: "Harga satuan" });
    const total = esTeh.getByRole("textbox", { name: "Total", exact: true });
    check(`[${width}] starts 2 Ã— 8.000 = 16.000`, (await qty.inputValue()) === "2" && (await unit.inputValue()) === "8.000" && (await total.inputValue()) === "16.000");
    await qty.click();
    await page.keyboard.press("Backspace");
    check(`[${width}] qty can be empty while typing`, (await qty.inputValue()) === "", await qty.inputValue());
    await page.keyboard.type("3");
    check(`[${width}] typing 3 after clearing gives 3`, (await qty.inputValue()) === "3");
    check(`[${width}] qty change keeps unit price, total 24.000`, (await unit.inputValue()) === "8.000" && (await total.inputValue()) === "24.000", await total.inputValue());
    await qty.blur();
    await qty.click();
    const selectedText = await qty.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd));
    check(`[${width}] clicking the qty selects it`, selectedText === "3", JSON.stringify(selectedText));
    await page.keyboard.type("5");
    check(`[${width}] focus selects the value, typing replaces it`, (await qty.inputValue()) === "5", await qty.inputValue());
    await qty.fill("");
    await qty.blur();
    check(`[${width}] blur on empty restores last qty`, (await qty.inputValue()) === "5");
    await esTeh.getByRole("button", { name: /Kurangi qty/ }).click();
    check(`[${width}] âˆ’ button`, (await qty.inputValue()) === "4" && (await total.inputValue()) === "32.000", await total.inputValue());
    await unit.fill("9000");
    check(`[${width}] unit price sets total`, (await total.inputValue()) === "36.000", await total.inputValue());
    await total.fill("20000");
    await esTeh.getByRole("button", { name: /Kurangi qty/ }).click();
    await esTeh.getByRole("button", { name: /Kurangi qty/ }).click();
    await esTeh.getByRole("button", { name: /Kurangi qty/ }).click();
    check(`[${width}] âˆ’ disabled at 1`, await esTeh.getByRole("button", { name: /Kurangi qty/ }).isDisabled());
    await esTeh.getByRole("button", { name: /Tambah qty/ }).click();
    await esTeh.getByRole("button", { name: /Tambah qty/ }).click();
    check(`[${width}] 1 â†’ 3 keeps unit price`, (await total.inputValue()) === "15.000", await total.inputValue());
    await total.fill("20000");
    check(`[${width}] rounding hint for 20.000 ÷ 3`, (await unit.inputValue()) === "6.667" && (await esTeh.innerText()).includes("Dibulatkan dari Rp20.000 ÷ 3"), `${await unit.inputValue()} / ${await total.inputValue()}`);
    // back to 2 Ã— 8.000 so the bill matches the receipt
    await esTeh.getByRole("button", { name: /Kurangi qty/ }).click();
    await unit.fill("8000");
    check(`[${width}] editor no overflow`, (await overflow(page)) === 0);
    const smallEditor = await smallTargets(page, "main");
    check(`[${width}] editor targets ≥44px`, smallEditor.length === 0, smallEditor.join(", "));
    await esTeh.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}editor-${width}.png`, fullPage: true });

    await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
    await page.getByRole("heading", { name: "Siapa pesan apa?" }).waitFor();
    await page.getByRole("button", { name: /Paket Ayam Bakar/ }).click();
    check(`[${width}] tapping a menu with nobody yet asks for names`, (await page.getByRole("dialog").count()) === 0 || !(await page.getByRole("dialog").isVisible()));
    for (const name of ["Faqih", "Rina", "Dimas", "Budi"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    const assign = async (item, people) => {
      await page.getByRole("button", { name: new RegExp(item) }).click();
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      for (const person of people) await dialog.getByRole("checkbox", { name: person }).check();
      return dialog;
    };
    let dialog = await assign("Paket Ayam Bakar", ["Faqih"]);
    check(`[${width}] sheet status single owner`, (await dialog.getByRole("status").innerText()).includes("Seluruhnya untuk Faqih"));
    await dialog.getByRole("button", { name: "Selesai" }).click();
    dialog = await assign("Tahu Tempe", []);
    await dialog.getByRole("checkbox", { name: "Semua orang" }).check();
    check(`[${width}] Semua orang ticks all`, (await dialog.getByRole("status").innerText()).includes("÷4"));
    const smallSheet = await smallTargets(page, "dialog");
    check(`[${width}] sheet targets ≥44px`, smallSheet.length === 0, smallSheet.join(", "));
    await dialog.getByRole("checkbox", { name: "Budi" }).uncheck();
    check(`[${width}] Semua orang indeterminate after unticking one`, await dialog.getByRole("checkbox", { name: "Semua orang" }).evaluate((el) => el.indeterminate && !el.checked));
    await page.screenshot({ path: `${OUT}assign-sheet-${width}.png` });
    await dialog.getByRole("checkbox", { name: "Budi" }).check();
    await page.keyboard.press("Escape");
    check(`[${width}] Escape closes the sheet`, !(await page.getByRole("dialog").isVisible()));
    await (await assign("Nasi Goreng", ["Rina"])).getByRole("button", { name: "Selesai" }).click();
    await (await assign("Mie Goreng", ["Dimas"])).getByRole("button", { name: "Selesai" }).click();
    await (await assign("Es Teh", ["Faqih", "Budi"])).getByRole("button", { name: "Tutup" }).click();
    check(`[${width}] ÷4 and ÷2 badges`, (await page.getByText("÷4", { exact: true }).count()) === 1 && (await page.getByText("÷2", { exact: true }).count()) === 1);
    check(`[${width}] nothing unassigned`, (await page.getByText(/belum dipilih siapa pun/).count()) === 0);
    await page.getByRole("button", { name: "Hapus Budi" }).click();
    check(`[${width}] removing Budi leaves Es Teh with Faqih only`, (await page.getByText("÷2", { exact: true }).count()) === 0 && (await page.getByText("÷3", { exact: true }).count()) === 1);
    check(`[${width}] assign no overflow`, (await overflow(page)) === 0);
    const smallAssign = await smallTargets(page, "main");
    check(`[${width}] assign targets ≥44px`, smallAssign.length === 0, smallAssign.join(", "));
    await page.screenshot({ path: `${OUT}assign-${width}.png`, fullPage: true });

    await page.getByRole("combobox", { name: "Bank atau e-wallet" }).fill("BCA");
    await page.getByRole("textbox", { name: "Nomor rekening atau nomor HP e-wallet" }).fill("5410982311");
    await page.getByLabel("Atas nama").fill("Faqih");
    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Ya, terbitkan link" }).click();
    await page.waitForURL(/\/manage/, { timeout: 15000 });
    const esTehPayload = billPayload?.items.find((item) => item.name.startsWith("Es Teh"));
    check(`[${width}] payload keeps qty 2 / 16.000`, esTehPayload?.qty === 2 && esTehPayload?.lineTotal === 16000, JSON.stringify(esTehPayload));
    check(`[${width}] payload assignments`, billPayload?.assignments.length === 1 + 3 + 1 + 1 + 1, String(billPayload?.assignments.length));
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();

