// Naye hisson ka saanjha dhaancha: neeche se khulne wali patti (sheet) aur poora panna (page). Back button dono ko band karta hai.
import { getLang } from "./i18n.js";
import * as Fmt from "./fmt.js";
export function hi() { return getLang() !== "en"; }
export function T(e, h) { return hi() ? h : e; }
export function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
export function $(id) { return document.getElementById(id); }
var host = function () { return document.querySelector(".app") || document.body; };
export function sheet(title, cls) {
  document.querySelectorAll(".v3-sheet").forEach(function (x) { x.remove(); });
  var was = document.activeElement, s = el('<div class="v3-sheet ' + (cls || "") + '" role="dialog" aria-modal="true" data-notr><div class="v3-card"><div class="v3-h"><b></b><button type="button" class="v3-x" aria-label="' + T("Close", "बंद करो") + '">✕</button></div><div class="v3-b"></div></div></div>');
  s.querySelector("b").textContent = title; s.setAttribute("aria-label", title);
  s.close = function () { if (s.onclose) s.onclose(); s.remove(); try { was && was.focus({ preventScroll: true }); } catch (e) {} };
  s.querySelector(".v3-x").addEventListener("click", s.close); s.addEventListener("click", function (e) { if (e.target === s) s.close(); });
  s.addEventListener("keydown", function (e) { if (e.key === "Escape") s.close(); });
  s.body = s.querySelector(".v3-b"); host().appendChild(s); return s;
}
export function page(title) {
  var p = el('<section class="v3-page" data-notr><header><button type="button" class="v3-back" aria-label="' + T("Back", "वापस") + '">‹</button><h2></h2></header><div class="v3-pb"></div></section>');
  p.querySelector("h2").textContent = title; p.close = function () { if (p.onclose) p.onclose(); p.remove(); }; p.querySelector(".v3-back").addEventListener("click", function () { p.close(); }); p.body = p.querySelector(".v3-pb"); host().appendChild(p); return p;
}
export function row(icon, label, f, cls) { var b = el('<button type="button" class="v3-row ' + (cls || "") + '"><i></i><span></span></button>'); b.firstChild.textContent = icon; b.lastChild.textContent = label; b.addEventListener("click", f); return b; }
export function menu(title, items) { var s = sheet(title); items.filter(Boolean).forEach(function (i) { s.body.appendChild(row(i[0], i[1], function () { s.close(); i[2](); }, i[3])); }); return s; }
export function ask(title, text, yes, f) { var s = sheet(title), p = el("<p></p>"), b = el('<button type="button" class="btn-grad v3-wide"></button>'); p.textContent = text; b.textContent = yes; b.addEventListener("click", function () { s.close(); f(); }); s.body.append(p, b); return s; }
export function sw(label, desc, on, f) { var r = el('<div class="v3-sw"><span><b></b><small></small></span><button type="button" class="toggle" role="switch"></button></div>'), b = r.querySelector("button"); r.querySelector("b").textContent = label; r.querySelector("small").textContent = desc || ""; var set = function () { b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }; b.setAttribute("aria-label", label); set(); b.addEventListener("click", function () { on = !on; set(); f(on); }); return r; }
export function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }

// Kisi bhi link par tap: pehle pata aur khatra dikhao, tab kholo. Chhupa text (spoiler) tap se khulta hai.
document.addEventListener("click", function (e) {
  var sp = e.target.closest && e.target.closest(".spoil"); if (sp) { sp.classList.toggle("open"); e.stopPropagation(); return; }
  var a = e.target.closest && e.target.closest("a.lnk"); if (!a) return; e.preventDefault(); e.stopPropagation();
  var x = Fmt.linkRisk(a.getAttribute("href")), s = sheet(x.risk.length ? T("⚠️ Be careful with this link", "⚠️ यह लिंक संभलकर खोलो") : T("Open this link?", "यह लिंक खोलें?")), h = el('<p class="v3-host"></p>'); h.textContent = x.host; s.body.appendChild(h);
  x.risk.forEach(function (k) { var p = el("<p></p>"); p.textContent = "• " + Fmt.RISK[k][hi() ? 1 : 0]; s.body.appendChild(p); });
  if (x.risk.length) { var w = el("<p></p>"); w.textContent = T("Never enter an OTP, PIN, password or card number there.", "वहाँ OTP, PIN, पासवर्ड या कार्ड नंबर कभी मत डालो।"); s.body.appendChild(w); }
  var go = el('<a class="btn-' + (x.risk.length ? "outline" : "grad") + ' v3-wide" target="_blank" rel="noopener noreferrer nofollow"></a>'); go.href = a.getAttribute("href"); go.textContent = x.risk.length ? T("Open anyway", "फिर भी खोलो") : T("Open", "खोलो"); go.addEventListener("click", function () { setTimeout(s.close, 50); }); s.body.appendChild(go);
}, true);
