import { chromium } from "playwright";
import { BASE, OUT, mockApis, overflow, scanToReview, signIn } from "../lib/helpers.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };
const sql = async (query, params = []) => (await fetch("http://127.0.0.1:4545/sql-direct", { method: "POST", body: JSON.stringify({ query, params }) })).json();
const errors = [];
const browser = await chromium.launch();

async function setup(email, width, name) {
  const context = await browser.newContext({ viewport: { width, height: 860 }, deviceScaleFactor: 2, isMobile: width < 500, hasTouch: width < 500 });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404") && !m.text().includes("409")) errors.push(`${email}: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => errors.push(`${email} pageerror: ${e.message}`));
  if (name) await sql(`insert into "user" (id, name, email, email_verified) values ($1, $2, $3, true)`, [`u-${email}`, name, email]);
  await signIn(page, email);
  await mockApis(page);
  await page.unroute("**/api/bills"); // publish for real, into PGlite
  await scanToReview(page, browser);
  await page.getByRole("button", { name: "Lanjut bagi ke teman" }).click();
  await page.getByRole("heading", { name: "Siapa pesan apa?" }).waitFor();
  return { context, page };
}

try {
  // A: a named account is added automatically as the payer.
  {
    const { context, page } = await setup("host-a6@example.com", 375, "Faqih Nur Fahmi");
    const chips = page.locator("section", { has: page.getByRole("heading", { name: "Yang ikut makan" }) }).locator("li");
    check("A: account first name is prefilled", (await chips.count()) === 1 && (await chips.first().innerText()).includes("Faqih") && (await chips.first().innerText()).includes("KAMU"), await chips.first().innerText());
    check("A: 'Ini saya' hidden while a payer exists", (await page.getByLabel("Ini saya (yang bayar)").count()) === 0);
    const before = await page.getByText("Tambahkan minimal satu teman selain kamu.").count();
    check("A: publishing asks for a friend besides the payer", before === 1);
    for (const name of ["Rina", "Dimas", "Budi"]) {
      await page.getByLabel("Tambah nama teman").fill(name);
      await page.getByRole("button", { name: "+ Orang" }).click();
    }
    await page.getByRole("button", { name: /Bagi rata semua menu ke 4 orang/ }).click();
    const totals = page.locator("section, div").filter({ has: page.getByRole("heading", { name: "Bagian tiap orang" }) }).last();
    check("A: share list tags the payer", (await totals.innerText()).includes("yang bayar"));
    await page.getByRole("button", { name: /Paket Ayam Bakar/ }).click();
    check("A: sheet marks the payer as kamu", (await page.getByRole("dialog").innerText()).includes("kamu"));
    await page.keyboard.press("Escape");
    check("A: assign no overflow", (await overflow(page)) === 0);
    await page.screenshot({ path: `${OUT}host-assign-375.png`, fullPage: true });
    await page.getByRole("combobox", { name: "Bank atau e-wallet" }).fill("BCA");
    await page.getByRole("textbox", { name: "Nomor rekening atau nomor HP e-wallet" }).fill("5410982311");
    await page.getByLabel("Atas nama").fill("Faqih");
    await page.getByRole("button", { name: "Terbitkan link tagihan" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Ya, terbitkan link" }).click();
    await page.waitForURL(/\/manage/, { timeout: 20000 });
    await page.getByRole("heading", { name: "Status pembayaran" }).waitFor({ timeout: 20000 });
    const slug = new URL(page.url()).pathname.split("/")[2];
    const rows = await sql(`select p.name, p.is_host, p.payment_status, p.paid_at is not null as paid from participants p join bills b on b.id = p.bill_id where b.slug = $1 order by p.sort_order`, [slug]);
    check("A: stored host row is paid", rows[0]?.name === "Faqih" && rows[0]?.is_host === true && rows[0]?.payment_status === "PAID" && rows[0]?.paid === true, JSON.stringify(rows[0]));
    check("A: friends stored unpaid", rows.slice(1).every((r) => !r.is_host && r.payment_status === "UNPAID"), String(rows.length));
    const hostCard = page.locator("article", { hasText: "Faqih" }).first();
    check("A: manage shows YANG BAYAR without actions", (await hostCard.innerText()).includes("YANG BAYAR") && (await hostCard.getByRole("button").count()) === 0 && (await hostCard.getByRole("link").count()) === 0);
    check("A: progress counts friends only", (await page.getByText(/lunas, .* menunggu konfirmasi, .* belum bayar/).innerText()) === "0 lunas, 0 menunggu konfirmasi, 3 belum bayar", await page.getByText(/belum bayar$/).first().innerText());
    await page.screenshot({ path: `${OUT}host-manage-375.png`, fullPage: true });
    await page.goto(`${BASE}/b/${slug}`);
    await page.getByText("Ketuk namamu untuk bayar").waitFor();
    check("A: public page counts friends", (await page.getByText(/orang perlu bayar, \d+ sudah lunas/).innerText()) === "3 orang perlu bayar, 0 sudah lunas");
    await page.getByRole("button", { name: /Faqih/ }).click();
    check("A: public host card explains no transfer", await page.getByText("sudah membayar seluruh struk").isVisible());
    check("A: public host card has no claim button", (await page.getByRole("button", { name: /Saya sudah bayar|Sudah bayar/ }).count()) === 0);
    await page.screenshot({ path: `${OUT}host-public-375.png`, fullPage: true });
    const hostId = (await sql(`select p.id from participants p join bills b on b.id = p.bill_id where b.slug = $1 and p.is_host`, [slug]))[0].id;
    const claim = await page.evaluate(async ({ slug, hostId }) => {
      const res = await fetch(`/api/bills/${slug}/participants/${hostId}/claim`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ proofImageKey: null }) });
      return { status: res.status, body: await res.text() };
    }, { slug, hostId });
    check("A: API refuses a claim on the host share", claim.status === 409, `${claim.status} ${claim.body.slice(0, 120)}`);
    await page.goto(`${BASE}/dashboard`);
    await page.waitForLoadState("load");
    await page.screenshot({ path: `${OUT}host-dashboard-375.png`, fullPage: true });
    check("A: dashboard counts 3 friends", (await page.locator("body").innerText()).match(/0\s*\/\s*3|0 dari 3|3 orang/) !== null, (await page.locator("main").innerText()).slice(0, 300).replace(/\n/g, " | "));
    await context.close();
  }
  // B: an account without a name ticks "Ini saya".
  {
    const { context, page } = await setup("host-b6@example.com", 375, null);
    const section = page.locator("section", { has: page.getByRole("heading", { name: "Yang ikut makan" }) });
    check("B: nothing prefilled without an account name", (await section.locator("li").count()) === 0);
    await page.getByLabel("Tambah nama teman").fill("Aku");
    await page.getByLabel("Ini saya (yang bayar)").check();
    await page.getByRole("button", { name: "+ Orang" }).click();
    check("B: ticked name becomes the payer", (await section.locator("li").first().innerText()).includes("KAMU"));
    check("B: checkbox disappears once a payer exists", (await page.getByLabel("Ini saya (yang bayar)").count()) === 0);
    await page.getByRole("button", { name: "Hapus Aku" }).click();
    check("B: removing the payer brings the checkbox back", (await page.getByLabel("Ini saya (yang bayar)").count()) === 1);
    await page.screenshot({ path: `${OUT}host-b-375.png` });
    await context.close();
  }
} catch (error) {
  check("script error", false, error.stack?.split("\n").slice(0, 4).join(" "));
}
check("no console errors", errors.length === 0, errors.join(" | "));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
