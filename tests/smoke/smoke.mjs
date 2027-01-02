// Smoke test: serves ./public, loads index.html + admin.html in headless chromium
// with all non-localhost network blocked (Firebase etc.). No repo deps added.
// Run: PW_DIR=/tmp/pw node tests/smoke/smoke.mjs   (PW_DIR = dir where `npm i playwright` was run)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public");
const req = createRequire((process.env.PW_DIR || process.cwd()) + "/x.js");
const { chromium } = req("playwright");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css" };

const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end("nf"); }
  r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream", "service-worker-allowed": "/" });
  fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const check = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!cond) failed++; };

const browser = await chromium.launch();
async function open(page) {
  const errors = [], consoleErrors = [], blocked = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === "127.0.0.1") return route.continue();
    blocked.push(u.hostname); return route.abort("blockedbyclient");
  });
  return { errors, consoleErrors, blocked };
}
// expected noise: aborted external requests (Firebase, fonts) surface as "Failed to load resource"/net:: errors
const unexpected = (list) => list.filter((t) => !/Failed to load resource|net::ERR_|ERR_BLOCKED|Failed to fetch|firebase|googleapis|gstatic|WebChannel|offline/i.test(t));

try {
  // ---- index.html
  const ctx = await browser.newContext({ serviceWorkers: "allow" });
  const page = await ctx.newPage();
  const s = await open(page);
  await page.goto(base + "/index.html", { waitUntil: "load" });
  await page.waitForTimeout(2500);
  check("index: no uncaught page errors", s.errors.length === 0, s.errors.join(" | ").slice(0, 300));
  check("index: no unexpected console errors", unexpected(s.consoleErrors).length === 0, unexpected(s.consoleErrors).join(" | ").slice(0, 300));
  const shell = await page.evaluate(() => ({ app: !!document.querySelector(".app"), btns: document.querySelectorAll("button").length, text: document.body.innerText.trim().length }));
  check("index: shell renders", shell.app && shell.btns > 3 && shell.text > 20, JSON.stringify(shell));
  const sw = await page.evaluate(async () => { try { const r = await navigator.serviceWorker.getRegistration(); return r ? (r.active || r.installing || r.waiting) ? "registered" : "no-worker" : "none"; } catch (e) { return "err " + e; } });
  check("index: service worker registers", sw === "registered", sw);

  // language switch: button toggles, persists pulse_lang and reloads with <html lang> updated
  const visibleBtn = (await page.locator("#langBtn2").isVisible()) ? "#langBtn2" : "#langBtn";
  const before = await page.evaluate(() => ({ lang: document.documentElement.lang, stored: localStorage.getItem("pulse_lang"), txt: document.body.innerText.slice(0, 400) }));
  const lbl0 = await page.locator(visibleBtn).textContent();
  await page.locator(visibleBtn).dispatchEvent("click");
  await page.waitForTimeout(2500); // setLang() stores pulse_lang then location.reload()
  await page.waitForLoadState("load");
  const after = await page.evaluate(() => ({ lang: document.documentElement.lang, stored: localStorage.getItem("pulse_lang"), txt: document.body.innerText.slice(0, 400) }));
  const lbl1 = await page.locator(visibleBtn).textContent();
  check("index: language switch changes stored lang, label and text", after.stored && after.stored !== before.stored && lbl0 !== lbl1 && after.txt !== before.txt,
    `${before.stored}->${after.stored}, label ${lbl0}->${lbl1}, html lang ${before.lang}->${after.lang}`);
  check("index: no page errors after switch", s.errors.length === 0, s.errors.join(" | ").slice(0, 300));
  await ctx.close();

  // ---- admin.html
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  const a = await open(p2);
  await p2.goto(base + "/admin.html", { waitUntil: "load" });
  await p2.waitForTimeout(2000);
  check("admin: no uncaught page errors", a.errors.length === 0, a.errors.join(" | ").slice(0, 300));
  check("admin: no unexpected console errors", unexpected(a.consoleErrors).length === 0, unexpected(a.consoleErrors).join(" | ").slice(0, 300));
  const adm = await p2.evaluate(() => ({ h1: document.querySelector("h1")?.textContent, root: document.getElementById("root")?.innerText.slice(0, 80) }));
  check("admin: shell renders", /owner console/i.test(adm.h1 || "") && !!adm.root, JSON.stringify(adm));
  console.log("info: blocked external hosts:", [...new Set([...s.blocked, ...a.blocked])].join(", ") || "none");
  await ctx2.close();
} catch (e) { console.log("FAIL  harness error", e); failed++; }
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nsmoke OK");
process.exit(failed ? 1 : 0);
