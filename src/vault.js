// Niji data ka alag ghar. users/{uid} ko har member padh sakta hai, isliye ye cheezein wahan nahi rehti:
//   users/{uid}/private/me  trustedContact, saathiMemory (sirf maalik)
//   circle/{uid}            Safety Circle aur status (maalik + jinhe usne joda)
//   activity/{uid}          ginti, last-active (maalik + creator)
//   anonMap/{aid}, anonId/{uid}  gumnaam id <-> uid (maalik + creator)
import { doc, getDoc, setDoc, updateDoc, writeBatch, deleteField, serverTimestamp, increment } from "firebase/firestore";
import { settle } from "./commit.js";
var DB = null, U = null;
var COUNTS = ["cPosts", "cMsgs", "cSwipes", "cMatches", "cApps", "cJobs", "cCalls", "cSongs", "cRooms", "cAi", "cStatus", "cDuets", "cFeedback", "cSupport"];
var OLD = ["trustedContact", "saathiMemory", "circleMembers", "safetyStatus", "safetyStatusAt", "lastSeen"].concat(COUNTS);
function ref() { return doc.apply(null, [DB].concat([].slice.call(arguments))); }
function read(r) { return getDoc(r).then(function (s) { return s.exists() ? s.data() : null; }); }

export function hasOld(d) { return OLD.some(function (k) { return d[k] !== undefined; }); }
export function takeOld(from, ME) { OLD.forEach(function (k) { if (from[k] !== undefined) ME[k] = from[k]; }); }
// Niji data laao aur ME me jodo. Purane app ne jo public profile me chhoda tha use yahan laakar wahan se mita do (ek hi baar).
export function load(db, uid, ME) {
  flush(); DB = db; U = uid;
  return Promise.all([read(ref("users", uid, "private", "me")), read(ref("circle", uid)), read(ref("activity", uid))]).then(function (r) {
    var p = r[0], c = r[1], a = r[2], had = OLD.filter(function (k) { return ME[k] !== undefined; }), work = [];
    if (!p) { p = { trustedContact: String(ME.trustedContact || "").slice(0, 16), saathiMemory: String(ME.saathiMemory || "").slice(0, 600) }; if (p.trustedContact || p.saathiMemory) work.push(savePrivate(p)); }
    if (!c) { c = { members: (ME.circleMembers || []).slice(0, 30), status: ME.safetyStatus || "", statusAt: ME.safetyStatusAt || null }; if (c.members.length || c.status) work.push(setDoc(ref("circle", uid), c)); }
    if (!a) { a = {}; COUNTS.forEach(function (k) { if (ME[k]) a[k] = +ME[k] || 0; }); if (Object.keys(a).length) work.push(setDoc(ref("activity", uid), a)); }
    OLD.forEach(function (k) { delete ME[k]; });
    ME.trustedContact = p.trustedContact || ""; ME.saathiMemory = p.saathiMemory || ""; ME.circleMembers = c.members || []; ME.safetyStatus = c.status || ""; ME.safetyStatusAt = c.statusAt || null;
    COUNTS.forEach(function (k) { if (a[k]) ME[k] = a[k]; });
    // Pehle nayi jagah pakka save ho, tabhi purani se mitao: beech me net jaaye to bhi kuch nahi khota.
    if (had.length) Promise.all(work).then(function () { var d = {}; had.forEach(function (k) { d[k] = deleteField(); }); return updateDoc(ref("users", uid), d); }).catch(function () {});
  });
}
export function savePrivate(x) { return setDoc(ref("users", U, "private", "me"), Object.assign({ updatedAt: serverTimestamp() }, x), { merge: true }); }
export function saveCircle(ME) { return setDoc(ref("circle", U), { members: ME.circleMembers || [], status: ME.safetyStatus || "", statusAt: serverTimestamp() }); }
export function readCircle(uid) { return read(ref("circle", uid)).catch(function () { return null; }); }
// Ginti jama karke ek saath likho: har message par alag write free plan ki seema jaldi khatam karti thi.
var buf = {}, bufT = null;
export function count(k, n) { if (!DB || !U) return; buf[k] = (buf[k] || 0) + (n || 1); if (!bufT) bufT = setTimeout(flush, 45000); }
export function flush() { clearTimeout(bufT); bufT = null; var x = {}, ks = Object.keys(buf); if (!ks.length || !DB || !U) return; ks.forEach(function (k) { x[k] = increment(buf[k]); }); buf = {}; setDoc(ref("activity", U), x, { merge: true }).catch(function () {}); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(); });
export function ping() { if (DB && U) setDoc(ref("activity", U), { lastSeen: serverTimestamp() }, { merge: true }).catch(function () {}); }
// Gumnaam id: poori tarah random, uid se nahi banti, isliye naam (alias) se uid ka pata nahi lag sakta.
export function anonId(db, uid) {
  return read(doc(db, "anonId", uid)).then(function (x) {
    if (x && x.aid) return x.aid;
    var a = new Uint8Array(24), abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; crypto.getRandomValues(a);
    var aid = Array.prototype.map.call(a, function (v) { return abc[v % abc.length]; }).join(""), b = writeBatch(db);
    b.set(doc(db, "anonMap", aid), { uid: uid, at: serverTimestamp() }); b.set(doc(db, "anonId", uid), { aid: aid });
    return b.commit().then(function () { return aid; });
  });
}

// Rules ka rate limit: asli likhai aur "abhi" ka nishaan ek hi batch me (firestore.rules > paced)
export function pacedAdd(db, uid, key, col, data) { var b = writeBatch(db), r = doc(col), l = {}; l[key] = serverTimestamp(); b.set(r, data); b.set(doc(db, "limits", uid), l, { merge: true }); return settle(b.commit(), r); }
