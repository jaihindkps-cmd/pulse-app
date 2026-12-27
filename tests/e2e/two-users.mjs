// Do asli browser, do asli users, asli rules (emulator). Signup se call tak.
// Chalao: cd tests/rules && PW_DIR=<playwright wali dir> npm run e2e
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public"), { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + "/x.js")("playwright");
const FS = "http://127.0.0.1:8080", AU = "http://127.0.0.1:9099", PID = "demo-pulse", SHOT = process.env.SHOT;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".txt": "text/plain" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html";
  if (p === "/firebase-config.json") { r.writeHead(200, { "content-type": MIME[".json"] }); return r.end(JSON.stringify({ apiKey: "fake", authDomain: "x", projectId: PID, appId: "1:1:web:1", emu: { auth: 9099, db: 8080 } })); }
  if (p === "/sw.js") { r.writeHead(200, { "content-type": "text/javascript" }); return r.end("// test"); }
  const f = path.join(root, p); if ( !f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (p === "/index.html") b = String(b).replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:*"); r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b); });
await new Promise((k) => srv.listen(0, "127.0.0.1", k)); const base = "http://127.0.0.1:" + srv.address().port + "/";
let bad = 0; const ok = (n, c, x = "") => { console.log((c ? "PASS  " : "FAIL  ") + n + (c ? "" : "  " + String(x).slice(0, 300))); if (!c) bad++; };
const adm = async (p) => (await fetch(FS + "/v1/projects/" + PID + "/databases/(default)/documents/" + p, { headers: { Authorization: "Bearer owner" } })).json();
const br = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
async function user(name, email, gender) {
  const cx = await br.newContext({ viewport: { width: 400, height: 820 }, permissions: ["camera", "microphone"] }), p = await cx.newPage(); p.errs = []; p.nm = name;
  p.on("pageerror", (e) => p.errs.push("pageerror " + e.message)); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|fonts|wikipedia/i.test(m.text())) p.errs.push(m.text()); }); p.on("dialog", (d) => d.accept());
  await p.route((u) => !["127.0.0.1", "localhost"].includes(u.hostname) && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob"), (r) => r.abort());
  await p.goto(base); await p.click("#pxOk"); await p.waitForTimeout(400); await p.click("#segSignup");
  await p.fill("#aName", name); await p.fill("#aAge", "30"); await p.selectOption("#aGender", { index: gender }); await p.fill("#aUser", email); await p.fill("#aPass", "secret123"); await p.check("#aAdult"); await p.click("#authBtn");
  await p.waitForSelector("#vDone", { state: "visible", timeout: 20000 });
  const c = (await (await fetch(AU + "/emulator/v1/projects/" + PID + "/oobCodes")).json()).oobCodes.filter((x) => x.email === email).pop(); await fetch(c.oobLink);
  await p.click("#vDone"); await p.waitForSelector("#auth", { state: "hidden", timeout: 20000 }); await p.waitForTimeout(1500); const s = await p.$(".onb-skip"); if (s) await s.click(); return p;
}
const tab = (p, t) => p.evaluate((t) => document.querySelector('.tabbar [data-tab="' + t + '"]').click(), t), last = (p, s) => p.evaluate((s) => [...document.querySelectorAll(s)].map((x) => x.innerText).join("\n"), s);
const until = async (p, f, a, ms = 15000) => { try { await p.waitForFunction(f, a, { timeout: ms }); return true; } catch (e) { return false; } };
try {
  const A = await user("Asha", "asha@x.com", 1), B = await user("Rahul", "rahul@x.com", 2); ok("signup, email verify, login", true);
  const us = (await adm("users")).documents, id = (n) => us.find((d) => d.fields.name.stringValue === n).name.split("/").pop(), ia = id("Asha"), ib = id("Rahul"), mid = [ia, ib].sort().join("_");
  for (const p of [A, B]) { await tab(p, "discover"); await p.waitForTimeout(1500); await p.click("#btnLike"); await p.waitForTimeout(1200); }
  ok("dono ne like kiya -> match", await until(B, () => document.getElementById("matchPop").classList.contains("show"))); await B.click("#matchChat"); await B.waitForTimeout(800);
  const secret = "Kal chai par milte hain GUPTBAAT", say = async (p, t) => { await p.fill("#msgInput", t); await p.click("#sendBtn"); };
  await say(B, secret); await tab(A, "chats"); await until(A, () => document.querySelectorAll("#chatList .chat-row").length > 1); await A.evaluate(() => { const m = document.getElementById("matchPop"); m.classList.remove("show"); document.querySelectorAll("#chatList .chat-row")[1].click(); });
  ok("message doosre phone par khula", await until(A, (s) => document.getElementById("convoBody").innerText.includes(s), secret), await last(A, "#convoBody"));
  const raw = JSON.stringify(await adm("matches/" + mid + "/messages")) + JSON.stringify(await adm("matches/" + mid)); ok("server par message sirf ciphertext hai", raw.includes("e2e1:") && !raw.includes("GUPTBAAT"), raw.slice(0, 300));
  await say(A, "haan pakka"); ok("jawab wapas mila", await until(B, () => document.getElementById("convoBody").innerText.includes("haan pakka")));
  await A.setInputFiles("#photoInput", path.join(root, "icons/icon-192.png")); ok("photo doosre phone par khuli", await until(B, () => !!document.querySelector("#convoBody .chat-img")));
  const r2 = JSON.stringify(await adm("matches/" + mid + "/messages")); ok("server par photo encrypted hai", r2.includes("e2m1:") && !r2.includes("data:image/jpeg"));
  await B.click("#vnBtn"); await B.waitForTimeout(1800); await B.click("#vnBtn"); ok("voice note doosre phone par", await until(A, () => !!document.querySelector("#convoBody audio")));
  ok("server par voice encrypted hai", !JSON.stringify(await adm("matches/" + mid + "/messages")).includes("data:audio"));
  const code = async (p) => { await p.evaluate(() => document.getElementById("secCodeBtn").click()); await p.waitForTimeout(700); const m = /(\d{5}\s){11}\d{5}/.exec(await last(p, "#policyText")); await p.click("#policyClose"); return m && m[0]; }; const c1 = await code(A), c2 = await code(B); ok("security code dono par ek jaisa", c1 && c1 === c2, c1 + " / " + c2);
  await say(A, "@saathi 18% of 2500"); ok("@saathi ka jawab dono ko dikha", await until(B, () => document.getElementById("convoBody").innerText.includes("Saathi AI: 18% × 2,500 = 450")), await last(B, "#convoBody"));
  // 205 purane message: naya message phir bhi dikhna chahiye (pehle 200 ke baad chat atak jaati thi)
  for (let i = 0; i < 205; i += 50) await fetch(FS + "/v1/projects/" + PID + "/databases/(default)/documents:commit", { method: "POST", headers: { Authorization: "Bearer owner" }, body: JSON.stringify({ writes: [...Array(Math.min(50, 205 - i)).keys()].map((k) => ({ update: { name: "projects/" + PID + "/databases/(default)/documents/matches/" + mid + "/messages/old" + (i + k), fields: { from: { stringValue: ia }, text: { stringValue: "purana " + (i + k) }, createdAt: { timestampValue: new Date(Date.now() - 1e8 + (i + k) * 1000).toISOString() } } } })) }) });
  await say(A, "naya message 206"); ok("200+ message ke baad bhi naya message dikhta hai", await until(B, () => document.getElementById("convoBody").innerText.includes("naya message 206")));
  await A.evaluate(() => document.getElementById("callBtn").click()); ok("call ki ghanti baji", await until(B, () => !document.getElementById("callUI").hidden && !document.getElementById("callAccept").hidden, null, 20000)); await B.evaluate(() => document.getElementById("callAccept").click());
  ok("voice call judi (WebRTC)", await until(A, () => /\d:\d\d/.test(document.getElementById("callUI").innerText), null, 25000), await last(A, "#callUI")); if (SHOT) await A.screenshot({ path: SHOT + "/call.png" });
  await A.evaluate(() => document.getElementById("callEnd").click()); ok("call dono taraf band", await until(B, () => document.getElementById("callUI").hidden));
  // niji data
  await A.evaluate(() => document.getElementById("convoBack").click()); await tab(A, "profile"); await A.waitForTimeout(500); await A.evaluate(() => { document.getElementById("eTrusted").value = "+919876543210"; document.getElementById("trustedSave").click(); }); await A.waitForTimeout(1200);
  const pub = JSON.stringify(await adm("users/" + ia)); ok("trusted contact public profile me nahi", !pub.includes("9876543210") && !/lastSeen|cMsgs|saathiMemory/.test(pub), pub); ok("trusted contact niji jagah me", JSON.stringify(await adm("users/" + ia + "/private/me")).includes("9876543210"));
  // Saathi
  await tab(A, "chats"); await A.waitForTimeout(400); await A.evaluate(() => document.querySelectorAll("#chatList .chat-row")[0].click()); await A.waitForTimeout(1200);
  const ask = async (q, w) => { const n = await A.evaluate(() => document.querySelectorAll("#convoBody .bubble.them").length); const t0 = Date.now(); await say(A, q); await until(A, (n) => document.querySelectorAll("#convoBody .bubble.them").length > n, n, 12000); const a = await A.evaluate(() => [...document.querySelectorAll("#convoBody .bubble.them")].pop().innerText); ok("Saathi: " + q + "  (" + (Date.now() - t0) + "ms)", w.test(a), a); await A.waitForTimeout(250); return a; };
  await ask("Rahul ne kya kaha", /haan|chai|naya|purana/i); await ask("chat me dhundo chai", /GUPTBAAT/); await ask("EMI 5 lakh 9% 5 saal", /10,379/); await ask("account delete kaise kare", /Delete account/); await ask("kisne message kiya", /unread|caught up/i); await ask("Python mein list aur tuple ka fark batao", /won't guess|Wikipedia/); if (SHOT) await A.screenshot({ path: SHOT + "/saathi.png" });
  await A.waitForTimeout(800); const hist = JSON.stringify(await adm("users/" + ia + "/saathi")); ok("chat ka text Saathi history (server) me nahi gaya", !hist.includes("GUPTBAAT"), hist.slice(0, 200));
  // gumnaam
  for (const p of [A, B]) { await p.evaluate(() => { document.getElementById("convoBack").click(); document.getElementById("supportOpenBtn").click(); [...document.querySelectorAll("#supportTopics .circle-row")].pop().click(); }); await p.waitForTimeout(1200); }
  await A.fill("#supportInput", "mujhe akela lagta hai"); await A.click("#supportSend"); ok("support circle me message", await until(B, () => document.getElementById("supportBody").innerText.includes("akela lagta")));
  for (const p of [A, B]) { await p.evaluate(() => document.getElementById("anLock").click()); await p.waitForTimeout(400); const t = await p.$("#anTermsOk"); if (t && await t.isVisible()) await t.click(); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById("anSw").click()); await p.waitForTimeout(800); }
  ok("private talk me dikh rahe hain", await until(A, () => !!document.querySelector("[data-ask]"))); await A.evaluate(() => document.querySelector("[data-ask]").click()); ok("request pahunchi", await until(B, () => !!document.getElementById("anIncYes"))); await B.evaluate(() => document.getElementById("anIncYes").click()); ok("gumnaam baat shuru", await until(A, () => !document.getElementById("anonSess").hidden));
  await A.fill("#anSInput", "namaste gumnaam"); await A.click("#anSSend"); ok("gumnaam message", await until(B, () => document.getElementById("anSMsgs").innerText.includes("namaste gumnaam"))); if (SHOT) await B.screenshot({ path: SHOT + "/anon.png" });
  const an = JSON.stringify([await adm("circles/general/msgs"), await adm("anonOpen"), await adm("anonReq")]); ok("gumnaam data me kahin asli id nahi", an.includes("akela") && !an.includes(ia) && !an.includes(ib));
  for (const p of [A, B]) await p.evaluate(() => { document.getElementById("anSMenu").click(); document.getElementById("anMenuIp").click(); }); // emulator me relay (TURN) nahi hai
  await A.evaluate(() => document.getElementById("anSVideo").click()); const rang = await until(B, () => !document.getElementById("anAsk").hidden, null, 60000); ok("gumnaam video call ki ghanti", rang, await last(A, "#anonSess")); if (rang) { await B.evaluate(() => document.getElementById("anAskYes").click()); ok("mask wali video call judi", await until(A, () => { const s = window.__pulseAnon.state(); return s && s.cur && s.cur.video && s.cur.st === "connected"; }, null, 60000));
    const m = await A.evaluate(() => window.__pulseAnon.state().cur.mask); ok("chehra na mile to video chhupa rehta hai (mask band nahi)", ["lost", "search", "load", "ok", "on"].includes(m) && m !== "off", m); await A.evaluate(() => document.getElementById("anEnd").click()); await A.waitForTimeout(600); }
  await A.evaluate(() => { document.getElementById("anSMenu").click(); document.getElementById("anMenuEnd").click(); });
  // dobara khole to login bana rahe
  // purane app ka user: niji cheezein public profile me padi hain. Naya app khulte hi surakshit jagah jaani chahiye, kuch khona nahi chahiye.
  await fetch(FS + "/v1/projects/" + PID + "/databases/(default)/documents/users/" + ib + "?updateMask.fieldPaths=trustedContact&updateMask.fieldPaths=circleMembers&updateMask.fieldPaths=saathiMemory", { method: "PATCH", headers: { Authorization: "Bearer owner" }, body: JSON.stringify({ fields: { trustedContact: { stringValue: "+911111122222" }, saathiMemory: { stringValue: "likes chai" }, circleMembers: { arrayValue: { values: [{ stringValue: ia }] } } } }) });
  await B.reload(); ok("reload par login bana raha", await until(B, () => document.getElementById("auth").hidden, null, 20000));
  await B.waitForTimeout(2500); const pv = JSON.stringify(await adm("users/" + ib + "/private/me")), cr = JSON.stringify(await adm("circle/" + ib)), pu = JSON.stringify(await adm("users/" + ib));
  ok("purane user ka niji data shift hua, kuch khoya nahi", pv.includes("1111122222") && pv.includes("likes chai") && cr.includes(ia), pv + cr); ok("aur public profile se hat gaya", !/1111122222|likes chai|circleMembers/.test(pu), pu);
  // account delete
  await A.waitForTimeout(500); await A.evaluate(() => document.getElementById("delAcc").click()); await until(A, () => !document.getElementById("auth").hidden, null, 20000); await A.waitForTimeout(500);
  const left = []; for (const d of ["users/" + ia, "users/" + ia + "/private/me", "circle/" + ia, "activity/" + ia, "presence/" + ia]) if ((await adm(d)).fields) left.push(d); ok("account delete: sab mit gaya", !left.length, left);
  for (const p of [A, B]) ok("koi JavaScript error nahi: " + p.nm, !p.errs.length, p.errs.slice(0, 4).join(" | "));
} catch (e) { ok("test beech me ruka", false, e.stack); }
console.log(bad ? "E2E FAILURES: " + bad : "E2E ALL PASSED"); await br.close(); srv.close(); process.exit(bad ? 1 : 0);
