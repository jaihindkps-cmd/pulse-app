// End-to-end encryption for 1:1 chat text (WebCrypto, ECDH P-256 + AES-GCM 256).
// Har device ki apni private key sirf us phone me rehti hai (localStorage); server (Firebase) ko sirf
// public key milti hai (users/{uid}.pk). Message ka text "e2e1:<senderPub>:<recipientPub>:<iv>:<ct>" ban kar jaata hai,
// isliye Firebase ya admin bhi use nahi padh sakta. Dono public keys message me hain, isliye kisi ek ki key
// badal jaye to bhi purane message (jab tak apni key wahi hai) khulte rahenge.
// Agar saamne wale ne kabhi naya app nahi khola (pk nahi), message plain jaata hai aur chat me saaf likha aata hai.
// Encryption fail ho to message plain NAHI bhejte: error aata hai.
import * as PQ from "./pq.js";
var subtle = window.crypto && window.crypto.subtle;
var D = null, uid = null, myPriv = null, myPubB64 = null, ready = null;
var changed = {}, MED = "e2m1:";
var peerPk = {}, keyCache = {}, plainCache = {}, pending = {};
var P2 = "e2e2:", M2 = "e2m2:", pqKeys = null, pqPub = null, pqStale = false, secrets = {}, making = {}, hold = {};
var PREFIX = "e2e1:", LOCKED = "🔒 Encrypted message", NOTREADY = {};

function b64(buf) { var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

export function supported() { return !!subtle; }
export function isEnc(t) { return typeof t === "string" && (t.indexOf(PREFIX) === 0 || t.indexOf(P2) === 0); }

// deps: { db, doc, getDoc, updateDoc }
export function init(deps, myUid, myPk) {
  D = deps; uid = myUid; myPriv = null; myPubB64 = null; peerPk = {}; keyCache = {}; plainCache = {}; pending = {}; pqKeys = null; pqPub = null; pqStale = false; secrets = {}; making = {}; hold = {};
  if (!subtle || !uid) { ready = Promise.resolve(false); return ready; }
  // Naya phone (yahan chaabi nahi, par account ki purani chaabi hai): pehle backup se wapas lane ka mauka do, tabhi nayi banao.
  if (!ls("pulse_e2e_" + uid) && myPk && deps.recover) { var d0 = Object.assign({}, deps, { recover: null }); ready = deps.recover().catch(function () {}).then(function () { return D === deps ? init(d0, myUid, myPk) : false; }); return ready; }
  var KEY = "pulse_e2e_" + uid;
  ready = (function () {
    var saved = ls(KEY);
    if (saved) {
      try {
        var j = JSON.parse(saved);
        return impPriv(j.priv).then(function (k) { myPriv = k; myPubB64 = j.pub; });
      } catch (e) { /* fall through to new key */ }
    }
    return subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]).then(function (kp) {
      return Promise.all([subtle.exportKey("jwk", kp.privateKey), subtle.exportKey("raw", kp.publicKey)]).then(function (r) {
        myPubB64 = b64(r[1]);
        ls(KEY, JSON.stringify({ priv: r[0], pub: myPubB64 }));
        return impPriv(r[0]).then(function (k) { myPriv = k; });
      });
    });
  })().then(function () {
    if (myPk !== myPubB64) D.updateDoc(D.doc(D.db, "users", uid), { pk: myPubB64 }).catch(function () {});
    setupPQ(deps).catch(function () {}); return true;
  }).catch(function () { myPriv = null; return false; });
  return ready;
}

