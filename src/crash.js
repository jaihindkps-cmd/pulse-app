// Crash report: sirf user ki haan ke baad, aur bina niji data ke. Naam, uid, message, number, email, link kabhi nahi jaate.
import { collection, serverTimestamp } from "firebase/firestore";
import { addDoc } from "./commit.js";
var DB = null, sent = {}, count = 0, box = null, waiting = null, T = null;
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
export function scrub(s) {
  return String(s || "").replace(/e2[emg]1:[A-Za-z0-9+/=:]+/g, "<enc>").replace(/data:[a-z/]+[^\s"')]*/gi, "<data>").replace(/[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}/gi, "<email>")
    .replace(/https?:\/\/[^\s"')]+/g, function (u) { var m = /\/([A-Za-z0-9_.-]+\.js)(?:\?[^:\s]*)?(:\d+:\d+)?/.exec(u); return m ? m[1] + (m[2] || "") : "<url>"; })
    .replace(/["“'`][^"”'`\n]{3,}["”'`]/g, "<text>").replace(/\b[A-Za-z0-9]{20,}\b/g, "<id>").replace(/\+?\d[\d\s-]{6,}\d/g, "<num>");
}
export function report(msg, stack) {
  var r = { msg: scrub(msg).slice(0, 300), stack: scrub(stack).slice(0, 1500), ver: (/app\.js\?v=([a-f0-9]+)/.exec(document.documentElement.innerHTML) || [])[1] || "", ua: String(navigator.userAgent).slice(0, 160), lang: document.documentElement.lang || "", at: null };
  if (!r.msg || sent[r.msg] || count >= 3 || /ResizeObserver|Script error|NetworkError|Failed to fetch|Load failed|offline/i.test(r.msg)) return null; sent[r.msg] = 1; count++;
  var c = ls("pulse_crash"); if (c === "0") return null; if (c === "1") { push(r); return r; } waiting = r; ask(); return r;
}
function push(r) { if (!DB) return; r.at = serverTimestamp(); addDoc(collection(DB, "crashes"), r).catch(function () {}); }
function ask() {
  if (box || !document.body || !T) return; box = document.createElement("div"); box.id = "crashAsk"; box.setAttribute("role", "alertdialog");
  box.innerHTML = '<p></p><button type="button" class="btn-grad"></button> <button type="button" class="btn-outline"></button>';
  box.querySelector("p").textContent = T("Something went wrong in Pulse. May it send a crash report? It has no name, message or number in it.", "Pulse में कुछ गड़बड़ हुई। क्या इसकी रिपोर्ट भेजें? इसमें नाम, मैसेज या नंबर नहीं होता।");
  var b = box.querySelectorAll("button"); b[0].textContent = T("Yes, always", "हाँ, हमेशा"); b[1].textContent = T("No", "नहीं");
  b[0].addEventListener("click", function () { ls("pulse_crash", "1"); if (waiting) push(waiting); end(); }); b[1].addEventListener("click", function () { ls("pulse_crash", "0"); end(); });
  document.body.appendChild(box); function end() { waiting = null; box.remove(); box = null; }
}
export function initCrash(db, t) { T = t; if (!DB) { window.addEventListener("error", function (e) { report(e.message, e.error && e.error.stack); }); window.addEventListener("unhandledrejection", function (e) { var r = e.reason || {}; if (r.code) return; report(r.message || r, r.stack); }); } DB = db; }
export function setting(v) { if (v === undefined) return ls("pulse_crash") === "1"; ls("pulse_crash", v ? "1" : "0"); }
