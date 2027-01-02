// Maalik ke door wale switch (config/app). Naya app daale bina: soochna dikhana, maintenance, purana version rokna, koi hissa band karna.
// Internet na ho ya doc na ho to app jaisa hai waisa chalta hai: ye kabhi kisi ko bahar nahi rokta jab tak maalik ne saaf na likha ho.
import { doc, onSnapshot } from "firebase/firestore";
import { T, el, $ } from "./v3ui.js";
// LEVEL: jab koi badlav purane app ke saath na chale, ise 1 badhao; maalik "min" utna kar de to purane app update maangte hain.
export var LEVEL = 4;
var SEL = { calls: "#callBtn,#videoCallBtn", anon: "#supportOpenBtn", nearby: "#moreNearby", stories: "#storyPostBtn,#storyAddPhoto" }, un = null;
export function off(c, k) { return !!(c && Array.isArray(c.off) && c.off.indexOf(k) >= 0); }
export function wall(c, level, owner) { if (!c || owner) return ""; if ((c.min | 0) > level) return "old"; return c.maint === true ? "maint" : ""; }
function paint(c, owner) {
  var css = Object.keys(SEL).filter(function (k) { return off(c, k); }).map(function (k) { return SEL[k] + "{display:none!important}"; }).join(""), st = $("rmCss");
  if (!st) { st = document.createElement("style"); st.id = "rmCss"; document.head.appendChild(st); } st.textContent = css;
  var w = wall(c, LEVEL, owner), box = $("rmWall"); if (box) box.remove();
  if (w) {
    box = el('<div id="rmWall" role="alertdialog" aria-modal="true" data-notr style="position:fixed;inset:0;z-index:900;display:grid;place-content:center;justify-items:center;gap:14px;padding:28px;text-align:center;background:var(--bg);color:var(--fg)"><h2 style="margin:0"></h2><p style="margin:0;max-width:34ch;line-height:1.6;color:var(--muted)"></p><button type="button" class="btn-grad" style="min-height:48px;padding:0 26px"></button></div>');
    box.querySelector("h2").textContent = w === "old" ? T("Update Pulse", "Pulse अपडेट करो") : T("Back soon", "थोड़ी देर में वापस");
    box.querySelector("p").textContent = w === "old" ? T("This version is too old to work safely. Your chats stay on your phone.", "यह वर्जन अब सुरक्षित नहीं है। तुम्हारी चैट फ़ोन में ही रहेगी।") : (T(c.en, c.hi) || T("Pulse is being improved. Your data is safe.", "Pulse में सुधार चल रहा है। तुम्हारा डेटा सुरक्षित है।"));
    box.querySelector("button").textContent = w === "old" ? T("Update", "अपडेट करो") : T("Try again", "फिर कोशिश करो");
    box.querySelector("button").addEventListener("click", function () { if (w === "old" && window.Capacitor) window.open("https://github.com/jaihindkps-cmd/pulse-app/releases/tag/latest", "_blank", "noopener"); else location.reload(); });
    document.body.appendChild(box);
  }
  var n = $("rmNote"), msg = c && !w ? T(c.en, c.hi) || c.en || c.hi : "", seen = ""; if (n) n.remove(); try { seen = localStorage.getItem("pulse_note") || ""; } catch (e) {}
  if (msg && c.nid && seen !== c.nid) {
    n = el('<div id="rmNote" role="status" data-notr style="position:fixed;left:12px;right:12px;top:calc(var(--sa-top,0px) + 10px);z-index:250;max-width:560px;margin:0 auto;display:flex;gap:10px;align-items:center;padding:10px 6px 10px 16px;border-radius:16px;background:var(--surface);color:var(--fg);border:1px solid var(--line);box-shadow:var(--shadow-lg);line-height:1.45"><span style="flex:1"></span><button type="button" style="min-width:44px;min-height:44px;background:none;border:0;color:var(--muted);font-size:18px">✕</button></div>');
    n.querySelector("span").textContent = msg; n.querySelector("button").setAttribute("aria-label", T("Close", "बंद करो"));
    n.querySelector("button").addEventListener("click", function () { n.remove(); try { localStorage.setItem("pulse_note", c.nid); } catch (e) {} }); document.body.appendChild(n);
  }
}
export function watchRemote(db, isOwner) { if (un) un(); un = onSnapshot(doc(db, "config", "app"), function (s) { paint(s.exists() ? s.data() : null, isOwner()); }, function () {}); }
export function stopRemote() { if (un) un(); un = null; ['rmWall', 'rmNote', 'rmCss'].forEach(function (k) { var x = $(k); if (x) x.remove(); }); }
