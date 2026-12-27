// End-to-end encryption for 1:1 chat text (WebCrypto, ECDH P-256 + AES-GCM 256).
// Har device ki apni private key sirf us phone me rehti hai (localStorage); server (Firebase) ko sirf
// public key milti hai (users/{uid}.pk). Message ka text "e2e1:<senderPub>:<recipientPub>:<iv>:<ct>" ban kar jaata hai,
// isliye Firebase ya admin bhi use nahi padh sakta. Dono public keys message me hain, isliye kisi ek ki key
// badal jaye to bhi purane message (jab tak apni key wahi hai) khulte rahenge.
// Agar saamne wale ne kabhi naya app nahi khola (pk nahi), message plain jaata hai aur chat me saaf likha aata hai.
// Encryption fail ho to message plain NAHI bhejte: error aata hai.
var subtle = window.crypto && window.crypto.subtle;
var D = null, uid = null, myPriv = null, myPubB64 = null, ready = null;
var changed = {}, MED = "e2m1:";
var peerPk = {}, keyCache = {}, plainCache = {}, pending = {};
var PREFIX = "e2e1:", LOCKED = "🔒 Encrypted message", NOTREADY = {};

function b64(buf) { var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

export function supported() { return !!subtle; }
export function isEnc(t) { return typeof t === "string" && t.indexOf(PREFIX) === 0; }

// deps: { db, doc, getDoc, updateDoc }
export function init(deps, myUid, myPk) {
  D = deps; uid = myUid; myPriv = null; myPubB64 = null; peerPk = {}; keyCache = {}; plainCache = {}; pending = {};
  if (!subtle || !uid) { ready = Promise.resolve(false); return ready; }
  var KEY = "pulse_e2e_" + uid;
  ready = (function () {
    var saved = ls(KEY);
    if (saved) {
      try {
        var j = JSON.parse(saved);
        return subtle.importKey("jwk", j.priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]).then(function (k) { myPriv = k; myPubB64 = j.pub; });
      } catch (e) { /* fall through to new key */ }
    }
    return subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]).then(function (kp) {
      return Promise.all([subtle.exportKey("jwk", kp.privateKey), subtle.exportKey("raw", kp.publicKey)]).then(function (r) {
        myPubB64 = b64(r[1]);
        ls(KEY, JSON.stringify({ priv: r[0], pub: myPubB64 }));
        return subtle.importKey("jwk", r[0], { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]).then(function (k) { myPriv = k; });
      });
    });
  })().then(function () {
    if (myPk !== myPubB64) D.updateDoc(D.doc(D.db, "users", uid), { pk: myPubB64 }).catch(function () {});
    return true;
  }).catch(function () { myPriv = null; return false; });
  return ready;
}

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
    peerPk[otherUid] = { pk: pk, t: Date.now() }; return pk;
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
      var iv = window.crypto.getRandomValues(new Uint8Array(12));
      return aesFor(pk).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(text)); }).then(function (ct) {
        var out = PREFIX + myPubB64 + ":" + pk + ":" + b64(iv) + ":" + b64(ct);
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
export function isMed(t) { return typeof t === "string" && t.indexOf(MED) === 0; }
export function encMedia(dataUrl, otherUid) {
  return (ready || Promise.resolve(false)).then(function (ok) { return ok && myPriv ? peerKey(otherUid) : null; }).then(function (pk) {
    if (!pk) return dataUrl;
    var at = dataUrl.indexOf(";base64,"), mime = new TextEncoder().encode(dataUrl.slice(5, at)), raw = unb64(dataUrl.slice(at + 8)), buf = new Uint8Array(1 + mime.length + raw.length);
    if (at < 0 || mime.length > 255) throw new Error("Unsupported file"); buf[0] = mime.length; buf.set(mime, 1); buf.set(raw, 1 + mime.length);
    var iv = window.crypto.getRandomValues(new Uint8Array(12));
    return aesFor(pk).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv }, k, buf); }).then(function (ct) { var out = MED + myPubB64 + ":" + pk + ":" + b64(iv) + ":" + b64(ct); medCache[out.slice(-64)] = dataUrl; return out; });
  });
}
var medCache = {};
export function decMedia(t) {
  if (!isMed(t)) return Promise.resolve(t);
  var ck = t.slice(-64); if (medCache[ck]) return Promise.resolve(medCache[ck]);
  return (ready || Promise.resolve(false)).then(function (ok) {
    var p = t.slice(MED.length).split(":"), peer = p[0] === myPubB64 ? p[1] : p[1] === myPubB64 ? p[0] : null; if (!ok || !myPriv || !peer || p.length !== 4) return null;
    return aesFor(peer).then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(p[2]) }, k, unb64(p[3])); }).then(function (pt) {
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
    var p = t.slice(PREFIX.length).split(":");
    if (!ok || !myPriv) return NOTREADY; // keys not ready yet: don't cache the lock
    if (p.length !== 4) return LOCKED;
    var peer = p[0] === myPubB64 ? p[1] : (p[1] === myPubB64 ? p[0] : null);
    if (!peer) return LOCKED;
    return aesFor(peer).then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: unb64(p[2]) }, k, unb64(p[3])); })
      .then(function (pt) { var s = new TextDecoder().decode(pt); plainCache[t] = s; return s; });
  }).catch(function () { return LOCKED; }).then(function (s) { delete pending[t]; if (s === NOTREADY) return LOCKED; if (s === LOCKED) plainCache[t] = LOCKED; return s; });
  return pending[t];
}

// Synchronous best effort: cached plaintext, else a lock label (and start decrypting; onDone fires when ready).
export function peek(t, onDone) {
  if (!isEnc(t)) return t;
  if (plainCache[t] !== undefined) return plainCache[t];
  dec(t).then(function () { if (onDone) onDone(); });
  return "🔒 ...";
}
