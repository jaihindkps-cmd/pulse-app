// v4: quantum-safe parat, maalik/team ke role, nakal ki rok, door ke switch.
import { webcrypto } from "node:crypto";
import { createRequire } from "node:module"; import { build } from "esbuild"; import { readFileSync, writeFileSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const d = mkdtempSync(join(tmpdir(), "v4-")); let bad = 0, n = 0; const ok = (m, c) => { n++; if (!c) { bad++; console.log("FAIL", m); } };
const load = async (f, pre = "") => { const o = join(d, f.replace(/\W/g, "_") + ".mjs"); const r = await build({ entryPoints: ["src/" + f], bundle: true, format: "esm", write: false, platform: "browser" }); writeFileSync(o, pre + r.outputFiles[0].text); return import(pathToFileURL(o)); };
const MAP = new Map(); globalThis.window = globalThis; globalThis.localStorage = { getItem: (k) => MAP.has(k) ? MAP.get(k) : null, setItem: (k, v) => MAP.set(k, String(v)), removeItem: (k) => MAP.delete(k) };
const PQ = await load("pq.js");
{ const R = crypto.getRandomValues(new Uint8Array(32)), a = PQ.pair(PQ.newSeed()), b = PQ.pair(PQ.newSeed()), e = crypto.getRandomValues(new Uint8Array(32)), w = await PQ.wrap(R, a.publicKey, e, "t"); const same = (x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y)) === 0, no = (p) => p.then(() => false, () => true);
  ok("raaz wapas khulta hai", same(await PQ.unwrap(w, a.secretKey, e, "t"), R)); ok("doosri PQ chaabi se nahi khulta", await no(PQ.unwrap(w, b.secretKey, e, "t"))); ok("sirf PQ todne se nahi khulta (ECDH bhi chahiye)", await no(PQ.unwrap(w, a.secretKey, new Uint8Array(32), "t"))); ok("doosri chat me chipkana bekaar", await no(PQ.unwrap(w, a.secretKey, e, "t2"))); const s = PQ.newSeed(); ok("seed se wahi chaabi banti hai", same(PQ.pair(s).publicKey, PQ.pair(s).publicKey)); ok("public key 1184 byte", a.publicKey.length === 1184); }
