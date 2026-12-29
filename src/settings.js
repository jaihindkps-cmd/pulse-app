// Settings aur privacy: sab ek jagah. Har switch ke neeche saaf likha hai ki wo kya karta hai.
import { T, hi, el, $, page, sw, ls, row, menu } from "./v3ui.js";
import * as Lock from "./lock.js";
import * as Chat from "./chatui.js";
import * as Feed from "./feed.js";
export function openSettings(K) {
  var p = page(T("Settings and privacy", "सेटिंग्स और प्राइवेसी")), b = p.body, S = K.setting, sec = function (t) { var h = el('<div class="v3-sec"></div>'); h.textContent = t; b.appendChild(h); }, tog = function (k, l, d) { b.appendChild(sw(l, d, !!S(k), function (v) { S(k, v); })); };
  sec(T("Privacy", "प्राइवेसी"));
  tog("noRead", T("Hide that I read messages", "पढ़ा हुआ मत दिखाओ"), T("They won't see ✓✓ or your status views, and you won't see theirs.", "उन्हें ✓✓ और स्टेटस देखना नहीं दिखेगा, और तुम्हें उनका भी नहीं।"));
  tog("noTyping", T("Hide “typing…”", "“लिख रहे हैं…” मत दिखाओ"), "");
  tog("hideText", T("Hide message text in alerts", "अलर्ट में मैसेज मत दिखाओ"), T("Only the name shows on the screen.", "स्क्रीन पर सिर्फ़ नाम दिखेगा।"));
  var pin = sw(T("Lock with a PIN", "PIN से ताला"), T("Asked when you open Pulse, and after 1 minute away.", "Pulse खोलने पर और 1 मिनट बाहर रहने के बाद पूछेगा।"), Lock.hasPin(), function () { Lock.setPin(function () { var n = pin.querySelector("button"); n.classList.toggle("on", Lock.hasPin()); n.setAttribute("aria-checked", Lock.hasPin()); }); }); pin.id = "setPin"; b.appendChild(pin);
  sec(T("Peace of mind", "सुकून"));
  tog("quiet", T("Quiet nights", "शांत रातें"), T("No message alerts from 10 pm to 7 am. Calls still ring.", "रात 10 से सुबह 7 तक मैसेज अलर्ट नहीं। कॉल बजेगी।"));
  var lim = function () { return +S("limit") || 0; }, r = row("🌿", "", function () { menu(T("Remind me after", "इतने समय बाद याद दिलाओ"), [0, 30, 60, 120].map(function (m) { return [lim() === m ? "✓" : "", m ? m + " " + T("minutes a day", "मिनट रोज़") : T("Off", "बंद"), function () { S("limit", m); paint(); }]; })); }), paint = function () { r.lastChild.textContent = T("Daily time reminder: ", "रोज़ के समय की याद: ") + (lim() ? lim() + T(" min", " मिनट") : T("off", "बंद")) + " · " + T("today ", "आज ") + Lock.usage().m + T(" min", " मिनट"); }; paint(); b.appendChild(r);
  var lite = false; try { lite = localStorage.pulse_lite === "1"; } catch (e) {}
  b.appendChild(sw(T("Light mode for slow phones", "धीमे फ़ोन के लिए हल्का रूप"), T("Less blur and motion.", "कम धुंधलापन और हलचल।"), lite || document.documentElement.classList.contains("lite"), function (v) { try { localStorage.pulse_lite = v ? "1" : "0"; } catch (e) {} document.documentElement.classList.toggle("lite", v); }));
  sec(T("People and messages", "लोग और मैसेज"));
  b.appendChild(row("⭐", T("Starred messages", "स्टार किए मैसेज"), function () { Chat.starList(); }));
  b.appendChild(row("🔇", T("People I muted in the feed", "फ़ीड में म्यूट किए लोग"), function () { var m = Feed.mutedPeople(), k = Object.keys(m); if (!k.length) { K.toast(T("No one is muted", "कोई म्यूट नहीं है")); return; } menu(T("Tap to unmute", "हटाने के लिए दबाओ"), k.map(function (id) { return ["🔈", m[id], function () { Feed.unmute(id); }]; })); }));
  b.appendChild(row("🚫", T("Blocked people", "ब्लॉक किए लोग"), function () { p.close(); $("blockedBtn").click(); }));
  sec(T("Your data", "तुम्हारा डेटा"));
  b.appendChild(row("🔑", T("Chat backup", "चैट बैकअप"), function () { p.close(); $("keyBakBtn").click(); }));
  b.appendChild(row("⬇️", T("Download my data", "मेरा डेटा डाउनलोड करो"), function () { $("pxExport") && $("pxExport").click(); }));
  b.appendChild(row("🛡", T("How Pulse protects you", "Pulse तुम्हें कैसे बचाता है"), function () { window.open("security.html", "_blank"); }));
}
