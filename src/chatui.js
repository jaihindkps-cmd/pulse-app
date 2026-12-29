// Chat ki suvidhayein: pin/mute/archive/unread, khoj, draft, note, "kya chhoota", poll, message pin aur star, document,
// ek baar dekhne wali photo, tay samay par message, swipe se jawab, tareekh ki patti.
// Star kiye message, draft aur tay message sirf isi phone par rehte hain: unka khula text server par kabhi nahi jata.
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, orderBy, limitToLast, onSnapshot, serverTimestamp } from "firebase/firestore";
import * as Fmt from "./fmt.js";
import * as Plus from "./chatplus.js";
import * as E2E from "./e2e.js";
import { T, hi, el, $, sheet, menu, ask, ls } from "./v3ui.js";
var K = null, P = {}, saveT = 0, filter = "all", word = "", showArch = false, notes = {}, noteAt = 0, vOff = null, votes = {}, vRef = null, schT = 0, pinShown = "";
function u() { return K.uid(); }
function fail(e) { K.toast(K.errMsg(e)); }
function ref() { return doc(K.db, "users", u(), "private", "prefs"); }

export function initChatUI(ctx) {
  K = ctx; notes = {}; noteAt = 0; word = ""; filter = "all"; showArch = false; P = ls("pulse_prefs_" + u()) || {}; norm();
  getDoc(ref()).then(function (s) { if (!s.exists()) return; try { var j = JSON.parse(s.data().j); if ((j.t || 0) > (P.t || 0)) { P = j; norm(); ls("pulse_prefs_" + u(), P); K.renderChats(); } } catch (e) {} }).catch(function () {});
  clearInterval(schT); schT = setInterval(runSchedule, 20000); setTimeout(runSchedule, 3000);
}
export function stopChatUI() { clearInterval(schT); clearTimeout(saveT); leaveChat(); }
function norm() { ["pin", "arch", "un"].forEach(function (k) { if (!Array.isArray(P[k])) P[k] = []; }); if (!P.mute || typeof P.mute !== "object") P.mute = {}; if (!P.set) P.set = {}; }
function save() { P.t = Date.now(); ls("pulse_prefs_" + u(), P); clearTimeout(saveT); var me = u(); saveT = setTimeout(function () { if (u() === me) setDoc(ref(), { j: JSON.stringify(P).slice(0, 12000), at: serverTimestamp() }).catch(function () {}); }, 2500); }
export function setting(k, v) { if (!K) return undefined; if (v === undefined) return P.set && P.set[k]; P.set[k] = v; save(); }
export function isMuted(mid) { var m = P.mute && P.mute[mid]; return !!m && (m === -1 || m > Date.now()); }
export function quietNow() { var q = setting("quiet"); if (!q) return false; var h = new Date().getHours(); return h >= 22 || h < 7; }
export function markRead(mid) { var i = P.un ? P.un.indexOf(mid) : -1; if (i >= 0) { P.un.splice(i, 1); save(); } var s = ls("pulse_seen_" + u()) || {}; s[mid] = Date.now(); ls("pulse_seen_" + u(), s); }
export function isUnread(c) { if (P.un && P.un.indexOf(c.mid) >= 0) return true; return c.unread && !(setting("noRead") && ((ls("pulse_seen_" + u()) || {})[c.mid] || 0) >= c.at); }
function flip(k, mid) { var i = P[k].indexOf(mid); if (i >= 0) P[k].splice(i, 1); else P[k].push(mid); save(); K.renderChats(); return i < 0; }

