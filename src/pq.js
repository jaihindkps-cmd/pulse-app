// Quantum-safe parat (ML-KEM-768, FIPS 203). Aaj ke ECDH taale ke SAATH lagti hai, uski jagah nahi:
// kholne ke liye dono todne padenge. Library @noble/post-quantum ka bahar se audit nahi hua hai, isliye purana taala kabhi nahi hataya.
// Kaam: har chat ke liye ek raaz R (32 byte). R dono logon ke liye alag-alag band hokar matches/{mid}/pq/{kid} me rehta hai.
// Message ki chaabi = HKDF(ECDH + R). Aage naya algorithm aaye to naya kid/prefix banega, purane message phir bhi khulenge.
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";
var subtle = window.crypto && window.crypto.subtle, TE = new TextEncoder();
export function newSeed() { return window.crypto.getRandomValues(new Uint8Array(64)); }
export function pair(seed) { return ml_kem768.keygen(seed); } // { publicKey (1184), secretKey }
export function cat() { var n = 0, i, o, at = 0; for (i = 0; i < arguments.length; i++) n += arguments[i].length; o = new Uint8Array(n); for (i = 0; i < arguments.length; i++) { o.set(arguments[i], at); at += arguments[i].length; } return o; }
export function hkdf(ikm, salt, info, use) { return subtle.importKey("raw", ikm, "HKDF", false, ["deriveKey"]).then(function (k) { return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: TE.encode(salt), info: TE.encode(info) }, k, { name: "AES-GCM", length: 256 }, false, use); }); }
// R ko ek insaan ke liye band karo. ecdh = purane taale ka raaz, taaki akela ML-KEM tootne se bhi kuch na khule.
export function wrap(R, pub, ecdh, tag) { var e = ml_kem768.encapsulate(pub), iv = window.crypto.getRandomValues(new Uint8Array(12)); return hkdf(cat(e.sharedSecret, ecdh), "pulse-pq-wrap-1", tag, ["encrypt"]).then(function (k) { return subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: TE.encode(tag) }, k, R); }).then(function (x) { return { c: e.cipherText, iv: iv, w: new Uint8Array(x) }; }); }
export function unwrap(b, sec, ecdh, tag) { return hkdf(cat(ml_kem768.decapsulate(b.c, sec), ecdh), "pulse-pq-wrap-1", tag, ["decrypt"]).then(function (k) { return subtle.decrypt({ name: "AES-GCM", iv: b.iv, additionalData: TE.encode(tag) }, k, b.w); }).then(function (x) { return new Uint8Array(x); }); }
