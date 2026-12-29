// Likhai ka roop: *bold*, _italic_, ~kaata~, `code`, ||chhupa||, link, #tag, @naam; poll/event ki pehchaan; link ka khatra.
// Sab pure function hain (na DOM, na network), isliye tests/v3.test.mjs me seedhe jaanche jaate hain.
export function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
var LINK = /((?:https?:\/\/|www\.)[^\s<>"'`]+[^\s<>"'`.,;:!?)\]}])/gi;
function style(s) {
  s = esc(s);
  s = s.replace(/`([^`\n]{1,300})`/g, "<code>$1</code>").replace(/\|\|([^|\n]{1,300})\|\|/g, '<span class="spoil" role="button" tabindex="0">$1</span>');
  var wrap = function (ch, tag) { s = s.replace(new RegExp("(^|[\\s(.,!?>])\\" + ch + "([^\\s" + "\\" + ch + "](?:[^\\n" + "\\" + ch + "]{0,300}?[^\\s" + "\\" + ch + "])?)\\" + ch + "(?=$|[\\s).,!?<:;])", "g"), "$1<" + tag + ">$2</" + tag + ">"); };
  wrap("*", "b"); wrap("_", "i"); wrap("~", "s"); return s;
}
// opt.tags: feed me #tag aur @naam dabane layak bante hain
export function html(text, opt) {
  text = String(text == null ? "" : text); var out = "", at = 0;
  text.replace(LINK, function (m, u, i) { out += part(text.slice(at, i), opt) + '<a class="lnk" href="' + esc(/^www/i.test(u) ? "https://" + u : u) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(u.length > 60 ? u.slice(0, 57) + "…" : u) + "</a>"; at = i + u.length; return m; });
  return out + part(text.slice(at), opt);
}
function part(s, opt) {
  s = style(s); if (!opt || !opt.tags) return s;
  return s.replace(/(^|[\s(>])#([\p{L}\p{N}\p{M}_]{2,30})/gu, '$1<a class="tag" role="button" tabindex="0" data-tag="$2">#$2</a>').replace(/(^|[\s(>])@([a-z0-9_]{3,20})\b/gi, '$1<a class="tag" role="button" tabindex="0" data-un="$2">@$2</a>');
}
export function tagsOf(t) { var o = []; String(t || "").replace(/(^|[\s(])#([\p{L}\p{N}\p{M}_]{2,30})/gu, function (m, a, x) { x = x.toLowerCase().slice(0, 30); if (o.indexOf(x) < 0 && o.length < 5) o.push(x); return m; }); return o; }
export function mentionsOf(t) { var o = []; String(t || "").replace(/(^|[\s(])@([a-z0-9_]{3,20})\b/gi, function (m, a, x) { x = x.toLowerCase(); if (o.indexOf(x) < 0 && o.length < 5) o.push(x); return m; }); return o; }
export function handleOk(h) { return /^[a-z0-9_]{3,20}$/.test(h) && !/pulse|admin|support|official|saathi|helpdesk/.test(h); }

// Link khulne se pehle phone par hi jaanch. Khatra na mile to bhi asli pata dikhaya jata hai.
var SHORT = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|shorturl\.at|ow\.ly|tiny\.cc)$/i, BRAND = /(sbi|hdfc|icici|axis|paytm|phonepe|gpay|googlepay|amazon|flipkart|whatsapp|instagram|facebook|telegram|uidai|aadhaar|incometax|irctc|npci|kyc)/i;
var REAL = /(^|\.)(sbi\.co\.in|onlinesbi\.sbi|sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|phonepe\.com|google\.com|amazon\.(in|com)|flipkart\.com|whatsapp\.com|wa\.me|instagram\.com|facebook\.com|telegram\.org|t\.me|npci\.org\.in|irctc\.co\.in|gov\.in|nic\.in)$/i;
export function linkRisk(url) {
  var u; try { u = new URL(/^www/i.test(url) ? "https://" + url : url); } catch (e) { return { host: url, risk: ["bad"] }; }
  var h = u.hostname.toLowerCase(), r = []; if (REAL.test(h)) return { host: h, risk: r };
  if (u.protocol !== "https:") r.push("http"); if (/^\d+(\.\d+){3}$/.test(h) || h.indexOf(":") >= 0) r.push("ip"); if (/xn--/.test(h)) r.push("odd"); if (u.username || u.password) r.push("fake");
  if (SHORT.test(h)) r.push("short"); if (BRAND.test(h)) r.push("brand"); if (/\.(apk|exe|scr|bat|msi|js|vbs)(\?|$)/i.test(u.pathname)) r.push("file"); if (/\.(tk|ml|ga|cf|gq|top|xyz|buzz|click)$/.test(h)) r.push("cheap");
  return { host: h, risk: r };
}
export var RISK = { bad: ["The link is broken.", "लिंक टूटा हुआ है।"], http: ["The connection is not secure.", "कनेक्शन सुरक्षित नहीं है।"], ip: ["It has a number instead of a name.", "नाम की जगह सिर्फ़ नंबर है।"], odd: ["It uses look-alike letters.", "इसमें मिलते-जुलते नकली अक्षर हैं।"], fake: ["The real address is hidden.", "असली पता छुपाया गया है।"], short: ["It is a short link, so the real site is hidden.", "छोटा लिंक है, असली साइट छुपी है।"], brand: ["It uses a famous name but is not that company's known site.", "मशहूर नाम है, पर उस कंपनी की जानी-पहचानी साइट नहीं।"], file: ["It downloads an app or program.", "यह ऐप या प्रोग्राम डाउनलोड करेगा।"], cheap: ["This kind of address is often used by scammers.", "ऐसे पते ठग अक्सर इस्तेमाल करते हैं।"] };

// Poll aur event seedhe-saade text hain: purane app me bhi padhe ja sakte hain, aur private chat me encrypted rehte hain.
export function pollText(q, opts) { return "📊 " + one(q, 120) + "\n" + opts.map(function (o, i) { return (i + 1) + ") " + one(o, 60); }).join("\n"); }
export function parsePoll(t) { var l = String(t || "").split("\n"); if (l.length < 3 || l.length > 11 || l[0].indexOf("📊 ") !== 0) return null; var o = []; for (var i = 1; i < l.length; i++) { var m = /^(\d{1,2})\) (.+)$/.exec(l[i]); if (!m || +m[1] !== i) return null; o.push(m[2]); } return { q: l[0].slice(3), o: o }; }
export function eventText(t, when, place) { return "📅 " + one(t, 80) + "\n🕒 " + when + (place ? "\n📍 " + one(place, 80) : ""); }
export function parseEvent(t) { var m = /^📅 (.{1,80})\n🕒 (\d{4}-\d\d-\d\d \d\d:\d\d)(?:\n📍 (.{1,80}))?$/u.exec(String(t || "")); if (!m) return null; var d = new Date(m[2].replace(" ", "T")); return isNaN(d) ? null : { t: m[1], at: d.getTime(), place: m[3] || "" }; }
export function quoteText(name, snip, t) { return "↩ " + one(name, 40).replace(/:/g, "") + ": " + one(snip, 80) + "\n" + t; }
export function parseQuote(t) { var m = /^↩ ([^\n:]{1,40}): ([^\n]{0,80})\n([\s\S]+)$/.exec(String(t || "")); return m ? { name: m[1], snip: m[2], text: m[3] } : null; }
function one(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n); }
export function dayLabel(t, now, hi) { var a = new Date(t), b = new Date(now); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); var d = Math.round((b - a) / 864e5); if (d === 0) return hi ? "आज" : "Today"; if (d === 1) return hi ? "कल" : "Yesterday"; return new Date(t).toLocaleDateString(hi ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: d > 300 ? "numeric" : undefined }); }
export function short(n) { return n < 1000 ? String(n) : n < 1e5 ? (Math.floor(n / 100) / 10) + "K" : (Math.floor(n / 1e4) / 10) + "L"; }