// ---- chat list ----
export function listHead(host, chats) {
  var h = $("chatHead"); if (!h) { h = el('<div id="chatHead" data-notr><div class="v3-notes" id="noteRow"></div><input type="search" class="v3-in" id="chatFind" maxlength="40"><div class="v3-chips" id="chatChips"></div></div>'); host.parentNode.insertBefore(h, host); $("chatFind").addEventListener("input", function () { word = this.value.trim().toLowerCase(); K.renderChats(); }); }
  h.hidden = false; $("chatFind").placeholder = T("Search chats", "चैट खोजो"); $("chatFind").setAttribute("aria-label", T("Search chats", "चैट खोजो"));
  var c = $("chatChips"), un = chats.filter(function (x) { return isUnread(x) && P.arch.indexOf(x.mid) < 0; }).length; c.innerHTML = "";
  [["all", T("All", "सब")], ["un", T("Unread", "बिना पढ़ी") + (un ? " " + un : "")], ["pin", T("Pinned", "पिन की हुई")]].forEach(function (x) { var b = el('<button type="button"></button>'); b.textContent = x[1]; b.classList.toggle("on", filter === x[0]); b.addEventListener("click", function () { filter = x[0]; K.renderChats(); }); c.appendChild(b); });
  if (un > 0) { var s = el('<button type="button" class="ai"></button>'); s.id = "catchUp"; s.textContent = "✦ " + T("What did I miss?", "क्या छूटा?"); s.addEventListener("click", function () { catchUp(chats); }); c.appendChild(s); }
  paintNotes(chats);
}
export function headOff() { var h = $("chatHead"); if (h) h.hidden = true; }
export function order(chats, nameOf) {
  return chats.filter(function (c) { var a = P.arch.indexOf(c.mid) >= 0; if (word) return String(nameOf(c.id) || "").toLowerCase().indexOf(word) >= 0; if (a !== showArch) return false; if (filter === "un") return isUnread(c); if (filter === "pin") return P.pin.indexOf(c.mid) >= 0; return true; })
    .sort(function (a, b) { return (P.pin.indexOf(b.mid) >= 0) - (P.pin.indexOf(a.mid) >= 0) || b.at - a.at; });
}
export function archRow(host, chats) { var n = chats.filter(function (c) { return P.arch.indexOf(c.mid) >= 0; }).length; if (!n && showArch) { showArch = false; setTimeout(K.renderChats, 0); return; } if (!n || word) return; var b = el('<button type="button" class="v3-row"></button>'); b.textContent = showArch ? "‹ " + T("Back to chats", "चैट पर वापस") : "🗄 " + T("Archived", "आर्काइव") + " (" + n + ")"; b.addEventListener("click", function () { showArch = !showArch; K.renderChats(); }); host.insertBefore(b, host.firstChild); }
export function decorate(row, c) {
  var top = row.querySelector(".tm"), d = draft(c.mid); if (P.pin.indexOf(c.mid) >= 0) top.insertAdjacentHTML("beforeend", " 📌"); if (isMuted(c.mid)) top.insertAdjacentHTML("beforeend", " 🔕");
  if (d) { var p = row.querySelector(".prev"); p.innerHTML = '<b class="v3-draft"></b> <span></span>'; p.firstChild.textContent = T("Draft:", "अधूरा:"); p.lastChild.textContent = d.slice(0, 60); }
  var h = 0, open = function () { rowMenu(c, row.querySelector(".nm").textContent); }, held = false; row.addEventListener("pointerdown", function () { held = false; h = setTimeout(function () { held = true; open(); }, 480); }); ["pointerup", "pointerleave", "pointercancel", "pointermove"].forEach(function (x) { row.addEventListener(x, function (e) { if (x !== "pointermove" || Math.abs(e.movementY) > 3) clearTimeout(h); }); });
  row.addEventListener("contextmenu", function (e) { e.preventDefault(); clearTimeout(h); if (!held) open(); }); row.addEventListener("click", function (e) { if (held) { e.stopImmediatePropagation(); held = false; } }, true);
  var b = el('<button type="button" class="v3-dots" data-notr>⋯</button>'); b.setAttribute("aria-label", T("Chat options", "चैट के विकल्प")); b.addEventListener("click", function (e) { e.stopPropagation(); open(); }); row.appendChild(b);
}
function rowMenu(c, name) {
  if (document.querySelector(".v3-sheet")) return; var pin = P.pin.indexOf(c.mid) >= 0, mu = isMuted(c.mid);
  menu(name, [["📌", pin ? T("Unpin", "पिन हटाओ") : T("Pin to top", "ऊपर पिन करो"), function () { if (!pin && P.pin.length >= 5) { K.toast(T("You can pin 5 chats", "5 चैट तक पिन कर सकते हो")); return; } flip("pin", c.mid); }],
    ["🔕", mu ? T("Unmute", "आवाज़ चालू करो") : T("Mute", "म्यूट करो"), function () { if (mu) { delete P.mute[c.mid]; save(); K.renderChats(); return; } menu(T("Mute for", "कितने समय?"), [["", T("8 hours", "8 घंटे"), 288e5], ["", T("1 week", "1 हफ़्ता"), 6048e5], ["", T("Always", "हमेशा"), -1]].map(function (x) { return [x[0], x[1], function () { P.mute[c.mid] = x[2] === -1 ? -1 : Date.now() + x[2]; save(); K.renderChats(); }]; })); }],
    ["🗄", P.arch.indexOf(c.mid) >= 0 ? T("Unarchive", "आर्काइव से निकालो") : T("Archive", "आर्काइव करो"), function () { flip("arch", c.mid); }],
    ["🔵", isUnread(c) ? T("Mark as read", "पढ़ा हुआ मानो") : T("Mark as unread", "बिना पढ़ा मानो"), function () { if (isUnread(c)) { markRead(c.mid); K.seen(c.mid); } else P.un.push(c.mid); save(); K.renderChats(); }],
    ["⭐", T("Starred messages", "स्टार किए मैसेज"), function () { starList(c.mid); }]]);
}
// "Kya chhoota": har bina padhi chat ke asli message chunta hai, kuch gadhta nahi. Sab kuch phone par.
function catchUp(chats) {
  var s = sheet("✦ " + T("What did I miss?", "क्या छूटा?"), "tall"), o = el('<div class="v3-pre" aria-live="polite">…</div>'); s.body.appendChild(o); var a = chats.filter(function (c) { return isUnread(c) && P.arch.indexOf(c.mid) < 0; }).slice(0, 8);
  Promise.all(a.map(function (c) { return getDocs(query(collection(K.db, "matches", c.mid, "messages"), orderBy("createdAt"), limitToLast(30))).then(function (q) { return Promise.all(q.docs.map(function (d) { var m = K.snapData(d); if (m.del || m.call || m.med) return null; return E2E.dec(m.text).then(function (t) { return { mine: m.from === u(), text: t, at: K.ms(m.createdAt) }; }).catch(function () { return null; }); })); }).then(function (l) { return K.userName(c.id).then(function (n) { return Plus.missed(l.filter(Boolean), n, hi()); }); }).catch(function () { return ""; }); }))
    .then(function (r) { o.textContent = (r.filter(Boolean).join("\n\n") || T("Nothing waiting for you.", "तुम्हारे लिए कुछ बाकी नहीं।")) + "\n\n" + T("Made on your phone. Nothing was sent anywhere.", "तुम्हारे फ़ोन पर बना है। कहीं कुछ नहीं भेजा गया।"); });
}

