import { chromium } from "playwright";
import { BASE } from "../lib/helpers.mjs";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
const p = await ctx.newPage(); await p.goto(`${BASE}/`);
const r = await p.evaluate(() => {
  const fig = document.querySelector("figure");
  const hidden = [...document.querySelectorAll("main *")].filter((e) => getComputedStyle(e).opacity === "0");
  return { outsideHero: hidden.filter((e) => !fig.contains(e)).length, insideHero: hidden.filter((e) => fig.contains(e)).length, reveal: document.querySelectorAll("[data-reveal]").length };
});
await p.waitForTimeout(8000);
// Decorative aria-hidden parts (the scan line fades out by design) may end invisible.
const later = await p.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => !e.closest("[aria-hidden=true]") && getComputedStyle(e).opacity === "0").map((e) => e.tagName + "." + e.className.toString().slice(0, 80) + " :: " + e.textContent.slice(0, 40)));
console.log(JSON.stringify(r), "after 8s hidden:", later);
console.log(r.outsideHero === 0 && r.reveal === 0 && later.length === 0 ? "PASS no JS: all content visible (hero story plays via CSS)" : "FAIL");
await b.close();
