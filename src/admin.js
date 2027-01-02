// /admin.html: maalik aur uski team ka alag darwaza. Asli panna src/owner.js me hai.
import "./guard.js";
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { mount, roleOf } from "./owner.js";
var root = document.getElementById("root"), top = document.getElementById("who"), hi = false; try { hi = (localStorage.pulse_lang || "en") !== "en"; } catch (e) {}
function T(e, h) { return hi ? h : e; }
function msg(t, b, f) { root.textContent = ""; var w = document.createElement("div"), p = document.createElement("p"), x = document.createElement("button"); w.className = "gate"; p.textContent = t; x.textContent = b; x.type = "button"; x.onclick = f; w.append(p, x); root.appendChild(w); }
fetch("/firebase-config.json").then(function (r) { return r.json(); }).then(function (cfg) {
  var app = initializeApp(cfg), auth = getAuth(app), db = getFirestore(app);
  if (location.hostname === "127.0.0.1" && cfg.emu) { connectAuthEmulator(auth, "http://127.0.0.1:" + cfg.emu.auth, { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", cfg.emu.db); }
  onAuthStateChanged(auth, function (u) {
    top.textContent = "";
    if (!u) return msg(T("Only the owner and the team can enter.", "सिर्फ़ मालिक और उसकी टीम अंदर आ सकती है।"), T("Sign in with Google", "Google से लॉगिन"), function () { signInWithPopup(auth, new GoogleAuthProvider()).catch(function () { msg(T("Sign-in did not finish.", "लॉगिन पूरा नहीं हुआ।"), T("Try again", "फिर कोशिश करो"), function () { location.reload(); }); }); });
    var o = document.createElement("button"); o.type = "button"; o.textContent = T("Sign out", "लॉगआउट"); o.onclick = function () { signOut(auth); }; top.appendChild(o);
    roleOf(db, u).then(function (role) { if (!role) return msg(T("This account has no access.", "इस खाते को अधिकार नहीं है।"), T("Use another account", "दूसरा खाता लो"), function () { signOut(auth); }); mount(root, { db: db, uid: u.uid, role: role, hi: hi }); });
  });
}).catch(function () { msg(T("No internet connection.", "इंटरनेट नहीं है।"), T("Try again", "फिर कोशिश करो"), function () { location.reload(); }); });