// ---- 24 ghante ka note ----
function paintNotes(chats) {
  if (Date.now() - noteAt > 300000) { noteAt = Date.now(); [u()].concat(chats.slice(0, 20).map(function (c) { return c.id; })).forEach(function (id) { getDoc(doc(K.db, "notes", id)).then(function (s) { var d = s.exists() && s.data(); if (d && Date.now() - K.ms(d.at) < 864e5) { notes[id] = d.text; draw(); } else delete notes[id]; }).catch(function () {}); }); }
  function draw() {
    var r = $("noteRow"); if (!r) return; r.innerHTML = ""; [u()].concat(chats.map(function (c) { return c.id; }).filter(function (id) { return notes[id]; })).forEach(function (id) {
      var me = id === u(), b = el('<button type="button"><em></em><span class="av-sm" style="background:' + K.g(id) + '"></span><small></small></button>'); b.querySelector("em").textContent = notes[id] || T("+ Note", "+ नोट"); K.userName(id).then(function (n) { b.querySelector("small").textContent = me ? T("You", "तुम") : n; var a = b.querySelector(".av-sm"); if (a.style.background.indexOf("url(") < 0) a.textContent = K.ini(n); }); K.paintPhoto(b.querySelector(".av-sm"), id);
      b.addEventListener("click", function () { if (me) noteEdit(draw); else { var c = chats.filter(function (x) { return x.id === id; })[0]; if (c) K.openMid(c.mid); } }); r.appendChild(b); });
  } draw();
}
function noteEdit(done) {
  var s = sheet(T("Your note", "तुम्हारा नोट")), i = el('<input class="v3-in" maxlength="60" id="noteIn">'), p = el("<p></p>"), b = el('<button type="button" class="btn-grad v3-wide" id="noteGo"></button>'); i.value = notes[u()] || ""; i.placeholder = T("What's going on?", "क्या चल रहा है?"); i.setAttribute("aria-label", i.placeholder); p.textContent = T("Only your matches see it, for 24 hours.", "सिर्फ़ तुम्हारे मैच देखते हैं, 24 घंटे तक।"); b.textContent = T("Share", "लगाओ"); s.body.append(i, p, b);
  b.addEventListener("click", function () { var t = i.value.trim().slice(0, 60), r = doc(K.db, "notes", u()); if (t) K.autoFlag(t, "note"); (t ? setDoc(r, { text: t, at: serverTimestamp() }) : deleteDoc(r)).then(function () { if (t) notes[u()] = t; else delete notes[u()]; s.close(); done(); }).catch(fail); }); i.focus();
}

