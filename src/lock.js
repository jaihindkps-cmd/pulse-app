// App lock (PIN) aur samay ka dhyan. PIN kabhi save nahi hota: sirf uska nichod (PBKDF2 + namak) isi phone par.
// Ye us insaan ko rokta hai jiske haath phone lag jaye. PIN bhool jao to logout karke dobara login.
import { T, hi, el, $, sheet, ls } from "./v3ui.js";
var KEY = "pulse_pin", awayAt = 0, out = null, on = null;
function b64(a) { return btoa(String.fromCharCode.apply(null, new Uint8Array(a))); }
function un(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
export function digest(pin, salt) { return crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]).then(function (k) { return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: 310000 }, k, 256); }).then(b64); }
export function hasPin() { return !!ls(KEY); }
export function setPin(done) {
  if (hasPin()) { ls(KEY, null); done(); return; }
  var s = sheet("🔒 " + T("Lock Pulse with a PIN", "Pulse पर PIN ताला")), a = el('<input class="v3-in" id="pinA" type="password" inputmode="numeric" maxlength="8" autocomplete="off">'), b = el('<input class="v3-in" id="pinB" type="password" inputmode="numeric" maxlength="8" autocomplete="off">'), g = el('<button type="button" class="btn-grad v3-wide" id="pinGo"></button>'); a.placeholder = T("4 to 8 digits", "4 से 8 अंक"); b.placeholder = T("Again", "दोबारा"); [a, b].forEach(function (x) { x.setAttribute("aria-label", x.placeholder); }); g.textContent = T("Turn on", "चालू करो"); var p = el("<p></p>"); p.textContent = T("If you forget it, log out and log in again.", "भूल जाओ तो लॉगआउट करके दोबारा लॉगिन करना।"); s.body.append(a, b, p, g); a.focus();
  s.onclose = done; g.addEventListener("click", function () { if (!/^\d{4,8}$/.test(a.value) || a.value !== b.value) { p.textContent = T("Both must be the same 4 to 8 digits.", "दोनों जगह एक ही 4 से 8 अंक डालो।"); return; } var salt = crypto.getRandomValues(new Uint8Array(16)); g.disabled = true; digest(a.value, salt).then(function (h) { ls(KEY, { s: b64(salt), h: h, bad: 0 }); s.close(); }); });
}
export function guard(logout) {
  out = logout; var sk = 0; try { sk = +sessionStorage.getItem("pulse_skip"); sessionStorage.removeItem("pulse_skip"); } catch (e) {} // bhasha badalne par page khud dobara khulta hai
  if (hasPin() && !(Date.now() - sk < 8000)) show();
  if (on) return; on = true; document.addEventListener("visibilitychange", function () { if (document.hidden) awayAt = Date.now(); else if (hasPin() && awayAt && Date.now() - awayAt > 60000 && !document.querySelector("#callUI:not([hidden])")) show(); });
}
export function release() { var n = $("pinLock"); if (n) n.remove(); }
function show() {
  if ($("pinLock")) return; var w = el('<form id="pinLock" data-notr role="dialog" aria-modal="true"><b>Pulse</b><p></p><input type="password" inputmode="numeric" maxlength="8" autocomplete="off"><button type="submit" class="btn-grad"></button><button type="button" class="lnkb"></button></form>'), i = w.querySelector("input"), p = w.querySelector("p"), g = w.querySelector("[type=submit]"), l = w.querySelector(".lnkb"); p.textContent = T("Enter your PIN", "अपना PIN डालो"); i.setAttribute("aria-label", "PIN"); g.textContent = T("Open", "खोलो"); l.textContent = T("Forgot PIN? Log out", "PIN भूल गए? लॉगआउट"); document.body.appendChild(w); setTimeout(function () { i.focus(); }, 50);
  l.addEventListener("click", function () { ls(KEY, null); w.remove(); out && out(); });
  w.addEventListener("submit", function (e) { e.preventDefault(); var k = ls(KEY); if (!k) { w.remove(); return; } var wait = (k.till || 0) - Date.now(); if (wait > 0) { p.textContent = T("Too many tries. Wait ", "बहुत बार गलत। रुको ") + Math.ceil(wait / 1000) + T(" s", " सेकंड"); return; } g.disabled = true; digest(i.value, un(k.s)).then(function (h) { g.disabled = false; if (h === k.h) { k.bad = 0; k.till = 0; ls(KEY, k); w.remove(); return; } k.bad = (k.bad || 0) + 1; if (k.bad >= 5) k.till = Date.now() + Math.min(3600000, 30000 * Math.pow(2, k.bad - 5)); ls(KEY, k); i.value = ""; p.textContent = T("Wrong PIN", "गलत PIN"); }); });
}
// ---- aaj kitna samay ----
var tick = 0;
export function usage() { var d = new Date().toDateString(), x = ls("pulse_use"); return x && x.d === d ? x : { d: d, m: 0 }; }
export function trackTime(limitOf) { clearInterval(tick); tick = setInterval(function () { if (document.hidden) return; var x = usage(); x.m++; var L = limitOf(); if (L && x.m >= L && !x.told && !document.querySelector("#callUI:not([hidden])")) { x.told = 1; var s = sheet("🌿 " + T("Time for a break?", "थोड़ा आराम?")), p = el("<p></p>"); p.textContent = T("You have used Pulse for " + x.m + " minutes today, the limit you set.", "आज तुम Pulse पर " + x.m + " मिनट रहे, जितनी सीमा तुमने रखी थी।"); s.body.appendChild(p); } ls("pulse_use", x); }, 60000); }
