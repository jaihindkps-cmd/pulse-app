// Chat ke extra kaam jinka UI se seedha naata nahi: khoj, phone ke andar saaransh, edit/delete ki samay seema, gaayab hone wale message.
// Ye sab phone par chalta hai. Yahan se koi text kahin nahi bheja jaata.
export var EDIT_MS = 15 * 60000, UNSEND_MS = 48 * 3600000;
export var TIMERS = [[0, "Off", "बंद"], [86400, "24 hours", "24 घंटे"], [604800, "7 days", "7 दिन"], [7776000, "90 days", "90 दिन"]];
export function timerName(s, hi) { var t = TIMERS.filter(function (x) { return x[0] === s; })[0] || TIMERS[0]; return hi ? t[2] : t[1]; }
export function canEdit(m, now) { return !!(m.mine && m.id && !m.img && !m.aud && !m.del && !m.fn && !m.vo && !/^(📊|📅) /u.test(m.text || "") && now - m.at < EDIT_MS - 5000); }
export function canUnsend(m, now) { return !!(m.mine && m.id && !m.del && now - m.at < UNSEND_MS - 5000); }
function n(s) { return String(s || "").toLowerCase().normalize("NFC"); }
export function find(msgs, q) { q = n(q).trim(); return q.length < 2 ? [] : msgs.filter(function (m) { return m.text && !m.del && n(m.text).indexOf(q) >= 0; }); }
var PLAN = /(\b(aaj|kal|parso|subah|shaam|raat|dopahar|baje|monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|ravivar|tomorrow|tonight|today|weekend|milte|milenge|meet|meeting|call karte)\b|\d{1,2}[:.]\d{2}\s*(am|pm)?|\d{1,2}\s*(am|pm|baje|बजे)|आज|कल|परसों|सुबह|शाम|रात|दोपहर|बजे|मिलते|मिलेंगे|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार)/i;
var ASK = /\?|^(kya|kab|kahan|kaise|kaun|kyun|what|when|where|why|how|who|can you|will you|क्या|कब|कहाँ|कैसे|कौन|क्यों)(\s|$)/i;
// Saaransh: banaya hua kuch nahi, sirf asli message chunkar. Isliye galat baat nahi bana sakta.
export function summary(msgs, name, hi) {
  var T = function (e, h) { return hi ? h : e; }, a = msgs.filter(function (m) { return m.text && !m.del; }).slice(-100); if (a.length < 3) return T("There isn't enough here to summarise yet.", "अभी सारांश के लिए बातें कम हैं।");
  var cut = function (s) { s = String(s).replace(/\s+/g, " "); return s.length > 90 ? s.slice(0, 90) + "…" : s; }, who = function (m) { return m.mine ? T("You", "आप") : name; }, line = function (m) { return "• " + who(m) + ": " + cut(m.text); };
  var lastMine = -1; a.forEach(function (m, i) { if (m.mine) lastMine = i; });
  var ask = a.filter(function (m, i) { return !m.mine && i > lastMine && ASK.test(m.text.trim()); }).slice(-3), plan = a.filter(function (m) { return PLAN.test(m.text) && m.text.length > 6; }).slice(-4), mine = a.filter(function (m) { return m.mine; }).length, out = [];
  out.push(T("Last ", "पिछले ") + a.length + T(" messages: you ", " मैसेज: आप ") + mine + ", " + name + " " + (a.length - mine));
  if (ask.length) out.push("\n" + T("Waiting for your answer:", "इनका जवाब बाकी है:") + "\n" + ask.map(line).join("\n"));
  if (plan.length) out.push("\n" + T("Plans and times:", "तय बातें और समय:") + "\n" + plan.map(line).join("\n"));
  out.push("\n" + T("Most recent:", "सबसे नई बात:") + "\n" + a.slice(-3).map(line).join("\n"));
  return out.join("\n");
}
// Ek bina padhi chat ka nichod: kitne naye, kaun sa sawal baaki, kaun sa samay tay. Sirf asli message.
export function missed(msgs, name, hi) {
  var T = function (e, h) { return hi ? h : e; }, last = -1; msgs.forEach(function (m, i) { if (m.mine) last = i; }); var a = msgs.slice(last + 1).filter(function (m) { return m.text; }); if (!a.length) return "";
  var cut = function (s) { s = String(s).replace(/\s+/g, " "); return s.length > 90 ? s.slice(0, 90) + "…" : s; }, q = a.filter(function (m) { return ASK.test(m.text.trim()); }).slice(-2), p = a.filter(function (m) { return PLAN.test(m.text) && q.indexOf(m) < 0; }).slice(-2), o = [name + " · " + a.length + " " + T("new", "नए")];
  q.forEach(function (m) { o.push("❓ " + cut(m.text)); }); p.forEach(function (m) { o.push("🕒 " + cut(m.text)); }); if (o.length === 1) o.push("• " + cut(a[a.length - 1].text)); return o.join("\n");
}