// Do phone, ek nakli server: naya-naya, naya-purana, purane message, backup se naya phone.
const DB = new Map(), key = (...p) => p.slice(1).join("/"), dev = async (u, disk, extra = {}) => { const m = await load("e2e.js", `const localStorage = globalThis.__disk_${u}${disk};\n`); return m; };
const disk = (u, t) => { const M = new Map(); globalThis["__disk_" + u + t] = { getItem: (k) => M.has(k) ? M.get(k) : null, setItem: (k, v) => M.set(k, String(v)), removeItem: (k) => M.delete(k) }; return M; };
const deps = (u) => ({ db: 0, doc: key, serverTimestamp: () => 1, getDoc: async (k) => ({ exists: () => DB.has(k), data: () => DB.get(k) }), setDoc: async (k, v) => { DB.set(k, v); }, updateDoc: async (k, v) => { DB.set(k, Object.assign({}, DB.get(k), v)); }, recover: () => {}, myPq: (DB.get("users/" + u) || {}).pq });
const { writeFileSync: wf } = await import("node:fs"); let uniq = 0;
const phone = async (u, t) => { disk(u, t); const r = await build({ entryPoints: ["src/e2e.js"], bundle: true, format: "esm", write: false, platform: "browser" }); const o = join(d, "e" + (++uniq) + ".mjs"); wf(o, `const localStorage = globalThis.__disk_${u}${t};\n` + r.outputFiles[0].text.replace(/window\.localStorage/g, "localStorage")); return import(pathToFileURL(o)); };
const wait = (f) => new Promise((ok2) => { let i = 0; const t = setInterval(() => { if (f() || ++i > 100) { clearInterval(t); ok2(); } }, 20); });
DB.set("users/alice", {}); DB.set("users/bobby", {}); DB.set("users/purana", {});
const A = await phone("alice", 1), B = await phone("bobby", 1);
await A.init(deps("alice"), "alice", ""); await B.init(deps("bobby"), "bobby", ""); await wait(() => (DB.get("users/alice") || {}).pq && (DB.get("users/bobby") || {}).pq);
ok("dono ki PQ public key server par", DB.get("users/alice").pq.length === 1580);
const m1 = await A.enc("namaste quantum", "bobby"); ok("naya roop e2e2", m1.startsWith("e2e2:")); ok("khula text nahi", !m1.includes("namaste")); ok("Bobby padh pata hai", await B.dec(m1) === "namaste quantum");
const m2 = await B.enc("jawab", "alice"); ok("jawab bhi e2e2", m2.startsWith("e2e2:")); ok("Alice padh pati hai", await A.dec(m2) === "jawab");
const flip = m1.slice(0, -6) + (m1.at(-6) === "A" ? "B" : "A") + m1.slice(-5); ok("chheda hua message nahi khulta", (await B.dec(flip)) !== "namaste quantum");
ok("server ke paas raaz khula nahi", [...DB].filter(([k]) => k.includes("/pq/")).every(([, v]) => Object.keys(v.k).length === 2 && Object.values(v.k).every((x) => x.length > 1400 && x.length < 1700)));
// purana app: pq nahi, sirf pk
const O = await phone("purana", 1); await O.init(Object.assign(deps("purana"), { updateDoc: async (k, v) => { if (!v.pq) DB.set(k, Object.assign({}, DB.get(k), v)); } }), "purana", "");
const m3 = await A.enc("purane dost ko", "purana"); ok("purane app ko purana taala", m3.startsWith("e2e1:")); ok("purana app padh leta hai", await O.dec(m3) === "purane dost ko");
// backup -> naya phone
const bk = await A.makeBackup("lambi pakki passphrase 42"); ok("backup me seed khula nahi", !JSON.stringify(bk).includes('"pq":"') && bk.pq === true); DB.set("users/alice/private/key", bk);
const A2 = await phone("alice", 2); await A2.openBackup(bk, "lambi pakki passphrase 42", "alice"); await A2.init(deps("alice"), "alice", DB.get("users/alice").pk); ok("naye phone par purana e2e2 message khulta hai", await A2.dec(m2) === "jawab");
// v3 ki rakhi hui chaabi (key_ops: deriveKey) naye app me bhi khule
{ const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]), j = { priv: await crypto.subtle.exportKey("jwk", kp.privateKey), pub: Buffer.from(await crypto.subtle.exportKey("raw", kp.publicKey)).toString("base64") }; DB.set("users/v3user", { pk: j.pub }); const P = await phone("v3user", 1); globalThis.__disk_v3user1.setItem("pulse_e2e_v3user", JSON.stringify(j)); ok("v3 ki chaabi khulti hai", await P.init(deps("v3user"), "v3user", j.pub) === true); await wait(() => DB.get("users/v3user").pq); ok("v3 user ko PQ chaabi mili, purani pk wahi", DB.get("users/v3user").pk === j.pub && !!DB.get("users/v3user").pq); ok("v3 user ko message", await P.dec(await B.enc("hi", "v3user")) === "hi"); }
const G = await load("guard.js").catch(() => null); delete globalThis.window;
const g = G || await load("guard.js", "//2\n"); ok("asli pata", g.allowed("pulse-704e7.web.app") && g.allowed("localhost")); ok("nakli pate", !g.allowed("pulse-704e7.web.app.evil.com") && !g.allowed("pulse-clone.netlify.app") && !g.allowed(""));
const src = readFileSync("src/remote.js", "utf8").replace(/^import.*$/gm, "").replace(/export /g, "") + "\nexport { wall, off, LEVEL };"; writeFileSync(join(d, "r.mjs"), src); const Rm = await import(pathToFileURL(join(d, "r.mjs")));
ok("config na ho to app khula", Rm.wall(null, 4, false) === ""); ok("maintenance sabke liye, maalik ke liye nahi", Rm.wall({ maint: true }, 4, false) === "maint" && Rm.wall({ maint: true }, 4, true) === ""); ok("purana version", Rm.wall({ min: 5 }, 4, false) === "old" && Rm.wall({ min: 4 }, 4, false) === ""); ok("kharab config se band nahi", Rm.wall({ maint: "yes", min: "x" }, 4, false) === "" && !Rm.off({ off: "calls" }, "calls"));
console.log("v4: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
