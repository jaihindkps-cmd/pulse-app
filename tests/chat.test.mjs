// Chat ke pure function aur crash report ki safai. node tests/chat.test.mjs
import { build } from "esbuild"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), load = async (f) => { const o = path.join(os.tmpdir(), path.basename(f) + process.pid + ".mjs"); await build({ entryPoints: [path.join(root, f)], bundle: true, format: "esm", outfile: o, logLevel: "error" }); return import(pathToFileURL(o)); };
const P = await load("src/chatplus.js"), C = await load("src/crash.js"); let bad = 0, n = 0; const t = (x, c, i) => { n++; if (!c) { bad++; console.log("FAIL", x, i || ""); } };
const now = 1e12, m = (text, mine, ago, o) => ({ id: "i", text, mine, at: now - ago, ...o });
t("edit 5 min", P.canEdit(m("a", true, 3e5), now)); t("edit 16 min", !P.canEdit(m("a", true, 96e4), now)); t("edit other", !P.canEdit(m("a", false, 1), now)); t("edit photo", !P.canEdit(m("a", true, 1, { img: "x" }), now)); t("unsend 1 day", P.canUnsend(m("a", true, 864e5), now)); t("unsend 3 days", !P.canUnsend(m("a", true, 3 * 864e5), now));
const c = [m("Hi", true, 9), m("Kal 5 baje chai par milte hain", false, 8), m("ठीक है", true, 7), m("Ghar kahan hai tumhara?", false, 6), m("Naya number bhejna", false, 5)];
t("find", P.find(c, "CHAI").length === 1); t("find hi", P.find(c, "ठीक").length === 1); t("find short", !P.find(c, "a").length); t("deleted not found", !P.find([m("secret", true, 1, { del: true })], "secret").length);
const s = P.summary(c, "Rahul", false); t("pending question", /Waiting for your answer:\n• Rahul: Ghar/.test(s), s); t("plan", /Plans and times:\n• Rahul: Kal 5 baje/.test(s), s); t("few", /enough/.test(P.summary(c.slice(0, 2), "R", false)));
const z = C.scrub('TypeError at https://pulse.web.app/app.js?v=ab12:10:5 user rahul@mail.com +91 98765 43210 "mera raaz" id ABCDEFGHIJKLMNOPQRSTUV12 e2e1:abc:def data:image/jpeg;base64,AAAA https://x.com/private?tok=1');
t("scrub", !/rahul|98765|raaz|ABCDEFGH|e2e1|base64|x\.com|tok/.test(z) && z.includes("app.js:10:5"), z);
console.log(bad ? "CHAT FAILURES " + bad : "CHAT TESTS PASSED: " + n); process.exit(bad ? 1 : 0);