// ---- Quantum-safe parat ----
// Purana backup bana ho to usme nayi chaabi nahi hoti. Tab tak chup raho jab tak insaan backup dobara na banaye, warna naye phone par chat na khule.
function setupPQ(deps) {
  var KEY = "pulse_e2e_" + uid, j; try { j = JSON.parse(ls(KEY)); } catch (e) { return Promise.reject(e); }
  var on = function () { if (D !== deps) return; pqKeys = PQ.pair(unb64(j.pq)); pqPub = b64(pqKeys.publicKey); if (deps.myPq !== pqPub) return deps.updateDoc(deps.doc(deps.db, "users", uid), { pq: pqPub }); };
  if (j.pq) return Promise.resolve().then(on);
  return deps.getDoc(deps.doc(deps.db, "users", uid, "private", "key")).then(function (s) { if (D !== deps) return; if (s.exists() && !s.data().pq) { pqStale = true; if (deps.backupStale) deps.backupStale(); return; } j.pq = b64(PQ.newSeed()); ls(KEY, JSON.stringify(j)); return on(); });
}
export function backupStale() { return pqStale; }
function midOf(o) { return uid < o ? uid + "_" + o : o + "_" + uid; }
function bits(pk) { return subtle.importKey("raw", unb64(pk), { name: "ECDH", namedCurve: "P-256" }, false, []).then(function (p) { return subtle.deriveBits({ name: "ECDH", public: p }, myPriv, 256); }).then(function (x) { return new Uint8Array(x); }); }
function msgKey(pk, R, kid) { return bits(pk).then(function (e) { return PQ.hkdf(PQ.cat(e, R), "pulse-e2e2", kid, ["encrypt", "decrypt"]); }); }
// Is chat ka chaalu raaz. Naya banana pade to server se pakki haan aane ke baad hi istemal hota hai; tab tak purana taala chalta hai.
function current(other, pk) {
  var c = peerPk[other], mid = midOf(other), tag = pqPub && c && c.pq ? [myPubB64, pk, pqPub.slice(0, 44), c.pq.slice(0, 44)].join("|") : ""; if (!tag || !pqKeys || !D.setDoc) return Promise.resolve(null);
  if (hold[mid] && hold[mid].tag === tag) return Promise.resolve(hold[mid]);
  var saved = null; try { saved = JSON.parse(ls("pulse_kid_" + mid)); } catch (e) {}
  if (saved && saved.tag === tag) return secretOf(mid, saved.kid, pk).then(function (R) { return (hold[mid] = { tag: tag, kid: saved.kid, R: R }); }, function () { return null; });
  if (!making[mid]) making[mid] = (function () {
    var R = window.crypto.getRandomValues(new Uint8Array(32)), kid = b64(window.crypto.getRandomValues(new Uint8Array(15))).replace(/[+/]/g, "x"), me = uid;
    return bits(pk).then(function (e) { return Promise.all([[uid, unb64(pqPub)], [other, unb64(c.pq)]].map(function (x) { return PQ.wrap(R, x[1], e, mid + "|" + kid + "|" + x[0]).then(function (w) { return [x[0], b64(w.c) + ":" + b64(w.iv) + ":" + b64(w.w)]; }); })); })
      .then(function (a) { var k = {}; a.forEach(function (x) { k[x[0]] = x[1]; }); return D.setDoc(D.doc(D.db, "matches", mid, "pq", kid), { by: me, k: k, at: D.serverTimestamp() }); })
      .then(function () { if (uid !== me) return null; ls("pulse_kid_" + mid, JSON.stringify({ tag: tag, kid: kid })); secrets[mid + kid] = Promise.resolve(R); return (hold[mid] = { tag: tag, kid: kid, R: R }); });
  })().catch(function () { return null; }).then(function (x) { if (!x) setTimeout(function () { delete making[mid]; }, 60000); else delete making[mid]; return x; });
  return Promise.race([making[mid], new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); })]);
}
function secretOf(mid, kid, pk) {
  var k = mid + kid; if (secrets[k]) return secrets[k];
  secrets[k] = D.getDoc(D.doc(D.db, "matches", mid, "pq", kid)).then(function (s) { var x = s.exists() && s.data().k && s.data().k[uid]; if (!x || !pqKeys) throw new Error("no secret"); x = x.split(":"); return bits(pk).then(function (e) { return PQ.unwrap({ c: unb64(x[0]), iv: unb64(x[1]), w: unb64(x[2]) }, pqKeys.secretKey, e, mid + "|" + kid + "|" + uid); }); });
  secrets[k].catch(function () { delete secrets[k]; }); return secrets[k];
}
// Ek hi jagah se band karna: dono taiyar hon to naya roop (e2e2/e2m2), warna purana (e2e1/e2m1). Khula text yahan se kabhi nahi nikalta.
function seal(buf, other, pk, old, neu) {
  var iv = window.crypto.getRandomValues(new Uint8Array(12));
  return current(other, pk).then(function (c) {
    if (!c) return aesFor(pk).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv }, k, buf); }).then(function (ct) { return old + myPubB64 + ":" + pk + ":" + b64(iv) + ":" + b64(ct); });
    var head = neu + midOf(other) + ":" + c.kid + ":" + myPubB64 + ":" + pk; return msgKey(pk, c.R, c.kid).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: new TextEncoder().encode(head) }, k, buf); }).then(function (ct) { return head + ":" + b64(iv) + ":" + b64(ct); });
  });
}
function unseal(t, old, neu) {
  var p, peer; if (t.indexOf(neu) === 0) {
    p = t.slice(neu.length).split(":"); if (p.length !== 6 || p[0].split("_").indexOf(uid) < 0) return Promise.reject(new Error("bad")); peer = p[2] === myPubB64 ? p[3] : p[3] === myPubB64 ? p[2] : null; if (!peer) return Promise.reject(new Error("other key"));
    return secretOf(p[0], p[1], peer).then(function (R) { return msgKey(peer, R, p[1]); }).then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(p[4]), additionalData: new TextEncoder().encode(neu + p.slice(0, 4).join(":")) }, k, unb64(p[5])); });
  }
  p = t.slice(old.length).split(":"); peer = p[0] === myPubB64 ? p[1] : p[1] === myPubB64 ? p[0] : null; if (p.length !== 4 || !peer) return Promise.reject(new Error("other key"));
  return aesFor(peer).then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(p[2]) }, k, unb64(p[3])); });
}
// Chat khulte hi raaz taiyar karo, taaki pehla message bhi quantum-safe jaye. Jawab: haan/na
export function quantum(other) { return (ready || Promise.resolve(false)).then(function (ok) { return ok && myPriv ? peerKey(other) : null; }).then(function (pk) { return pk ? current(other, pk) : null; }).then(function (c) { return !!c; }).catch(function () { return false; }); }

