import { chromium } from "playwright";
import { BASE } from "../lib/helpers.mjs";
let fails = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
const b = await chromium.launch();
const errors = [];
const rikaOf = (p) => p.locator('ul[aria-label="Bagian dan status pembayaran teman"] li', { hasText: "Rika" }).innerText();
{
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(m.text()); });
  await p.goto(`${BASE}/`);
  await p.mouse.move(5, 500);
  check("no replay button", (await p.getByRole("button", { name: /Putar ulang/ }).count()) === 0);
  await p.waitForTimeout(8000);
  check("run 1 ends LUNAS", (await rikaOf(p)).includes("LUNAS"));
  await p.waitForTimeout(4500); // past 10.5s + leave
  check("run 2 restarted (Rika back to BELUM BAYAR)", (await rikaOf(p)).includes("BELUM BAYAR"), await rikaOf(p));
  await p.waitForTimeout(7500);
  check("run 2 ends LUNAS", (await rikaOf(p)).includes("LUNAS"));
  // hover holds the final state
  await p.locator("figure").first().hover();
  await p.waitForTimeout(5000); // would have restarted at ~22.9s
  check("hover holds final state", (await rikaOf(p)).includes("LUNAS"), await rikaOf(p));
  await p.mouse.move(5, 500);
  await p.waitForTimeout(800);
  check("leaving hover restarts", (await rikaOf(p)).includes("BELUM BAYAR"), await rikaOf(p));
  // off screen: scroll away, wait, come back -> still holds final, then restarts on return
  await p.waitForTimeout(7500);
  await p.evaluate(() => window.scrollTo(0, 3000));
  await p.waitForTimeout(5000);
  const offState = await rikaOf(p);
  check("off screen holds final state", offState.includes("LUNAS"), offState);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(900);
  check("back on screen restarts", (await rikaOf(p)).includes("BELUM BAYAR"), await rikaOf(p));
  await p.close();
}
{
  const p = await b.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/`);
  await p.waitForTimeout(12000);
  check("reduced motion stays final", (await rikaOf(p)).includes("LUNAS"));
  await p.close();
}
console.log("errors:", errors.length ? errors.join(" || ") : "none");
await b.close(); console.log(fails ? `${fails} FAILED` : "ALL PASS");
