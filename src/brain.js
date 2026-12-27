// Saathi ka apna (internal) dimaag. Sab kuch phone ke andar chalta hai: koi API key nahi, koi server nahi.
//   before(q, ctx) -> jo kaam app ke data se pakka ho sakta hai (hisaab, tareekh, mere message, jobs, app madad). Cloud AI se PEHLE.
//   after(q, ctx)  -> cloud AI na mile tab: baatcheet, aur jaankari ke liye Wikipedia (source ke saath). Andaaza kabhi nahi.
// Jawab: { text, acts: [{label, run}], priv }. priv = true matlab chat ka andar ka text hai: na Firestore me save, na cloud AI ko.
import { KB } from "./kb.js";

var DEV = /[ऀ-ॿ]/;
function has(re, s) { return re.test(s); }
export function norm(s) { return String(s || "").toLowerCase().normalize("NFC").replace(/[?!.,;:"'()\[\]{}|।“”‘’…]/g, " ").replace(/\s+/g, " ").trim(); }
var STOP = {}; ("the a an is are was were to of in on for and or me my i you your do does did how what can it this that with from please pls tell about " +
  "ka ki ke ko se me mein main mai mera meri mere hai hain ho hu hoon tha thi kya kaise kese kaun kab kahan kyun kyu aur ya par pe batao bata btao bataye bataiye karo kare karna kar chahiye mujhe muje apna apni hota hoti wala wali ek yeh ye wo woh toh bhi nahi nhi jo sab kuch app pulse saathi " +
  "का की के को से में मैं मेरा मेरी मेरे है हैं हो हूँ था थी क्या कैसे कौन कब कहाँ क्यों और या पर बताओ बताइए करो करें करना कर चाहिए मुझे अपना अपनी होता होती वाला वाली एक यह ये वो वह तो भी नहीं जो सब कुछ ऐप साथी").split(" ").forEach(function (w) { STOP[w] = 1; });
export function toks(s) { return norm(s).split(" ").filter(function (w) { return w && !STOP[w]; }); }

// ---------------------------------------------------------------- hisaab
// Chhota parser: eval ka istemal nahi (suraksha).
export function calc(src) {
  var s = String(src).replace(/[×✕]/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, "").replace(/\s+/g, ""), i = 0;
  if (!s || !/^[\d.+\-*/^%()x]+$/i.test(s)) return null; s = s.replace(/x/gi, "*");
  var pm = /^(\d+\.?\d*)([+-])(\d+\.?\d*)%$/.exec(s); if (pm) return pm[1] * (1 + (pm[2] === "+" ? 1 : -1) * pm[3] / 100); // calculator jaisa: 100-20% = 80
  function num() {
    if (s[i] === "(") { i++; var v = sum(); if (s[i] !== ")") throw 0; i++; return pct(v); }
    if (s[i] === "-") { i++; return -pow(); } if (s[i] === "+") { i++; return pow(); }
    var m = /^\d*\.?\d+/.exec(s.slice(i)) || /^\d+\.?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return pct(parseFloat(m[0]));
  }
  function pct(v) { if (s[i] === "%" && !/[\d(]/.test(s[i + 1] || "")) { i++; return v / 100; } return v; }
  function pow() { var b = num(); if (s[i] === "^") { i++; return Math.pow(b, pow()); } return b; }
  function mul() { var v = pow(); while (s[i] === "*" || s[i] === "/" || s[i] === "%") { var o = s[i++], r = pow(); if (o !== "*" && r === 0) throw 0; v = o === "*" ? v * r : o === "/" ? v / r : v % r; } return v; }
  function sum() { var v = mul(); while (s[i] === "+" || s[i] === "-") { var o = s[i++], r = mul(); v = o === "+" ? v + r : v - r; } return v; }
  try { var out = sum(); return i === s.length && isFinite(out) ? out : null; } catch (e) { return null; }
}
export function nice(n) { var r = Math.round(n * 1e6) / 1e6; return r.toLocaleString("en-IN", { maximumFractionDigits: 6 }); }
function digits(s) { return String(s).replace(/[०-९]/g, function (c) { return "०१२३४५६७८९".indexOf(c); }); }
function scale(n, u) { u = (u || "").toLowerCase(); return n * (/^(lakh|lac|लाख)/.test(u) ? 1e5 : /^(crore|cr|करोड़|करोड़)/.test(u) ? 1e7 : /^(hazar|hazaar|thousand|k|हज़ार|हजार)/.test(u) ? 1e3 : 1); }
var UNIT = "(lakhs?|lacs?|crores?|cr|hazaa?r|thousand|k|लाख|करोड़|करोड़|हज़ार|हजार)?";
function money(q, T) {
  var s = digits(q).toLowerCase().replace(/,/g, ""), m;
  if (/\bemi\b|ईएमआई|kist|किस्त/.test(s)) {
    var rate = /(\d+(?:\.\d+)?)\s*(?:%|percent|pratishat|प्रतिशत|फीसदी)/.exec(s), yrs = /(\d+(?:\.\d+)?)\s*(?:years?|yrs?|saal|sal|साल|वर्ष)/.exec(s), mon = /(\d+)\s*(?:months?|mahin[ae]|mah|महीन[ेा]|माह)/.exec(s);
    var rest = s.replace(rate ? rate[0] : "\u0000", " ").replace(yrs ? yrs[0] : "\u0000", " ").replace(mon ? mon[0] : "\u0000", " "), am = new RegExp("(\\d+(?:\\.\\d+)?)\\s*" + UNIT).exec(rest);
    if (rate && (yrs || mon) && am) {
      var P = scale(+am[1], am[2]), r = +rate[1] / 1200, n = Math.round((yrs ? +yrs[1] * 12 : 0) + (mon ? +mon[1] : 0)); if (!(P > 0 && n > 0 && n <= 600)) return null;
      var e = r ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n;
      return T("Monthly EMI: about ₹", "हर महीने की EMI: लगभग ₹") + nice(Math.round(e)) + "\n" + T("Total you pay: ₹", "कुल भुगतान: ₹") + nice(Math.round(e * n)) + "\n" + T("Of this, interest: ₹", "इसमें ब्याज: ₹") + nice(Math.round(e * n - P)) + "\n" + T("(Loan ₹", "(लोन ₹") + nice(P) + ", " + rate[1] + "%, " + n + T(" months. Banks may add fees.)", " महीने। बैंक फ़ीस अलग हो सकती है।)");
    }
    return T("For EMI, tell me three things: loan amount, yearly interest % and time. Example: EMI 5 lakh 9% 5 years", "EMI के लिए तीन चीज़ें बताओ: लोन की रकम, सालाना ब्याज % और समय। जैसे: EMI 5 लाख 9% 5 साल");
  }
  m = new RegExp("(\\d+(?:\\.\\d+)?)\\s*(?:%|percent|pratishat|प्रतिशत|फीसदी)\\s*(?:of|ka|का)?\\s*(\\d+(?:\\.\\d+)?)\\s*" + UNIT).exec(s);
  if (m) { var b = scale(+m[2], m[3]); return m[1] + "% × " + nice(b) + " = " + nice(b * m[1] / 100); }
  m = new RegExp("(\\d+(?:\\.\\d+)?)\\s*" + UNIT + "\\s*(?:ka|का|par|pe|पर|on)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:%|percent|pratishat|प्रतिशत|फीसदी)").exec(s);
  if (m) { var c = scale(+m[1], m[2]); return m[3] + "% × " + nice(c) + " = " + nice(c * m[3] / 100); }
  return null;
}
var CONV = [[/(km|kilomet\w*|किलोमीटर|किमी)/, /(miles?|मील)/, 0.621371, "km", "miles"], [/(kg|kilo\w*|किलो\w*)/, /(pounds?|lbs?|पाउंड)/, 2.204623, "kg", "lb"], [/(inch\w*|इंच)/, /(cm|centimet\w*|सेमी)/, 2.54, "inch", "cm"], [/(feet|foot|ft|फुट|फीट)/, /(met(?:er|re)s?|मीटर)/, 0.3048, "ft", "m"], [/(acres?|एकड़|एकड़)/, /(hectares?|हेक्टेयर)/, 0.404686, "acre", "hectare"]];
function convert(q) {
  var s = digits(q).toLowerCase(), n = /-?\d+(?:\.\d+)?/.exec(s); if (!n) return null; n = +n[0];
  if (/(celsius|°\s*c|सेल्सियस)/.test(s) && /(fahrenheit|°\s*f|फ़ारेनहाइट|फारेनहाइट)/.test(s)) { var cFirst = s.search(/celsius|°\s*c|सेल्सियस/) < s.search(/fahrenheit|°\s*f|फ़ारेनहाइट|फारेनहाइट/); return cFirst ? n + "°C = " + nice(n * 9 / 5 + 32) + "°F" : n + "°F = " + nice(Math.round((n - 32) * 500 / 9) / 100) + "°C"; }
  for (var i = 0; i < CONV.length; i++) { var c = CONV[i], a = s.search(c[0]), b = s.search(c[1]); if (a >= 0 && b >= 0 && a !== b) return a < b ? n + " " + c[3] + " = " + nice(Math.round(n * c[2] * 1e4) / 1e4) + " " + c[4] : n + " " + c[4] + " = " + nice(Math.round(n / c[2] * 1e4) / 1e4) + " " + c[3]; }
  return null;
}
// ---------------------------------------------------------------- tareekh
var MON = [["jan", "जनवरी"], ["feb", "फ़रवरी", "फरवरी"], ["mar", "मार्च"], ["apr", "अप्रैल"], ["may", "मई"], ["jun", "जून"], ["jul", "जुलाई"], ["aug", "अगस्त"], ["sep", "सितंबर", "सितम्बर"], ["oct", "अक्टूबर"], ["nov", "नवंबर", "नवम्बर"], ["dec", "दिसंबर", "दिसम्बर"]];
export function dateIn(q) {
  var s = digits(q).toLowerCase(), m = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(s); if (m) return mk(+m[1], +m[2] - 1, +m[3]);
  for (var i = 0; i < 12; i++) for (var j = 0; j < MON[i].length; j++) {
    var k = MON[i][j], at = s.search(DEV.test(k) ? new RegExp(k) : new RegExp("\\b" + k + "[a-z]*\\b")); if (at < 0) continue;
    var d = /(\d{1,2})(?:st|nd|rd|th)?\s*$/.exec(s.slice(0, at)) || /^\S+\s+(\d{1,2})(?!\d)/.exec(s.slice(at)); if (!d) continue;
    var y = /\b(19|20)\d{2}\b/.exec(s); return mk(+d[1], i, y ? +y[0] : null);
  }
  return null;
  function mk(d, mo, y) { if (d < 1 || d > 31 || mo < 0 || mo > 11) return null; var t = new Date(y || 2000, mo, d); return t.getDate() === d ? { d: d, m: mo, y: y } : null; }
}
function dates(q, ctx, T) {
  var l = norm(q), now = ctx.now ? ctx.now() : new Date(), loc = ctx.hi ? "hi-IN" : "en-IN", today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var x = dateIn(q);
  if (x && has(/(kitne din|kitna din|days? (left|until|to)|how many days|baaki|bache|कितने दिन|बाकी|बाक़ी|बचे)/, l)) {
    var t = new Date(x.y || now.getFullYear(), x.m, x.d); if (!x.y && t < today) t = new Date(now.getFullYear() + 1, x.m, x.d);
    var n = Math.round((t - today) / 864e5), nm = t.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return n === 0 ? T("That is today! ", "वह आज ही है! ") + nm : n > 0 ? n + T(" days left until ", " दिन बाकी हैं: ") + nm : Math.abs(n) + T(" days ago: ", " दिन पहले था: ") + nm;
  }
  if (x && x.y && has(/(age|umar|umra|umr|kitne saal|उम्र|आयु|born|janm|जन्म)/, l)) {
    var b = new Date(x.y, x.m, x.d); if (b > today) return null; var yr = now.getFullYear() - x.y, mo = now.getMonth() - x.m, dy = now.getDate() - x.d; if (dy < 0) { mo--; dy += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); } if (mo < 0) { yr--; mo += 12; }
    return T("Age: ", "उम्र: ") + yr + T(" years, ", " साल, ") + mo + T(" months, ", " महीने, ") + dy + T(" days", " दिन");
  }
  if (x && x.y && has(/(which day|what day|kaun sa din|konsa din|kaunsa din|कौन सा दिन|कौनसा दिन)/, l)) return new Date(x.y, x.m, x.d).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (has(/(what time|time kya|kya time|time (ho|hua)|kitne baje|samay kya|current time|टाइम क्या|क्या टाइम|समय क्या|कितने बजे)/, l) && toks(l).length <= 4) return T("It's ", "अभी समय है ") + now.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
  if (has(/((aaj|today|आज).*(date|din|day|tareekh|tarikh|तारीख|तारीख़|दिन)|(date|day) today|what('s| is) the date|kaun ?sa din hai)/, l) && toks(l).length <= 5 && !has(/(kaisa|कैसा|plan)/, l)) return T("Today is ", "आज है ") + now.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return null;
}
// ---------------------------------------------------------------- naam milao (Devanagari aur Roman dono)
var VY = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऋ": "ri", "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ृ": "ri", "ं": "n", "ँ": "n", "ः": "", "्": "", "़": "" };
var CN = { "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "f", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h" };
// Sirf vyanjan ka dhaancha: "राहुल" aur "Rahul" dono -> "rhl"
export function skel(s) { var o = ""; norm(s).split("").forEach(function (c) { o += CN[c] !== undefined ? CN[c] : VY[c] !== undefined ? VY[c] : c; }); return o.replace(/ph/g, "f").replace(/w/g, "v").replace(/z/g, "j").replace(/[aeiou]/g, "").replace(/(.)\1+/g, "$1"); }
function whoIn(q, list) {
  var w = norm(q).split(" ").filter(function (x) { return !STOP[x] && x.length > 1; }), best = null;
  list.forEach(function (c) { var f = norm(c.name).split(" ")[0]; if (!f || f === "") return; w.forEach(function (x) { if (x === f || (skel(x).length >= 2 && skel(x) === skel(f))) { if (!best || x === f) best = c; } }); });
  return best;
}
function clip(s, n) { s = String(s || "").replace(/\s+/g, " "); return s.length > n ? s.slice(0, n) + "…" : s; }

// ---------------------------------------------------------------- app ka data
function chats(q, ctx, T) {
  var l = norm(q), list = ctx.matches();
  if (has(/(unread|new messages?|kis ?ne message|kisne msg|naye? (message|msg)|koi (message|msg)|नए? (मैसेज|संदेश)|किसने मैसेज|कोई मैसेज|अनरीड)/, l)) {
    var u = list.filter(function (c) { return c.unread; });
    if (!u.length) return { text: T("No unread messages. You're all caught up ✅", "कोई नया मैसेज नहीं। सब पढ़ लिए ✅") };
    return { priv: true, text: u.length + T(" unread chat(s):", " चैट में नए मैसेज:") + "\n" + u.slice(0, 8).map(function (c) { return "• " + c.name + ": " + clip(c.last, 70); }).join("\n"), acts: u.slice(0, 3).map(function (c) { return { label: "💬 " + c.name, run: function () { ctx.openChat(c); } }; }) };
  }
  var c = whoIn(q, list), wants = has(/(kya (kaha|kha|bola|likha|bheja|baat)|said|say|last message|aakhri|akhri|baat hui|baat hua|क्या (कहा|बोला|लिखा|भेजा|बात)|आख़?िरी|बात हुई|chat (dikhao|kholo)|message (dikhao|kholo)|open chat|se baat|से बात)/, l);
  if (c && wants) {
    if (has(/(kholo|open|खोलो)/, l)) return { text: T("Opening your chat with ", "चैट खोल रहा हूँ: ") + c.name, go: function () { ctx.openChat(c); } };
    return ctx.messages(c.mid).then(function (m) {
      m = m.filter(function (x) { return x.text; }).slice(-6);
      return { priv: true, text: m.length ? T("Last messages with ", "आख़िरी बातें: ") + c.name + "\n" + m.map(function (x) { return "• " + (x.mine ? T("You", "आप") : c.name) + ": " + clip(x.text, 90); }).join("\n") : T("No messages with ", "अभी कोई मैसेज नहीं: ") + c.name, acts: [{ label: "💬 " + T("Open chat", "चैट खोलो"), run: function () { ctx.openChat(c); } }] };
    });
  }
  var f = /(?:chats?|messages?|msgs?|चैट|मैसेज|संदेश)\s*(?:me|mein|में|main)?\s*(?:search|dhoondo|dhundo|dhundho|find|khojo|ढूँढो|ढूंढो|खोजो)\s+(.+)/i.exec(q) || /(?:search|find|dhoondo|dhundo|khojo|ढूँढो|ढूंढो|खोजो)\s+(.+?)\s+(?:in|from)\s+(?:my\s+)?(?:chats?|messages?)/i.exec(q) || /(.+?)\s+(?:chats?|messages?|चैट|मैसेज)\s*(?:me|mein|में)\s*(?:search|dhoondo|dhundo|dhundho|find|khojo|ढूँढो|ढूंढो|खोजो)/i.exec(q);
  if (f) {
    var k = norm(f[1]); if (k.length < 2) return null;
    return Promise.all(list.slice(0, 15).map(function (c) { return ctx.messages(c.mid).then(function (m) { return m.filter(function (x) { return x.text && norm(x.text).indexOf(k) >= 0; }).map(function (x) { return { c: c, x: x }; }); }).catch(function () { return []; }); })).then(function (r) {
      var hit = [].concat.apply([], r).sort(function (a, b) { return b.x.at - a.x.at; }).slice(0, 8);
      if (!hit.length) return { text: T("I found no message with ", "यह किसी मैसेज में नहीं मिला: ") + "“" + k + "”" };
      return { priv: true, text: hit.length + T(" message(s) with ", " मैसेज मिले: ") + "“" + k + "”\n" + hit.map(function (h) { return "• " + h.c.name + (h.x.mine ? T(" (you)", " (आप)") : "") + ": " + clip(h.x.text, 90); }).join("\n"), acts: [{ label: "💬 " + hit[0].c.name, run: function () { ctx.openChat(hit[0].c); } }] };
    });
  }
  return null;
}
function jobs(q, ctx, T) {
  var l = norm(q); if (!has(/(\bjobs?\b|naukri|nokri|vacanc|नौकरी|जॉब|वैकेंसी)/, l) || !has(/(dhund|dhoond|find|show|dikha|search|chahiye|list|koi|any|available|latest|nay[ei]|mere liye|for me|ढूँढ|ढूंढ|दिखा|चाहिए|कोई|नई|मेरे लिए| in | me | mein )/, " " + l + " ")) return null;
  return ctx.jobs().then(function (all) {
    var w = toks(q).filter(function (x) { return !/^(jobs?|naukri|nokri|vacanc\w*|नौकरी|जॉब|वैकेंसी|dhund\w*|dhoond\w*|find|show|dikha\w*|search|list|koi|any|available|latest|nay[ei]|liye|for|ढूँढो|ढूंढो|दिखाओ|कोई|नई|लिए)$/.test(x); });
    var mine = toks([ctx.me.skills, ctx.me.city, ctx.me.prefCity, ctx.me.field, ctx.me.work].join(" "));
    var sc = all.filter(function (j) { return j.status !== "closed"; }).map(function (j) { var h = norm([j.title, j.company, j.city, j.skills, j.field, j.type].join(" ")), n = 0; w.forEach(function (x) { if (h.indexOf(x) >= 0) n += 3; }); if (!w.length) mine.forEach(function (x) { if (x.length > 2 && h.indexOf(x) >= 0) n += 1; }); return { j: j, n: n }; });
    var hit = (w.length ? sc.filter(function (x) { return x.n > 0; }) : sc).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    var act = [{ label: "💼 " + T("Open Jobs", "जॉब्स खोलो"), run: function () { ctx.tab("jobs"); } }];
    if (!hit.length) return { text: w.length ? T("No open job on Pulse matches: ", "Pulse पर अभी इससे मिलती नौकरी नहीं है: ") + w.join(" ") : T("There are no open jobs on Pulse right now.", "Pulse पर अभी कोई खुली नौकरी नहीं है।") };
    return { text: T("Jobs on Pulse:", "Pulse पर नौकरियाँ:") + "\n" + hit.map(function (x) { var j = x.j; return "• " + clip(j.title, 60) + (j.company ? " · " + clip(j.company, 40) : "") + (j.city ? " · " + clip(j.city, 30) : "") + (j.salary ? " · " + clip(j.salary, 30) : ""); }).join("\n") + "\n" + T("Never pay money to get a job.", "नौकरी के लिए कभी पैसे मत दो।"), acts: act };
  });
}
function profile(q, ctx, T) {
  var l = norm(q); if (!has(/(profile|प्रोफ़ाइल|प्रोफाइल|bio|बायो)/, l) || !has(/(improve|better|behtar|accha|achha|tips?|complete|poor[ai]|sudhar|कैसी|बेहतर|अच्छ|सुधार|पूर[ाी]|kaisi|strong|review)/, l)) return null;
  var m = ctx.me, need = [];
  if (!m.photo) need.push(T("Add a clear face photo", "साफ़ चेहरे वाली फ़ोटो लगाओ"));
  if (!m.about || m.about.length < 40) need.push(T("Write 2-3 lines about yourself: what you do, what you enjoy, what you're looking for", "अपने बारे में 2-3 लाइन लिखो: क्या करते हो, क्या पसंद है, किसकी तलाश है"));
  if (!m.work) need.push(T("Add your work", "अपना काम लिखो")); if (!m.city) need.push(T("Add your city", "अपना शहर लिखो"));
  if (String(m.interests || "").split(",").filter(Boolean).length < 3) need.push(T("Pick at least 3 interests", "कम से कम 3 रुचियाँ चुनो")); if (!m.verified) need.push(T("Verify your identity for the ✔️ badge", "✔️ बैज के लिए पहचान वेरिफ़ाई करो"));
  return { text: need.length ? T("Your profile gets better with these:", "प्रोफ़ाइल इनसे बेहतर होगी:") + "\n" + need.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") : T("Your profile is complete. Nice work ✅", "तुम्हारी प्रोफ़ाइल पूरी है। बढ़िया ✅"), acts: need.length ? [{ label: "✏️ " + T("Edit profile", "प्रोफ़ाइल बदलो"), run: function () { ctx.tab("profile"); } }] : [] };
}
var TABS = [["feed", /\b(feed|home)\b|फ़?ीड|होम/], ["discover", /\b(discover|swipe)\b|डिस्कवर|स्वाइप/], ["jobs", /\b(jobs?|naukri)\b|जॉब|नौकरी/], ["nearby", /\b(nearby|aas ?paas)\b|आसपास/], ["studio", /\b(studio|gaana|gana|song)\b|स्टूडियो|गाना/], ["chats", /\b(chats?|messages?)\b|चैट|मैसेज/], ["profile", /\b(profile|settings?)\b|प्रोफ़?ाइल|सेटिंग/]];
function openTab(q, ctx, T) { var l = norm(q); if (!has(/^(open|go to|show me the)\s|(kholo|khol do|खोलो|खोल दो)$/, l) || l.split(" ").length > 5) return null; for (var i = 0; i < TABS.length; i++) if (TABS[i][1].test(l)) { var t = TABS[i][0]; return { text: T("Opening it ✅", "खोल रहा हूँ ✅"), go: function () { ctx.tab(t); } }; } return null; }

// ---------------------------------------------------------------- app madad (knowledge base)
export function help(q, min) {
  var w = toks(q), raw = norm(q), best = null; if (!w.length) return null;
  KB.forEach(function (k) {
    var n = 0; k.k.forEach(function (x) { if (x.indexOf(" ") > 0 ? raw.indexOf(x) >= 0 : w.indexOf(x) >= 0) n += x.indexOf(" ") > 0 ? 3 : 1.5; });
    if (n && (!best || n > best.n)) best = { n: n, k: k };
  });
  return best && best.n >= (min || 3) ? best.k : null;
}

// ---------------------------------------------------------------- roz ke likhne ke namune
function drafts(q, T) {
  var l = norm(q);
  if (has(/(leave application|chutti ki application|chhutti ka application|छुट्टी (की|का) (एप्लीकेशन|आवेदन|प्रार्थना))/, l)) return T("Subject: Request for leave\n\nRespected Sir/Madam,\n\nI need leave from [date] to [date] because of [reason]. I will finish urgent work before I go, and [name] can be contacted while I am away.\n\nKindly approve my leave.\n\nRegards,\n[Your name]", "विषय: छुट्टी के लिए आवेदन\n\nआदरणीय महोदय/महोदया,\n\nमुझे [कारण] की वजह से [तारीख] से [तारीख] तक छुट्टी चाहिए। ज़रूरी काम मैं जाने से पहले पूरा कर दूँगा/दूँगी, और मेरी अनुपस्थिति में [नाम] से संपर्क किया जा सकता है।\n\nकृपया छुट्टी स्वीकार करें।\n\nधन्यवाद,\n[आपका नाम]");
  if (has(/(birthday|janamdin|janmdin|जन्मदिन)/, l) && has(/(wish|message|msg|likh|लिख|शुभकामना|badhai|बधाई)/, l)) return T("Happy birthday! 🎂 I hope this year brings you good health, calm days and people who make you laugh. Enjoy your day!", "जन्मदिन की बहुत-बहुत शुभकामनाएँ! 🎂 यह साल तुम्हें अच्छी सेहत, सुकून और खूब हँसी दे। आज का दिन खुलकर मनाओ!");
  if (has(/(first message|pehla message|pehla msg|ice ?breaker|kya likhu|kya bheju|baat kaise shuru|पहला मैसेज|क्या लिखूँ|बात कैसे शुरू)/, l)) return T("Good first messages are about them, short, and end with a question:\n1. “I saw you like [interest]. What got you into it?”\n2. “What's the best thing that happened this week?”\n3. “Tea or coffee, and where's the best one in your city?”", "अच्छा पहला मैसेज छोटा होता है, सामने वाले के बारे में होता है और सवाल पर खत्म होता है:\n1. “देखा तुम्हें [रुचि] पसंद है। इसकी शुरुआत कैसे हुई?”\n2. “इस हफ़्ते सबसे अच्छी बात क्या हुई?”\n3. “चाय या कॉफ़ी? और तुम्हारे शहर में सबसे अच्छी कहाँ मिलती है?”");
  return null;
}

// Cloud AI se pehle. Sirf pakka jawab; warna null.
export function before(q, ctx) {
  var T = function (e, h) { return ctx.hi ? h : e; }, s = digits(String(q || "").trim());
  var c = s.replace(/(=|\?|kitna( hota)?( hai)?|kitne|होता है|कितना|calculate|solve|what is|what's)/gi, "").trim();
  var v = /\d\s*[+\-*\/x×÷^%]\s*[\d(]/i.test(c) ? calc(c) : null, r;
  if (v != null && !/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(c)) return Promise.resolve({ text: c + " = " + nice(v) });
  if ((r = money(q, T) || convert(q) || dates(q, ctx, T))) return Promise.resolve({ text: r });
  if ((r = openTab(q, ctx, T))) return Promise.resolve(r);
  if ((r = chats(q, ctx, T) || profile(q, ctx, T) || jobs(q, ctx, T))) return Promise.resolve(r);
  if ((r = drafts(q, T)) && !ctx.cloud) return Promise.resolve({ text: r });
  var k = help(q); if (k) return Promise.resolve({ text: T(k.en, k.hi), acts: k.tab ? [{ label: "➡️ " + T("Take me there", "वहाँ ले चलो"), run: function () { ctx.tab(k.tab); } }] : [] });
  return Promise.resolve(null);
}
// @saathi: doosre log bhi dekh rahe hote hain, isliye niji data wale kaam yahan band.
export function shared(q, ctx) {
  var T = function (e, h) { return ctx.hi ? h : e; }, c = digits(String(q)).replace(/[=?]/g, "").trim(), v = /\d\s*[+\-*\/x×÷^%]\s*[\d(]/i.test(c) ? calc(c) : null;
  return v != null ? c + " = " + nice(v) : money(q, T) || convert(q) || dates(q, ctx, T) || null;
}

// ---------------------------------------------------------------- Wikipedia (key ke bina, source ke saath)
export function subject(q) {
  var s = String(q || "").replace(/[?।!]/g, " ").replace(/\s+/g, " ").trim(), m;
  if ((m = /^(?:who|what|where)\s+(?:is|are|was|were)\s+(?:the\s+|a\s+|an\s+)?(.+)$/i.exec(s)) || (m = /^(?:tell me about|explain|define|meaning of|history of)\s+(.+)$/i.exec(s))) return m[1].trim();
  if ((m = /^(.+?)\s+(?:kaun|kon|kya|kahan|kaha)\s+(?:hai|hain|tha|the|thi|hota hai|hoti hai|hote hain|h)$/i.exec(s)) || (m = /^(.+?)\s+(?:ke baare me|ke baare mein|ke bare me|ke bare mein|kise kehte hain|kise kahte hai|ka matlab|ka itihas)(?:\s.*)?$/i.exec(s))) return m[1].trim();
  if ((m = /^(.+?)\s+(?:कौन|क्या|कहाँ|कहां)\s+(?:है|हैं|था|थे|थी|होता है|होती है|होते हैं)$/.exec(s)) || (m = /^(.+?)\s+(?:के बारे में|किसे कहते हैं|का मतलब|का इतिहास)(?:\s.*)?$/.exec(s))) return m[1].trim();
  return null;
}
function wikiOne(lang, t, f) {
  var u = "https://" + lang + ".wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&gsrsearch=" + encodeURIComponent(t) + "&prop=extracts|info|pageprops&ppprop=disambiguation&inprop=url&exintro=1&explaintext=1&exchars=700&redirects=1";
  return f(u).then(function (r) { return r.json(); }).then(function (j) {
    var p = j && j.query && j.query.pages, k = p && Object.keys(p)[0], x = k && p[k]; if (!x || !x.extract || x.extract.length < 60 || (x.pageprops && "disambiguation" in x.pageprops)) return null;
    // Sirf tab jab title sach me wahi ho jo poocha gaya: milta-julta galat lekh dikhane se behtar "pata nahi".
    var a = toks(t), b = norm(x.title), ok = a.filter(function (w) { return b.indexOf(w) >= 0 || norm(x.extract.slice(0, 200)).indexOf(w) >= 0; }).length; if (!a.length || ok / a.length < 0.6) return null;
    return { title: x.title, text: x.extract.trim(), url: x.fullurl };
  });
}
export function wiki(t, hi, f) {
  f = f || function (u) { return Promise.race([fetch(u), new Promise(function (_, no) { setTimeout(function () { no(new Error("timeout")); }, 8000); })]); };
  var order = hi || DEV.test(t) ? ["hi", "en"] : ["en"];
  return order.reduce(function (p, l) { return p.then(function (r) { return r || wikiOne(l, t, f).catch(function () { return null; }); }); }, Promise.resolve(null));
}

// Cloud AI na mile tab.
var USED = {};
function pick(key, a) { var i = USED[key] = ((USED[key] == null ? -1 : USED[key]) + 1) % a.length; return a[i]; }
export function after(q, ctx) {
  var hi = ctx.hi, T = function (e, h) { return hi ? h : e; }, l = norm(q), n = ctx.me.name || "", w = l.split(" ").length, r;
  if ((r = drafts(q, T))) return Promise.resolve({ text: r });
  if (has(/^(hi+|hello|hey|namaste|namaskar|ram ram|radhe radhe|pranam|good (morning|evening|night)|नमस्ते|हेलो|हाय|प्रणाम|राम राम|राधे राधे)( |$)/, l) && w <= 5) return Promise.resolve({ text: pick("hi", hi ? ["नमस्ते " + n + " 🙏 आज क्या मदद करूँ?", "नमस्ते! बताओ, आज क्या चल रहा है?"] : ["Hi " + n + " 🙏 What can I help with today?", "Hello! What's on your mind?"]) });
  if (has(/(thank|shukriya|dhanyavaa?d|शुक्रिया|धन्यवाद)/, l) && w <= 6) return Promise.resolve({ text: T("You're welcome 💜", "कोई बात नहीं 💜") });
  if (has(/(who are you|tum kaun|aap kaun|kya kar sakt|what can you do|तुम कौन|आप कौन|क्या कर सकत)/, l)) return Promise.resolve({ text: T("I'm Saathi, Pulse's AI (not a person). I can:\n• find your messages and unread chats\n• show jobs that fit you\n• do sums, EMI, dates, unit conversion\n• explain how to use Pulse\n• look things up on Wikipedia\n• listen when you want to talk", "मैं साथी हूँ, Pulse का AI (इंसान नहीं)। मैं यह कर सकता हूँ:\n• तुम्हारे मैसेज और नई चैट ढूँढना\n• तुम्हारे लायक नौकरियाँ दिखाना\n• हिसाब, EMI, तारीख, नाप-तौल बदलना\n• Pulse चलाना सिखाना\n• Wikipedia से जानकारी लाना\n• मन की बात सुनना") });
  if (has(/(sad|upset|stress|anxi|tension|lonely|alone|depress|udaas|udas|thak|dukhi|ghabra|pareshan|rona|breakup|उदास|तनाव|अकेल|थक|दुखी|घबरा|परेशान|रोना|टेंशन)/, l)) return Promise.resolve({ text: pick("sad", hi ? ["यह सुनकर बुरा लगा। जो महसूस हो रहा है, वह ठीक है। क्या हुआ, थोड़ा बताओगे?", "मैं यहाँ हूँ। चार गिनती तक साँस अंदर, चार तक रोको, छह तक बाहर। तीन बार करो, फिर बताओ सबसे भारी बात कौन सी है?", "इतना कुछ अकेले उठाना मुश्किल है। कोई एक इंसान है जिससे आज बात कर सको? चाहो तो सपोर्ट सर्कल में भी लोग हैं।"] : ["I'm sorry it feels this way. What happened?", "I'm here. Breathe in for four, hold for four, out for six. Do that three times, then tell me what feels heaviest.", "That's a lot to carry alone. Is there one person you could talk to today? People in Support Circles are there too."]), acts: [] });
  var t = subject(q);
  if (t && t.length > 1 && t.split(" ").length <= 7 && !has(/^(you|your|tum|aap|main|mai|me|this|that|it|yeh|ye|wo|तुम|आप|मैं|यह|वह)$/, norm(t))) return wiki(t, hi, ctx.fetch).then(function (x) { return x ? { text: x.text + "\n\n" + T("Source: Wikipedia, ", "स्रोत: Wikipedia, ") + "“" + x.title + "”", acts: [{ label: "🔗 " + T("Read more", "पूरा पढ़ो"), run: function () { ctx.link(x.url); } }] } : unsure(); });
  return Promise.resolve(unsure());
  function unsure() {
    var asks = /\?|\?$|^(what|why|how|who|when|where|which|can|is|are|kya|kyun|kaise|kaun|kab|kahan)\b|(kaise|kyun|kya|batao|samjhao|btao)( |$)|क्या|क्यों|कैसे|कौन|कब|कहाँ|बताओ|समझाओ/.test(l) || String(q).indexOf("?") >= 0;
    if (asks) return { nogo: true, text: T("I can't answer this one reliably right now, because my online AI isn't connected. I won't guess. I can still find your messages, show jobs, do sums and dates, or look up a person, place or thing (try “who is …”).", "इसका पक्का जवाब मैं अभी नहीं दे सकता, क्योंकि मेरा ऑनलाइन AI जुड़ा नहीं है। अंदाज़ा नहीं लगाऊँगा। मैं तुम्हारे मैसेज ढूँढ सकता हूँ, नौकरी दिखा सकता हूँ, हिसाब और तारीख बता सकता हूँ, या किसी व्यक्ति, जगह या चीज़ की जानकारी ला सकता हूँ (जैसे “ताजमहल क्या है”)।") };
    return { text: pick("g", hi ? ["सुन रहा हूँ। इस बारे में थोड़ा और बताओ?", "समझ रहा हूँ। इसमें तुम्हारे लिए सबसे ज़रूरी बात क्या है?", "ठीक है। इसमें पहला छोटा कदम क्या हो सकता है?"] : ["I'm listening. Tell me a bit more?", "I see. What matters most to you here?", "Okay. What could be one small first step?"]) };
  }
}