// ---- draft ----
export function draft(mid, t) { var k = "pulse_draft_" + u(), d = ls(k) || {}; if (t === undefined) return d[mid] || ""; if (t) d[mid] = t.slice(0, 1000); else delete d[mid]; ls(k, d); }

// ---- khuli chat ----
export function enterChat(c) { leaveChat(); pinShown = ""; vRef = collection(K.db, "matches", c.mid, "votes"); markRead(c.mid); var i = $("msgInput"); i.value = draft(c.mid); }
export function leaveChat() { if (vOff) { vOff(); vOff = null; } votes = {}; vRef = null; var p = $("pinBar"); if (p) p.remove(); }
export function watch(col) { vRef = col; if (vOff) { vOff(); vOff = null; } votes = {}; }
function needVotes() { if (vOff || !vRef) return; vOff = onSnapshot(vRef, function (s) { votes = {}; s.forEach(function (d) { var x = d.data(); (votes[x.m] = votes[x.m] || {})[x.u] = x.o; }); document.querySelectorAll("[data-poll]").forEach(function (n) { n.paint && n.paint(); }); }, function () {}); }
// Message ke andar ki khaas cheez (poll, event) ka card; saada text ho to null
export function special(id, text) {
  var p = Fmt.parsePoll(text), e = p ? null : Fmt.parseEvent(text); if (!p && !e) return null; needVotes();
  var n = el('<div class="v3-poll" data-notr></div>'), opts = p ? p.o : [T("Going", "आ रहा हूँ"), T("Maybe", "शायद"), T("Can't", "नहीं आ सकता")], R = vRef; n.dataset.poll = id;
  n.paint = function () { var v = votes[id] || {}, k = Object.keys(v), mine = v[u()]; n.innerHTML = ""; var t = el("<strong></strong>"); t.textContent = p ? "📊 " + p.q : "📅 " + e.t; n.appendChild(t); if (e) { var w = el("<small></small>"); w.textContent = new Date(e.at).toLocaleString(hi() ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + (e.place ? " · 📍 " + e.place : ""); n.appendChild(w); }
    opts.forEach(function (o, i) { var c = k.filter(function (x) { return v[x] === i; }).length, b = el('<button type="button"><i></i><span></span><b></b></button>'); b.querySelector("span").textContent = (mine === i ? "✓ " : "") + o; b.querySelector("b").textContent = c || ""; b.querySelector("i").style.width = (k.length ? c / k.length * 100 : 0) + "%"; b.classList.toggle("on", mine === i); b.addEventListener("click", function (ev) { ev.stopPropagation(); var r = doc(R, id + "_" + u()); (mine === i ? deleteDoc(r) : setDoc(r, { m: id, u: u(), o: i, at: serverTimestamp() })).catch(fail); }); n.appendChild(b); }); };
  n.paint(); return n;
}
export function pollForm(send) { var s = sheet("📊 " + T("New poll", "नया पोल")), q = el('<input class="v3-in" maxlength="120" id="pollQ">'), w = el("<div></div>"), b = el('<button type="button" class="btn-grad v3-wide" id="pollGo"></button>'), add = function () { if (w.children.length >= 8) return; var i = el('<input class="v3-in" maxlength="60">'); i.placeholder = T("Option ", "विकल्प ") + (w.children.length + 1); i.setAttribute("aria-label", i.placeholder); i.addEventListener("input", function () { if (i === w.lastChild && i.value) add(); }); w.appendChild(i); }; q.placeholder = T("Ask a question", "सवाल पूछो"); q.setAttribute("aria-label", q.placeholder); add(); add(); b.textContent = T("Send", "भेजो"); s.body.append(q, w, b); q.focus(); b.addEventListener("click", function () { var o = [].map.call(w.children, function (x) { return x.value.trim(); }).filter(Boolean); if (!q.value.trim() || o.length < 2) { K.toast(T("Write a question and two options", "सवाल और दो विकल्प लिखो")); return; } s.close(); send(Fmt.pollText(q.value, o)); }); }
export function eventForm(send) { var s = sheet("📅 " + T("Plan something", "मिलने का प्लान")), t = el('<input class="v3-in" maxlength="80" id="evT">'), d = el('<input class="v3-in" type="datetime-local" id="evD">'), p = el('<input class="v3-in" maxlength="80">'), b = el('<button type="button" class="btn-grad v3-wide" id="evGo"></button>'); [[t, T("What?", "क्या?")], [d, T("When?", "कब?")], [p, T("Where? (optional)", "कहाँ? (वैकल्पिक)")]].forEach(function (x) { x[0].placeholder = x[1]; x[0].setAttribute("aria-label", x[1]); }); b.textContent = T("Send", "भेजो"); s.body.append(t, d, p, b); b.addEventListener("click", function () { if (!t.value.trim() || !d.value) { K.toast(T("Write what and when", "क्या और कब लिखो")); return; } s.close(); send(Fmt.eventText(t.value, d.value.replace("T", " ").slice(0, 16), p.value)); }); }

// ---- + ka menu ----
export function plusMenu(c) {
  var send = function (t) { K.sendText(c, t); };
  menu(T("Send", "भेजो"), [["📷", T("Photo", "फ़ोटो"), function () { K.pickPhoto(false); }], ["1️⃣", T("View-once photo", "एक बार दिखने वाली फ़ोटो"), function () { K.pickPhoto(true); }], ["📄", T("Document (up to 300 KB)", "डॉक्यूमेंट (300 KB तक)"), function () { pickFile(c); }], ["📊", T("Poll", "पोल"), function () { pollForm(send); }], ["📅", T("Plan / event", "प्लान / इवेंट"), function () { eventForm(send); }],
    ["📍", T("My location, once", "मेरी जगह, एक बार"), function () { ask(T("Share where you are?", "अपनी जगह भेजनी है?"), T("This sends your exact spot once. Share it only with someone you trust.", "इससे तुम्हारी सटीक जगह एक बार जाती है। सिर्फ़ भरोसे वाले को भेजो।"), T("Send", "भेजो"), function () { if (!navigator.geolocation) return; navigator.geolocation.getCurrentPosition(function (p) { send("📍 https://www.google.com/maps?q=" + p.coords.latitude.toFixed(5) + "," + p.coords.longitude.toFixed(5)); }, function () { K.toast(T("Location is off or not allowed", "लोकेशन बंद है या अनुमति नहीं है")); }, { timeout: 12000 }); }); }],
    ["🕐", T("Send later", "बाद में भेजो"), function () { later(c); }]]);
}
function pickFile(c) { if (!c.e2e) { K.toast(T("Documents need an encrypted chat. Ask them to open the new Pulse.", "डॉक्यूमेंट के लिए एन्क्रिप्टेड चैट चाहिए। उनसे नया Pulse खोलने को कहो।")); return; } var i = document.createElement("input"); i.type = "file"; i.accept = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"; i.onchange = function () { var f = i.files[0]; if (f) sendFile(c, f); }; i.click(); }
export function sendFile(c, f) { if (f.size > 300 * 1024) { K.toast(T("This file is over 300 KB", "यह फ़ाइल 300 KB से बड़ी है")); return Promise.resolve(); } return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(f); }).then(function (d) { return Promise.all([E2E.encMedia(d.replace(/^data:[^;,]*/, "data:application/octet-stream"), c.id), E2E.enc(f.name.slice(0, 80), c.id)]); }).then(function (x) { if (!E2E.isMed(x[0]) || !E2E.isEnc(x[1])) throw new Error(T("Not encrypted yet", "अभी एन्क्रिप्ट नहीं है")); return K.writeMsg(c, { text: "📄 Document", file: x[0], fn: x[1] }); }).catch(fail); }
export function saveFile(m, name) { E2E.decMedia(m.file).then(function (d) { var a = document.createElement("a"), bin = atob(d.split(",")[1]), b = new Uint8Array(bin.length); for (var i = 0; i < b.length; i++) b[i] = bin.charCodeAt(i); a.href = URL.createObjectURL(new Blob([b], { type: "application/octet-stream" })); a.download = name.replace(/[\\/:*?"<>|\u202e\u200f]/g, "_"); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }).catch(function () { K.toast(T("This file can't be opened on this phone", "यह फ़ाइल इस फ़ोन पर नहीं खुल सकती")); }); }
// Tay samay ka message encrypted hota hai, isliye server use nahi bhej sakta: Pulse khula ho tabhi jata hai. Yahi saaf likha hai.
function later(c) {
  var s = sheet("🕐 " + T("Send later", "बाद में भेजो")), t = el('<textarea class="v3-in" rows="3" maxlength="1000" id="ltT"></textarea>'), d = el('<input class="v3-in" type="datetime-local" id="ltD">'), p = el("<p></p>"), b = el('<button type="button" class="btn-grad v3-wide" id="ltGo"></button>'), l = el("<div></div>"); t.value = $("msgInput").value; t.setAttribute("aria-label", T("Message", "मैसेज")); d.setAttribute("aria-label", T("Time", "समय")); p.textContent = T("It leaves from this phone while Pulse is open. If Pulse is closed, it goes the next time you open it.", "यह इसी फ़ोन से जाएगा, जब Pulse खुला हो। बंद हो तो अगली बार खोलते ही जाएगा।"); b.textContent = T("Schedule", "समय तय करो"); s.body.append(t, d, p, b, l);
  (ls("pulse_sch_" + u()) || []).filter(function (x) { return x.mid === c.mid; }).forEach(function (x) { var r = el('<div class="v3-pill"><span></span><button type="button">✕</button></div>'); r.firstChild.textContent = new Date(x.at).toLocaleString() + " · " + x.t.slice(0, 40); r.lastChild.setAttribute("aria-label", T("Cancel", "रद्द")); r.lastChild.addEventListener("click", function () { ls("pulse_sch_" + u(), (ls("pulse_sch_" + u()) || []).filter(function (y) { return y.id !== x.id; })); r.remove(); }); l.appendChild(r); });
  b.addEventListener("click", function () { var at = new Date(d.value).getTime(), a = ls("pulse_sch_" + u()) || []; if (!t.value.trim() || !(at > Date.now())) { K.toast(T("Write a message and pick a future time", "मैसेज लिखो और आगे का समय चुनो")); return; } if (a.length >= 30) return; a.push({ id: Date.now() + "" + a.length, mid: c.mid, uid: c.id, at: at, t: t.value.trim() }); ls("pulse_sch_" + u(), a); $("msgInput").value = ""; draft(c.mid, ""); s.close(); K.toast("🕐 " + T("Scheduled", "समय तय हो गया")); });
}
var sending = false;
export function runSchedule() { if (!K || !u() || sending || navigator.onLine === false) return; var k = "pulse_sch_" + u(), x = (ls(k) || []).filter(function (y) { return y.at <= Date.now(); })[0]; if (!x) return; sending = true; ls(k, (ls(k) || []).filter(function (y) { return y.id !== x.id; })); E2E.enc(x.t, x.uid).then(function (e) { return K.writeMsg({ mid: x.mid, id: x.uid }, { text: e }); }).then(function () { K.toast("🕐 " + T("Scheduled message sent", "तय मैसेज चला गया")); }).catch(function (e) { if (e && e.code !== "permission-denied") { var a = ls(k) || []; x.at = Date.now() + 60000; a.push(x); ls(k, a); } else K.toast(T("A scheduled message could not be sent", "एक तय मैसेज नहीं जा सका")); }).then(function () { sending = false; }); }

// ---- message ka star aur pin ----
function stars() { return ls("pulse_star_" + u()) || []; }
export function isStar(id) { return stars().some(function (x) { return x.id === id; }); }
export function star(c, m) { var a = stars(), n = a.filter(function (x) { return x.id !== m.id; }); if (n.length === a.length) n.unshift({ id: m.id, mid: c.mid, who: m.mine ? "" : c.name, t: String(m.text).slice(0, 300), at: m.at }); ls("pulse_star_" + u(), n.slice(0, 200)); K.toast(n.length > a.length ? T("Starred on this phone ⭐", "इसी फ़ोन पर स्टार किया ⭐") : T("Star removed", "स्टार हटाया")); }
export function starList(mid) { var s = sheet("⭐ " + T("Starred messages", "स्टार किए मैसेज"), "tall"), a = stars().filter(function (x) { return !mid || x.mid === mid; }); if (!a.length) { s.body.textContent = T("Nothing starred. Tap a message and choose ⭐.", "कुछ स्टार नहीं। मैसेज दबाओ और ⭐ चुनो।"); return; } a.forEach(function (x) { var d = el('<div class="v3-cm"><div><b></b><p></p><small></small></div></div>'); d.querySelector("b").textContent = x.who || T("You", "तुम"); d.querySelector("p").innerHTML = Fmt.html(x.t); d.querySelector("small").textContent = new Date(x.at).toLocaleString(); s.body.appendChild(d); }); }
export function pin(c, id) { return updateDoc(doc(K.db, "matches", c.mid), { pin: id || "", pinBy: u() }).catch(fail); }
export function pinBar(c, id, jump) {
  var old = $("pinBar"), m = id && (c.list || []).filter(function (x) { return x.id === id; })[0]; if (!id || (m && m.del)) { if (old) old.remove(); pinShown = ""; return; }
  var show = function (t) { var b = $("pinBar") || el('<button type="button" class="v3-pin" id="pinBar" data-notr></button>'); b.textContent = "📌 " + String(t).replace(/\s+/g, " ").slice(0, 90); b.onclick = function () { jump(id); }; if (!$("pinBar")) $("convo").insertBefore(b, $("convoBody")); pinShown = id; };
  if (m) show(m.text); else if (pinShown !== id) getDoc(doc(K.db, "matches", c.mid, "messages", id)).then(function (s) { if (!s.exists() || s.data().del) return; return E2E.dec(s.data().text).then(show); }).catch(function () {});
}

// ---- ishaare: dayein kheenchkar jawab, neeche jaane ka button, voice ki raftaar ----
export function gestures(reply) {
  var b = $("convoBody"), x0 = 0, y0 = 0, n = null, go = 0; if (b.dataset.g) return; b.dataset.g = "1";
  b.addEventListener("touchstart", function (e) { var t = e.touches[0]; n = e.target.closest(".bubble[data-mid]"); x0 = t.clientX; y0 = t.clientY; go = 0; }, { passive: true });
  b.addEventListener("touchmove", function (e) { if (!n) return; var t = e.touches[0], dx = t.clientX - x0, dy = Math.abs(t.clientY - y0); if (dy > 24 && go < 10) { n.style.transform = ""; n = null; return; } go = Math.max(0, Math.min(70, dx)); n.style.transform = go > 8 ? "translateX(" + go + "px)" : ""; }, { passive: true });
  b.addEventListener("touchend", function () { if (!n) return; n.style.transform = ""; if (go > 52) reply(n.dataset.mid); n = null; });
  var d = el('<button type="button" class="v3-down" id="toEnd" hidden>↓</button>'); d.setAttribute("aria-label", T("Go to newest", "सबसे नए पर जाओ")); $("convo").appendChild(d); d.addEventListener("click", function () { b.scrollTop = b.scrollHeight; }); b.addEventListener("scroll", function () { d.hidden = b.scrollHeight - b.scrollTop - b.clientHeight < 260; }, { passive: true });
}
export function speed(b) { var a = b.querySelector("audio"); if (!a) return; var v = [1, 1.5, 2], i = 0, s = el('<button type="button" class="v3-spd" data-notr>1×</button>'); s.setAttribute("aria-label", T("Playback speed", "चलाने की रफ़्तार")); s.addEventListener("click", function (e) { e.stopPropagation(); i = (i + 1) % 3; a.playbackRate = v[i]; s.textContent = v[i] + "×"; }); a.addEventListener("play", function () { a.playbackRate = v[i]; }); a.insertAdjacentElement("afterend", s); }
export function dayBar(host, at, prev) { var l = Fmt.dayLabel(at, Date.now(), hi()); if (prev && Fmt.dayLabel(prev, Date.now(), hi()) === l) return; var d = el('<div class="v3-day" data-notr></div>'); d.textContent = l; host.appendChild(d); }
