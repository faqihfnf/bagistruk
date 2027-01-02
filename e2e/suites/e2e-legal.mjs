import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { BASE } from "../lib/helpers.mjs";
const shots = fileURLToPath(new URL("../.tmp/shots/", import.meta.url));
const b = await chromium.launch();
const results = [];
const check = (name, ok, info = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name} ${info}`); };
for (const width of [375, 1280]) {
  const ctx = await b.newContext({ viewport: { width, height: 800 } });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(m.text()); });
  for (const [path, heading] of [["/privasi", "Kebijakan Privasi"], ["/ketentuan", "Ketentuan Layanan"]]) {
    const res = await page.goto(BASE + path);
    check(`${width} ${path} status 200`, res.status() === 200);
    check(`${width} ${path} h1`, (await page.locator("h1").innerText()) === heading);
    check(`${width} ${path} title`, (await page.title()) === `${heading} \u00b7 BagiStruk`, await page.title());
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`${width} ${path} no overflow`, overflow <= 0, `(${overflow})`);
    const small = await page.evaluate(() => [...document.querySelectorAll("nav a, header a")].filter((a) => a.getBoundingClientRect().height < 44).map((a) => a.textContent));
    check(`${width} ${path} targets >= 44px`, small.length === 0, small.join(","));
    check(`${width} ${path} mailto`, (await page.locator('a[href="mailto:halo@bagistruk.my.id"]').count()) === 1);
    await page.screenshot({ path: `${shots}legal${path.replace("/", "-")}-${width}.png`, fullPage: true });
  }
  await page.goto(BASE + "/");
  const footer = page.locator("footer");
  for (const label of ["Kebijakan Privasi", "Ketentuan Layanan"]) {
    const link = footer.getByRole("link", { name: label });
    const box = await link.boundingBox();
    check(`${width} footer ${label} >= 44px`, box && box.height >= 44, `(${box?.height})`);
  }
  const fo = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`${width} landing no overflow`, fo <= 0, `(${fo})`);
  await footer.screenshot({ path: `${shots}footer-${width}.png` });
  await footer.getByRole("link", { name: "Kebijakan Privasi" }).click();
  await page.waitForURL("**/privasi");
  check(`${width} footer link navigates`, true);
  await page.goto(BASE + "/login");
  const consent = page.getByText("Dengan masuk, kamu menyetujui");
  check(`${width} login consent shown`, await consent.isVisible());
  await page.getByRole("link", { name: "Ketentuan Layanan" }).click();
  await page.waitForURL("**/ketentuan");
  check(`${width} login terms link navigates`, true);
  check(`${width} no console errors`, logs.length === 0, logs.join(" | ").slice(0, 300));
  await ctx.close();
}
await b.close();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAILED");

