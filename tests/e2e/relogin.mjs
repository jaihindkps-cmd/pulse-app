// "Bahar jao, wapas aao": login kiya hua insaan app dobara khole to login page ek pal bhi nahi dikhna chahiye,
// chahe network dheema ho. Aur phone ka back button app band na kare, sirf upar khuli cheez band kare.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public"), { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + "/x.js")("playwright");
const AU = "http://127.0.0.1:9099", PID = "demo-pulse", MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".txt": "text/plain" };
let slow = 0;
const srv = http.createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html";
  if (p === "/firebase-config.json") { await new Promise((k) => setTimeout(k, slow)); r.writeHead(200, { "content-type": MIME[".json"] }); return r.end(JSON.stringify({ apiKey: "fake", authDomain: "x", projectId: PID, appId: "1:1:web:1", emu: { auth: 9099, db: 8080 } })); }
  if (p === "/sw.js") { r.writeHead(200, { "content-type": "text/javascript" }); return r.end("// test"); }
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (p === "/index.html") b = String(b).replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:*"); r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b); });
await new Promise((k) => srv.listen(0, "127.0.0.1", k)); const base = "http://127.0.0.1:" + srv.address().port + "/";
let bad = 0; const ok = (n, c, x = "") => { console.log((c ? "PASS  " : "FAIL  ") + n + (c ? "" : "  " + String(x).slice(0, 300))); if (!c) bad++; };
const br = await chromium.launch(), cx = await br.newContext({ viewport: { width: 400, height: 820 } }), p = await cx.newPage(); p.on("dialog", (d) => d.accept());
const block = (u) => !["127.0.0.1", "localhost"].includes(u.hostname) && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob");
await cx.route(block, (r) => r.abort());
// Login page kitni der dikha: har 50 ms par dekho
await cx.addInitScript(() => { window.__seen = 0; const t0 = performance.now(); const h = setInterval(() => { const a = document.getElementById("auth"); if (a && !a.hidden && a.getBoundingClientRect().height > 0) window.__seen += 50; const s = document.getElementById("screen-feed"); if (!window.__ready && a && a.hidden && s && !document.documentElement.classList.contains("booting")) window.__ready = Math.round(performance.now() - t0); }, 50); });
try {
  await p.goto(base); await p.click("#pxOk"); await p.click("#segSignup"); await p.fill("#aName", "Meera"); await p.fill("#aAge", "28"); await p.selectOption("#aGender", { index: 1 }); await p.fill("#aUser", "meera@x.com"); await p.fill("#aPass", "secret123"); await p.check("#aAdult"); await p.click("#authBtn");
  await p.waitForSelector("#vDone", { state: "visible", timeout: 20000 }); const c = (await (await fetch(AU + "/emulator/v1/projects/" + PID + "/oobCodes")).json()).oobCodes.filter((x) => x.email === "meera@x.com").pop(); await fetch(c.oobLink);
  await p.click("#vDone"); await p.waitForSelector("#auth", { state: "hidden", timeout: 20000 }); await p.waitForTimeout(1500); const s = await p.$(".onb-skip"); if (s) await s.click();
  // dheema network: config 2.5 s, aur har server jawab 700 ms der se
  slow = 2500; await cx.route(/127\.0\.0\.1:(8080|9099)/, async (r) => { await new Promise((k) => setTimeout(k, 700)); await r.continue().catch(() => {}); });
  for (const n of [1, 2]) { await p.close(); const q = await cx.newPage(); q.on("dialog", (d) => d.accept()); await q.goto(base); await q.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => {}); const v = await q.evaluate(() => [window.__seen, window.__ready || 0]);
    ok("dobara khola (" + n + "): login page nahi dikha", v[0] === 0, v[0] + " ms dikha"); ok("dobara khola (" + n + "): app 2.5 s se pehle taiyar", v[1] > 0 && v[1] < 2500, v[1] + " ms"); console.log("PASS  naap: login page " + v[0] + " ms, taiyar " + v[1] + " ms"); globalThis.P = q; if (n === 1) { await q.waitForTimeout(500); } if (n === 1) p.close = () => q.close(); }
  const q = globalThis.P, back = () => q.evaluate(() => (window.__pulseBack ? window.__pulseBack() : "nahi hai"));
  await q.evaluate(() => document.querySelector('.tabbar [data-tab="chats"]').click()); await q.waitForSelector("#chatList .chat-row", { state: "attached" }); await q.evaluate(() => document.querySelector("#chatList .chat-row").click()); await q.waitForTimeout(300);
  ok("back: chat band hui, app nahi", (await back()) === true && !(await q.evaluate(() => document.getElementById("convo").classList.contains("open"))));
  await q.waitForTimeout(400); ok("back: doosre tab se feed par", (await back()) === true && await q.waitForFunction(() => !document.getElementById("screen-feed").hidden, null, { timeout: 3000 }).then(() => true, () => false));
  ok("back: feed par hi ho to app chhoti ho (band nahi)", (await back()) === false);
  await q.evaluate(() => document.querySelector('.tabbar [data-tab="profile"]').click()); await q.evaluate(() => document.getElementById("logoutBtn").click()); ok("logout dabane par hi login page aata hai", await q.waitForFunction(() => !document.getElementById("auth").hidden && !document.documentElement.classList.contains("booting"), null, { timeout: 10000 }).then(() => true, () => false));
  await q.reload(); await q.waitForTimeout(4500); ok("logout ke baad dobara kholo to login page", await q.evaluate(() => !document.getElementById("auth").hidden));
} catch (e) { await p.screenshot({ path: "/tmp/shot/re.png" }).catch(() => {}); ok("test beech me ruka", false, e.stack); }
console.log(bad ? "RELOGIN FAILURES: " + bad : "RELOGIN PASSED"); await br.close(); srv.close(); process.exit(bad ? 1 : 0);
