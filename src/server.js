// Chhote notification/TURN server se baat (server/worker.js). firebase-config.json me "server" URL na ho to ye sab chup rehta hai
// aur app pehle jaisa chalta hai. Server ko message ka text kabhi nahi jaata: sirf "is chat me kuch naya hai".
import { arrayUnion, doc, setDoc, serverTimestamp } from "firebase/firestore";
var URLB = "", auth = null, turn = null, turnTill = 0;
export function initServer(cfg, a) { URLB = /^https:\/\/|^http:\/\/127\.0\.0\.1/.test(cfg.server || "") ? String(cfg.server).replace(/\/$/, "") : ""; auth = a; }
function call(path, body) { if (!URLB || !auth || !auth.currentUser) return Promise.resolve(null); return auth.currentUser.getIdToken().then(function (t) { return fetch(URLB + path, { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }); }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
export function notifyMatch(mid) { if (URLB) call("/notify", { mid: mid }); }
// Thodi der chalne wala TURN password. Na mile to app apne purane muft TURN par chalta hai.
export function turnServers() { if (!URLB) return Promise.resolve(null); if (turn && Date.now() < turnTill) return Promise.resolve(turn); return call("/turn").then(function (r) { if (r && r.iceServers) { turn = r.iceServers; turnTill = Date.now() + 3600000; } return turn; }); }
// Android push: sirf tab jab APK me push plugin ho (google-services.json ke saath bana APK) aur user haan kahe.
export function registerPush(db, uid) {
  var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications; if (!P || !URLB || !window.Capacitor.isPluginAvailable("PushNotifications")) return Promise.resolve(false);
  return P.requestPermissions().then(function (r) { if (r.receive !== "granted") return false; P.addListener("registration", function (t) { setDoc(doc(db, "push", uid), { tokens: arrayUnion(t.value), at: serverTimestamp() }, { merge: true }).catch(function () {}); }); return P.register().then(function () { return true; }); }).catch(function () { return false; });
}
