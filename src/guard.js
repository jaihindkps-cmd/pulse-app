// Nakal ki rok: Pulse sirf apne asli patte par chalta hai. Koi files utha kar doosri jagah chadhaye to app nahi khulta.
// Sach: jaankar insaan ye line hata sakta hai. Asli taala server par hai (Firestore rules, App Check, API key ke patte ki rok).
var REAL = "https://pulse-704e7.web.app/";
var OK = ["pulse-704e7.web.app", "pulse-704e7.firebaseapp.com", "jaihindkps-cmd.github.io", "localhost", "127.0.0.1"];
export function allowed(host) { return OK.indexOf(String(host || "").toLowerCase()) >= 0; }
if (typeof window !== "undefined" && window.document && !allowed(location.hostname)) {
  var b = document.body, p = document.createElement("main"), a = document.createElement("a");
  b.textContent = ""; document.documentElement.className = "";
  p.style.cssText = "max-width:420px;margin:18vh auto;padding:24px;font:17px/1.6 system-ui,sans-serif;text-align:center";
  p.textContent = "This is not the real Pulse. Do not enter your password here. यह असली Pulse नहीं है, यहाँ पासवर्ड मत डालो। ";
  a.href = REAL; a.textContent = "Open the real Pulse"; a.style.cssText = "display:block;margin-top:20px;font-weight:700"; p.appendChild(a); b.appendChild(p);
  throw new Error("Pulse: wrong host");
}
