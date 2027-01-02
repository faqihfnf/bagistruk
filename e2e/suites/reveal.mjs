import { chromium } from "playwright";
import { OUT as OUT_DIR, BASE } from "../lib/helpers.mjs";
const OUT = OUT_DIR; let fails = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
const b = await chromium.launch();
const errors = [];
const opacities = (p) => p.evaluate(() => [...document.querySelectorAll("[data-reveal]")].map((e) => e.dataset.reveal));
{
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(m.text()); });
  await p.goto(`${BASE}/`); await p.waitForTimeout(500);
  const states = await opacities(p);
  check("below-fold blocks start hidden", states.length > 10 && states.every((s) => s === "hidden"), `${states.length} blocks`);
  const heroVisible = await p.locator("h1").evaluate((e) => getComputedStyle(e).opacity);
  check("hero untouched", heroVisible === "1");
  // scroll through in steps
  const cara = p.locator("#cara-kerja");
  await cara.scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}/rv-mid.png` });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/rv-done.png` });
  const cardsShown = await cara.locator("[data-reveal]").evaluateAll((els) => els.map((e) => e.dataset.reveal));
  check("cara kerja revealed on scroll", cardsShown.every((s) => s === "shown"), cardsShown.join(","));
  for (let y = 0; y < 8000; y += 400) { await p.mouse.wheel(0, 400); await p.waitForTimeout(60); }
  await p.waitForTimeout(1200);
  const all = await opacities(p);
  check("everything revealed after scrolling down", all.every((s) => s === "shown"), all.filter((s) => s !== "shown").length + " left");
  const op = await p.evaluate(() => [...document.querySelectorAll("[data-reveal]")].filter((e) => getComputedStyle(e).opacity !== "1").length);
  check("all opacity 1 at the end", op === 0, String(op));
  await p.close();
}
{
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  await p.goto(`${BASE}/#faq`); await p.waitForTimeout(700);
  const faq = await p.locator("#faq [data-reveal]").evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
  check("deep link #faq shows faq", faq.every((o) => o === "1"), faq.join(","));
  check("375 no overflow", await p.evaluate(() => document.documentElement.scrollWidth) <= 375);
  await p.close();
}
{
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/`); await p.waitForTimeout(400);
  check("reduced motion: nothing hidden", (await opacities(p)).length === 0);
  await p.close();
}
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const p = await ctx.newPage(); await p.goto(`${BASE}/`);
  // The hero receipt plays its story with CSS animations, so its parts may start at opacity 0;
  // nojs.mjs checks they settle. Here only the scroll reveal matters: nothing outside it hidden.
  const hidden = await p.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => !e.closest("figure") && getComputedStyle(e).opacity === "0").length);
  check("no JS: content visible", hidden === 0, String(hidden));
  await ctx.close();
}
{
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/`); await p.waitForTimeout(300);
  await p.locator("figure").first().screenshot({ path: `${OUT}/rc-inline.png` });
  console.log("receipt height", Math.round((await p.locator("figure").first().boundingBox()).height));
  const m = await b.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
  await m.goto(`${BASE}/`); await m.waitForTimeout(300);
  await m.locator("figure").first().screenshot({ path: `${OUT}/rc-inline-375.png` });
}
console.log("errors:", errors.length ? errors.join(" || ") : "none");
await b.close(); console.log(fails ? `${fails} FAILED` : "ALL PASS");
