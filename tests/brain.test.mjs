// Saathi ke internal dimaag ke tests. Chalao: node tests/brain.test.mjs
import { build } from "esbuild"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), out = path.join(os.tmpdir(), "brain." + process.pid + ".mjs");
await build({ entryPoints: [path.join(root, "src/brain.js")], bundle: true, format: "esm", outfile: out, logLevel: "error" });
const B = await import(pathToFileURL(out)); let bad = 0, n = 0;
const opened = [], ctx = (hi) => ({ hi, now: () => new Date(2026, 11, 27, 15, 5), me: { name: "Asha", city: "Lucknow", skills: "python", interests: "music" }, tab: (t) => opened.push(t), openChat: (c) => opened.push("chat:" + c.name), link() {},
  matches: () => [{ mid: "m1", name: "Rahul Verma", last: "kal milte hain", unread: true, at: 2 }, { mid: "m2", name: "Priya", last: "ok", unread: false, at: 1 }],
  messages: async (m) => m === "m1" ? [{ mine: false, text: "Lucknow station par chai peete hain", at: 1 }, { mine: true, text: "theek hai", at: 2 }] : [{ mine: false, text: "ok", at: 1 }],
  jobs: async () => [{ title: "Python Developer", company: "ABC", city: "Lucknow", status: "open" }, { title: "Driver", city: "Delhi", status: "open" }, { title: "Old Python", city: "Pune", status: "closed" }] });
async function t(q, want, hi = false, fn = B.before) { n++; const r = await fn(q, ctx(hi)); const s = r ? r.text : "NULL"; const ok = want === null ? r === null : (want instanceof RegExp ? want.test(s) : s.includes(want)); if (!ok) { bad++; console.log("FAIL", JSON.stringify(q), "->", JSON.stringify(s).slice(0, 200)); } return r; }
await t("25*4", "= 100"); await t("(12+8)/5", "= 4"); await t("2+2*3", "= 8"); await t("2^10 kitna hota hai", "1,024"); await t("५ × ६", "= 30", true); await t("10/0", null); await t("-5+3", "= -2"); await t("100-20%", "= 80");
await t("18% of 2500", "= 450"); await t("2500 ka 18%", "= 450"); await t("2 लाख का 10%", "20,000", true); await t("EMI 5 lakh 9% 5 saal", /10,379/); await t("emi 1000000 8.5% 20 years", /8,678/); await t("EMI batao", /three things/);
await t("10 km in miles", "6.2137"); await t("5 miles to km", "8.0467"); await t("100 celsius to fahrenheit", "212"); await t("98.6 fahrenheit to celsius", "37");
await t("26 January ko kitne din baaki hain", /^30 days/); await t("26 जनवरी में कितने दिन बाकी हैं", /^30 दिन/, true); await t("10 April 1995 age", "31 years, 8 months, 17 days"); await t("15/08/1947 kaun sa din tha", /Friday/); await t("kitne baje hain", /3:05|03:05/i); await t("aaj kya date hai", /27 December|December 27/); await t("aaj ka din kaisa raha", null);
let r = await t("kisne message kiya", "Rahul Verma"); if (!r.priv) { bad++; console.log("FAIL unread priv"); }
r = await t("Rahul ne kya kaha", "chai"); if (!r.priv) { bad++; console.log("FAIL chat text must be private"); } await t("राहुल ने क्या कहा", "chai", true); await t("Priya ne kya bola", "ok");
await t("chat me dhundo chai", "Rahul Verma"); await t("find chai in my chats", "Rahul Verma"); await t("chat me dhundo zebra", /no message/); 
await t("mere liye job dhundo", "Python Developer"); await t("Delhi me job dikhao", "Driver"); await t("Mumbai me naukri chahiye", /No open job/); r = await t("python job dhundo", "Python Developer"); if (r.text.includes("Old Python")) { bad++; console.log("FAIL closed job shown"); }
await t("meri profile kaise behtar karu", "photo"); r = await t("jobs kholo", "Opening"); r.go(); if (opened.pop() !== "jobs") { bad++; console.log("FAIL tab"); }
await t("account delete kaise kare", "Delete account"); await t("मेरा अकाउंट डिलीट कैसे करें", "अकाउंट हटाने", true); await t("kya chat encrypted hai end to end", "only the other person"); await t("video call nahi lag rahi call connect nahi", "network"); await t("private talk kya hota hai anonymous", "random name"); await t("OTP maang raha hai scam hai kya", "1930");
// Aam sawal cloud AI ke liye chhodne hain, hadapna nahi
for (const q of ["Python mein list aur tuple ka fark batao", "mujhe aaj bahut stress hai", "write a poem about rain", "India ka prime minister kaun hai", "photosynthesis kya hai", "how do I learn guitar", "biryani kaise banaye", "mera dost mujhse naraz hai kya karu", "what is love", "shivaji maharaj kaun the", "mujhe neend nahi aati", "good morning"]) await t(q, null);
const S = [["who is Mahatma Gandhi?", "Mahatma Gandhi"], ["ताजमहल क्या है", "ताजमहल"], ["photosynthesis kya hai", "photosynthesis"], ["shivaji maharaj kaun the", "shivaji maharaj"], ["kabir das ke baare me batao", "kabir das"], ["kya hal hai", null]];
for (const [q, w] of S) { n++; const g = B.subject(q); if (g !== w) { bad++; console.log("FAIL subject", q, "->", g); } }
const fk = (x) => async () => ({ json: async () => ({ query: { pages: { 1: x } } }) }), long = "Mahatma Gandhi was an Indian lawyer and anti-colonial nationalist who employed nonviolent resistance.";
n++; r = await B.wiki("Mahatma Gandhi", false, fk({ title: "Mahatma Gandhi", extract: long, fullurl: "u" })); if (!r) { bad++; console.log("FAIL wiki"); }
n++; r = await B.wiki("Kshiteesh Pulse", false, fk({ title: "Something else", extract: long, fullurl: "u" })); if (r) { bad++; console.log("FAIL wiki should reject unrelated"); }
await t("mujhe bahut stress hai", /sorry|Breathe|alone/, false, B.after); await t("tum kaun ho", "not a person", false, B.after); await t("quantum tunnelling kaise kaam karta hai", /won't guess/, false, B.after); await t("नमस्ते", "नमस्ते", true, B.after);
await t("message edit kaise kare", /15 minutes/); await t("message hatao sabke liye", /48 hours/); await t("chat backup kaise kare", /passphrase/); await t("naya phone liya purani chat kaise milegi", /passphrase/); await t("disappearing messages kaise on kare", /vanish/); await t("is my chat encrypted", /private groups/);
await t("poll kaise banaye", /📊/); await t("username kaise set kare", /QR/); await t("app lock kaise lagaye", /PIN/); await t("follow kaise kare", /Following/); await t("message schedule kaise kare", /Send later/);
n++; if (B.shared("Rahul ne kya kaha", ctx(false)) !== null) { bad++; console.log("FAIL shared leaks private data"); }
console.log(bad ? "BRAIN FAILURES: " + bad + "/" + n : "BRAIN TESTS PASSED: " + n); process.exit(bad ? 1 : 0);
