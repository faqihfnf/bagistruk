import { chromium } from "playwright";
import { OUT as OUT_DIR, BASE } from "../lib/helpers.mjs";
const OUT = OUT_DIR;
let fails = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
const b = await chromium.launch();
for (const width of [375, 430, 1280]) {
  const page = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  await page.goto(BASE + "/");
  const h1 = page.locator("h1");
  check(`[${width}] headline`, (await h1.innerText()).replace(/\s+/g, " ").trim() === "Foto struk, bagi pesanan, kirim link tagihan.", await h1.innerText());
  // Each headline line is a span.block; the highlights are the spans inside those lines.
  const marks = await h1.locator("span.block > span").allInnerTexts();
  check(`[${width}] three highlights`, marks.join("|") === "struk|pesanan|link tagihan", marks.join("|"));
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check(`[${width}] no overflow`, sw <= width, String(sw));
  await h1.screenshot({ path: `${OUT}/h1-${width}.png` });
  const names = await page.locator("figure li").allInnerTexts();
  check(`[${width}] sample names`, ["Faqih", "Rika", "Maryam"].every((n) => names.join(" ").includes(n)), names.join(" / ").replace(/\n/g, " "));
  if (width === 1280) {
    const btn = page.getByRole("link", { name: "Mulai scan struk" });
    const before = await btn.evaluate((e) => ({ s: getComputedStyle(e).boxShadow, t: getComputedStyle(e).translate }));
    await btn.hover(); await page.waitForTimeout(250);
    const after = await btn.evaluate((e) => ({ s: getComputedStyle(e).boxShadow, t: getComputedStyle(e).translate }));
    check("primary has shadow at rest", before.s !== "none", before.s);
    check("hover sinks primary", !after.s.includes("3px 3px 0px") && after.t === "3px 3px", JSON.stringify(after));
    const sec = page.getByRole("link", { name: "Coba tanpa daftar" });
    await sec.hover(); await page.waitForTimeout(250);
    check("hover sinks elevated secondary", await sec.evaluate((e) => getComputedStyle(e).translate) === "3px 3px");
    await page.locator("section").first().screenshot({ path: `${OUT}/hero-hover-1280.png` });
  }
  await page.close();
}
// touch device: no sticky hover
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const mp = await ctx.newPage(); await mp.goto(BASE + "/");
const mb = mp.getByRole("link", { name: "Mulai scan struk" });
await mb.hover();
check("touch: no hover sink", await mb.evaluate((e) => getComputedStyle(e).translate) !== "3px 3px");
await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASS");
