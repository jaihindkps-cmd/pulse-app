// App khulne ka tareeka aur phone ka back button.
// 1) Jab tak pakka na ho jaye ki koi login hai ya nahi, sirf Pulse ka parda (splash) dikhta hai, login form kabhi nahi.
// 2) Back dabao to sabse upar khuli cheez band hoti hai. Kuch khula na ho to feed, aur feed par ho to app chhoti ho jati hai (band nahi).
import { getLang } from "./i18n.js";
var root = document.documentElement, slowT = null;
function $(id) { return document.getElementById(id); }
function hi() { return getLang() !== "en"; }
export function booting(on, msg) {
  root.classList.toggle("booting", on); clearTimeout(slowT);
  var s = $("bootMsg"), b = $("bootRetry"); if (!s) return; s.textContent = msg || ""; b.hidden = !msg; b.textContent = hi() ? "दोबारा कोशिश करो" : "Try again";
  if (on && !msg) slowT = setTimeout(function () { booting(true, hi() ? "नेटवर्क धीमा है। तुम लॉगिन ही हो, बस जुड़ रहे हैं।" : "The network is slow. You are still logged in, just connecting."); }, 15000);
}
export function showAuth() { $("auth").hidden = false; booting(false); }
if ($("bootRetry")) $("bootRetry").addEventListener("click", function () { location.reload(); });

// Pichhli baar ki settings turant istemal, nayi peeche se: file ka intezar kiye bina app khulti hai.
export function loadConfig(builtin) {
  var KEY = "pulse_cfg", old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  var good = function (c) { return c && c.apiKey && !/PASTE|YOUR/i.test(c.apiKey); };
  var fresh = fetch("firebase-config.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (c) { if (good(c)) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} return c; } return null; }).catch(function () { return null; });
  if (good(old) && old.projectId) return Promise.resolve(old);
  return Promise.race([fresh, new Promise(function (r) { setTimeout(function () { r(null); }, 3000); })]).then(function (c) { return good(c) ? c : builtin; });
}

// ---- back ----
// [kya khula hai, band karne ka button]. Upar wali cheez pehle.
var LAYERS = [["#pxGate", null], ["#pxLock", null], ["#keyRec", null], ["#onb", ".onb-skip"], ["#imgView", "self"], [".react-bar", "body"], [".v3-sheet", ".v3-x"], ["#policyUI", "#policyClose"], ["#duetUI", "#duetClose"], ["#fbUI", "#fbClose"], ["#tlUI", "#tlClose"], ["#supportPickUI", "#supportPickClose"], ["#storyComposerUI", "#storyComposerClose"], ["#storyViewUI", "#svClose"], ["#matchPop.show", "#matchKeep"], ["#callUI:not(.mini)", "#pxMin"], ["#thread", "#thClose"], ["#chatMenu", "hide"], [".v3-page", ".v3-back"], ["#socialUI", "#soBack"], ["#convo.open", "#convoBack"], ["#support.open", "#supportBack"], ["#moreSheet", "hide"]];
function visible(n) { if (!n || n.hidden) return false; var r = n.getBoundingClientRect(), c = getComputedStyle(n); return r.width > 0 && r.height > 0 && r.left < innerWidth - 4 && c.display !== "none" && c.visibility !== "hidden"; }
var home = null, extra = [];
export function onHome(f) { home = f; }
export function addLayer(sel, how) { extra.push([sel, how]); }
export function back() {
  var all = extra.concat(LAYERS);
  for (var i = 0; i < all.length; i++) {
    var list = document.querySelectorAll(all[i][0]), n = null; for (var j = list.length - 1; j >= 0; j--) if (visible(list[j])) { n = list[j]; break; }
    if (!n) continue; var how = all[i][1];
    if (how === null) return false; if (typeof how === "function") { how(n); return true; }
    if (how === "hide") { n.hidden = true; return true; } if (how === "self") { n.click(); return true; } if (how === "body") { document.body.click(); return true; }
    var b = n.querySelector(how) || document.querySelector(how); if (b) { b.click(); return true; }
  }
  if (!$("auth").hidden || root.classList.contains("booting")) return false;
  return !!(home && home());
}
window.__pulseBack = back;
// Browser aur Windows: ek nakli panna rakhte hain, taaki back pehle hamare paas aaye.
var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
if (!native && history.pushState) {
  var arm = function () { if (!(history.state && history.state.pulse)) history.pushState({ pulse: 1 }, ""); };
  document.addEventListener("pointerdown", arm, { passive: true });
  window.addEventListener("popstate", function () { if (back()) arm(); });
}