// Purani rakhi chaabi me key_ops sirf "deriveKey" likha hai; use hata kar kholo, warna browser "deriveBits" se mana kar deta hai.
function impPriv(jwk) { var k = Object.assign({}, jwk); delete k.key_ops; return subtle.importKey("jwk", k, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey", "deriveBits"]); }
function aesFor(peerB64) {
  if (keyCache[peerB64]) return keyCache[peerB64];
  keyCache[peerB64] = subtle.importKey("raw", unb64(peerB64), { name: "ECDH", namedCurve: "P-256" }, false, []).then(function (pub) {
    return subtle.deriveKey({ name: "ECDH", public: pub }, myPriv, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  });
  keyCache[peerB64].catch(function () { delete keyCache[peerB64]; });
  return keyCache[peerB64];
}
function peerKey(otherUid) {
  var c = peerPk[otherUid];
  if (c && Date.now() - c.t < 60000) return Promise.resolve(c.pk);
  return D.getDoc(D.doc(D.db, "users", otherUid)).then(function (s) {
    var pk = s && s.exists && s.exists() ? (s.data().pk || null) : null, known = ls("pulse_pk_" + otherUid);
    // Pehle dekhi hui key yaad rakho (trust on first use). Server key hata de to plain par mat giro; badal de to chat me chetavni.
    if (!pk && known) pk = known;
    else if (pk && known && known !== pk) changed[otherUid] = true;
    if (pk && !known) ls("pulse_pk_" + otherUid, pk);
    peerPk[otherUid] = { pk: pk, pq: s && s.exists() && /^[A-Za-z0-9+/=]{1580}$/.test(s.data().pq || "") ? s.data().pq : null, t: Date.now() }; return pk;
  }).catch(function () { return c ? c.pk : null; });
}

// Can this chat be encrypted? (both sides have keys)
export function canEncrypt(otherUid) {
  return (ready || Promise.resolve(false)).then(function (ok) { return ok && myPriv ? peerKey(otherUid).then(function (pk) { return !!pk; }) : false; });
}

// Encrypt text for otherUid. Resolves to ciphertext string, or the plain text if encryption isn't possible.
export function enc(text, otherUid) {
  if (!text) return Promise.resolve(text);
  return (ready || Promise.resolve(false)).then(function (ok) {
    if (!ok || !myPriv) { if (ls("pulse_pk_" + otherUid)) throw new Error("Encryption is not ready. Please reopen the app and try again."); return text; }
    return peerKey(otherUid).then(function (pk) {
      if (!pk) return text;
      return seal(new TextEncoder().encode(text), otherUid, pk, PREFIX, P2).then(function (out) {
        plainCache[out] = text; return out;
      });
    });
  });
}

// ---- Security code: dono phone par same number = beech me koi nahi ----
export function safety(otherUid) {
  return (ready || Promise.resolve(false)).then(function (ok) { return ok ? peerKey(otherUid) : null; }).then(function (pk) {
    if (!pk || !myPubB64) return null;
    return subtle.digest("SHA-512", new TextEncoder().encode("pulse-safety-1|" + [myPubB64, pk].sort().join("|"))).then(function (h) {
      var a = new Uint8Array(h), out = []; for (var i = 0; i < 12; i++) out.push(("0000" + (((a[i * 5] * 16777216) + (a[i * 5 + 1] << 16) + (a[i * 5 + 2] << 8) + a[i * 5 + 3]) % 100000)).slice(-5));
      return { code: out.join(" "), changed: !!changed[otherUid] };
    });
  });
}
export function keyChanged(otherUid) { return !!changed[otherUid]; }
export function acceptKey(otherUid) { var c = peerPk[otherUid]; if (c && c.pk) ls("pulse_pk_" + otherUid, c.pk); delete changed[otherUid]; }

// ---- photo / voice note: "e2m1:<senderPub>:<recipientPub>:<iv>:<ct>", andar [mime length][mime][bytes] ----
export function isMed(t) { return typeof t === "string" && (t.indexOf(MED) === 0 || t.indexOf(M2) === 0); }
export function encMedia(dataUrl, otherUid) {
  return (ready || Promise.resolve(false)).then(function (ok) { return ok && myPriv ? peerKey(otherUid) : null; }).then(function (pk) {
    if (!pk) return dataUrl;
    var at = dataUrl.indexOf(";base64,"), mime = new TextEncoder().encode(dataUrl.slice(5, at)), raw = unb64(dataUrl.slice(at + 8)), buf = new Uint8Array(1 + mime.length + raw.length);
    if (at < 0 || mime.length > 255) throw new Error("Unsupported file"); buf[0] = mime.length; buf.set(mime, 1); buf.set(raw, 1 + mime.length);
    return seal(buf, otherUid, pk, MED, M2).then(function (out) { medCache[out.slice(-64)] = dataUrl; return out; });
  });
}
var medCache = {};
export function decMedia(t) {
  if (!isMed(t)) return Promise.resolve(t);
  var ck = t.slice(-64); if (medCache[ck]) return Promise.resolve(medCache[ck]);
  return (ready || Promise.resolve(false)).then(function (ok) {
    if (!ok || !myPriv) return null;
    return unseal(t, MED, M2).then(function (pt) {
      var a = new Uint8Array(pt), n = a[0], u = "data:" + new TextDecoder().decode(a.slice(1, 1 + n)) + ";base64," + b64(a.slice(1 + n)); var ks = Object.keys(medCache); if (ks.length > 40) delete medCache[ks[0]]; medCache[ck] = u; return u;
    });
  }).catch(function () { return null; });
}

// Decrypt (resolves to plaintext; non-encrypted text is returned as is).
export function dec(t) {
  if (!isEnc(t)) return Promise.resolve(t);
  if (plainCache[t] !== undefined) return Promise.resolve(plainCache[t]);
  if (pending[t]) return pending[t];
  pending[t] = (ready || Promise.resolve(false)).then(function (ok) {
    if (!ok || !myPriv) return NOTREADY; // keys not ready yet: don't cache the lock
    return unseal(t, PREFIX, P2)
      .then(function (pt) { var s = new TextDecoder().decode(pt); plainCache[t] = s; return s; });
  }).catch(function (e) { return e && (e.code === "unavailable" || e.code === "failed-precondition") ? NOTREADY : LOCKED; }).then(function (s) { delete pending[t]; if (s === NOTREADY) return LOCKED; if (s === LOCKED) plainCache[t] = LOCKED; return s; });
  return pending[t];
}

// Synchronous best effort: cached plaintext, else a lock label (and start decrypting; onDone fires when ready).
export function peek(t, onDone) {
  if (!isEnc(t)) return t;
  if (plainCache[t] !== undefined) return plainCache[t];
  dec(t).then(function () { if (onDone) onDone(); });
  return "🔒 ...";
}

// ---- Private group: har message ki apni AES chaabi, jo har sadasya ke liye alag se band hoti hai ----
// "e2g1:<senderPub>:<iv>:<ct>" + k: { uid: "iv:band chaabi" }. AAD me group id hai, isliye message doosre group me chipkaya nahi ja sakta.
var GP = "e2g1:", gCache = {};
export function isGrp(t) { return typeof t === "string" && t.indexOf(GP) === 0; }
export function groupReady(members) {
  return (ready || Promise.resolve(false)).then(function (ok) { return !ok || !myPriv ? members : Promise.all(members.map(function (u) { return u === uid ? null : peerKey(u).then(function (p) { return p ? null : u; }); })); }).then(function (a) { return a.filter(Boolean); });
}
export function encGroup(text, gid, members) {
  return (ready || Promise.resolve(false)).then(function (ok) {
    if (!ok || !myPriv) throw new Error("Encryption is not ready. Please reopen the app and try again.");
    var raw = window.crypto.getRandomValues(new Uint8Array(32)), iv = window.crypto.getRandomValues(new Uint8Array(12)), aad = new TextEncoder().encode("g|" + gid);
    return subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: aad }, k, new TextEncoder().encode(text)); }).then(function (ct) {
      return Promise.all(members.map(function (u) {
        return (u === uid ? Promise.resolve(myPubB64) : peerKey(u)).then(function (pk) { if (!pk) throw new Error("A member has not opened the new Pulse yet"); return aesFor(pk); }).then(function (w) { var i2 = window.crypto.getRandomValues(new Uint8Array(12)); return subtle.encrypt({ name: "AES-GCM", iv: i2, additionalData: aad }, w, raw).then(function (x) { return [u, b64(i2) + ":" + b64(x)]; }); });
      })).then(function (ks) { var o = {}; ks.forEach(function (x) { o[x[0]] = x[1]; }); return { text: GP + myPubB64 + ":" + b64(iv) + ":" + b64(ct), k: o }; });
    });
  });
}
export function decGroup(t, k, gid) {
  if (!isGrp(t)) return Promise.resolve(t); if (gCache[t]) return Promise.resolve(gCache[t]);
  return (ready || Promise.resolve(false)).then(function (ok) {
    var p = t.slice(GP.length).split(":"), w = k && k[uid] && k[uid].split(":"), aad = new TextEncoder().encode("g|" + gid); if (!ok || !w || p.length !== 3) return LOCKED;
    return aesFor(p[0]).then(function (a) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(w[0]), additionalData: aad }, a, unb64(w[1])); }).then(function (raw) { return subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]); })
      .then(function (c) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(p[1]), additionalData: aad }, c, unb64(p[2])); }).then(function (x) { return (gCache[t] = new TextDecoder().decode(x)); });
  }).catch(function () { return LOCKED; });
}
// ---- Chaabi ka backup: PBKDF2-SHA256 (6 lakh baar) + AES-GCM. Passphrase phone se bahar nahi jaata; bhool gaye to koi nahi khol sakta ----
var ITER = 600000;
function passKey(pass, salt, it, use) { return subtle.importKey("raw", new TextEncoder().encode(String(pass).normalize("NFKC")), "PBKDF2", false, ["deriveKey"]).then(function (b) { return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: it }, b, { name: "AES-GCM", length: 256 }, false, [use]); }); }
export function backupSaved() { pqStale = false; return setupPQ(D).catch(function () {}); }
export function weakPass(p) { p = String(p || ""); return p.length < 10 || /^(.)\1+$/.test(p) || /^\d+$/.test(p) || /^(password|pulse|qwerty|12345)/i.test(p); }
export function makeBackup(pass) {
  if (weakPass(pass)) return Promise.reject(new Error("Use at least 10 characters, not only numbers"));
  return (ready || Promise.resolve(false)).then(function () { var j = ls("pulse_e2e_" + uid); if (!j) throw new Error("No key on this phone"); var x = JSON.parse(j); if (!x.pq) { x.pq = b64(PQ.newSeed()); j = JSON.stringify(x); ls("pulse_e2e_" + uid, j); } var salt = window.crypto.getRandomValues(new Uint8Array(16)), iv = window.crypto.getRandomValues(new Uint8Array(12));
    return passKey(pass, salt, ITER, "encrypt").then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(j)); }).then(function (ct) { return { v: 1, it: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct), pub: myPubB64, pq: true }; }); });
}
export function openBackup(b, pass, forUid) {
  return passKey(pass, unb64(b.salt), b.it, "decrypt").then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(b.iv) }, k, unb64(b.ct)); }).then(function (x) { var s = new TextDecoder().decode(x), j = JSON.parse(s); if (!j.priv || !j.pub) throw new Error("bad backup"); ls("pulse_e2e_" + forUid, s); return true; });
}
