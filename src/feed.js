// Feed: photo, poll, #tag, @naam, reaction, comment, repost, save, edit, delete, follow, khoj aur suchna.
// Kram hamesha samay ka hai (sabse nayi pehle). Koi chhupa algorithm nahi, aur ant me saaf likha aata hai ki sab dekh liya.
import { doc, getDoc, getDocs, deleteDoc, setDoc, updateDoc, collection, query, where, orderBy, limit, startAfter, startAt, endAt, onSnapshot, serverTimestamp, writeBatch, increment, arrayRemove, deleteField, getCountFromServer } from "firebase/firestore";
import { addDoc, settle } from "./commit.js";
import * as Fmt from "./fmt.js";
import { T, hi, el, $, sheet, page, menu, ask, ls } from "./v3ui.js";
import qrcode from "qrcode-generator";
var K = null, unsubs = [], tab = "all", tag = "", saved = {}, following = {}, cards = {}, lastSnap = null, more = null, img = "", poll = null, isAi = false, off = null, quoteId = "";
export var RX = ["❤️", "😂", "😮", "😢", "👍", "🙏", "🔥"];
var PAGE = 20, WEB = "https://pulse-704e7.web.app/";
function u() { return K.uid(); }
function fail(e) { K.toast(K.errMsg(e)); }
function names(p) { return { uid: u(), name: K.me().name }; }

export function initFeed(ctx) {
  K = ctx; stopFeed(); saved = {}; following = {}; cards = {}; tab = "all"; tag = "";
  $("dailyQ") && K.dailyQuestion(); document.querySelectorAll("[data-en]").forEach(function (n) { n.textContent = n.getAttribute(hi() ? "data-hi" : "data-en"); }); chips(); composer();
  getDocs(query(collection(K.db, "users", u(), "saved"), limit(200))).then(function (s) { s.forEach(function (d) { saved[d.id] = 1; }); }).catch(function () {});
  unsubs.push(onSnapshot(query(collection(K.db, "follows"), where("from", "==", u()), limit(500)), function (s) { following = {}; s.forEach(function (d) { following[d.data().to] = 1; }); if (tab === "fol") listen(); }, function () {}));
  listen(); notices(); openLink();
}
export function stopFeed() { unsubs.forEach(function (f) { try { f(); } catch (e) {} }); unsubs = []; if (off) { off(); off = null; } }

// ---- upar ki patti: sab / following / saved / tag ----
function chips() {
  var f = $("feed"), c = $("feedChips"); if (!c) { c = el('<div class="v3-chips" id="feedChips" role="tablist" data-notr></div>'); f.parentNode.insertBefore(c, f); }
  c.innerHTML = ""; [["all", T("Latest", "सबसे नई")], ["fol", T("Following", "जिन्हें फ़ॉलो किया")], ["saved", T("Saved", "सेव की हुई")]].concat(tag ? [["tag", "#" + tag + " ✕"]] : []).forEach(function (x) {
    var b = el('<button type="button" role="tab"></button>'); b.textContent = x[1]; b.dataset.k = x[0]; b.classList.toggle("on", tab === x[0]); b.setAttribute("aria-selected", tab === x[0]);
    b.addEventListener("click", function () { if (x[0] === "tag") { tag = ""; tab = "all"; } else tab = x[0]; chips(); listen(); }); c.appendChild(b); });
}
function skeleton() { return '<div class="post sk"><i></i><i></i><i></i></div>'.repeat(3); }
function listen() {
  if (off) { off(); off = null; } var f = $("feed"); f.innerHTML = skeleton(); cards = {}; more = null; lastSnap = null; var my = tab + tag;
  if (tab === "saved") { getDocs(query(collection(K.db, "users", u(), "saved"), orderBy("at", "desc"), limit(40))).then(function (s) { saved = {}; s.docs.forEach(function (d) { saved[d.id] = 1; }); return Promise.all(s.docs.map(function (d) { return getDoc(doc(K.db, "posts", d.id)).catch(function () { return null; }); })); }).then(function (a) { if (my !== tab + tag) return; f.innerHTML = ""; a = a.filter(function (d) { return d && d.exists(); }); a.forEach(function (d) { put(d, f); }); if (!a.length) empty(T("Nothing saved yet. Tap 🔖 on a post.", "अभी कुछ सेव नहीं। पोस्ट पर 🔖 दबाओ।")); }).catch(fail); return; }
  var ids = Object.keys(following).slice(0, 29), q;
  if (tab === "fol" && !ids.length) { empty(T("Follow people to see their posts here. Tap 🔍 to find someone.", "लोगों को फ़ॉलो करो, उनकी पोस्ट यहाँ दिखेंगी। ढूँढने के लिए 🔍 दबाओ।")); return; }
  if (tab === "tag") q = query(collection(K.db, "posts"), where("tags", "array-contains", tag), limit(60));
  else q = query.apply(null, [collection(K.db, "posts")].concat(tab === "fol" ? [where("uid", "in", ids.concat(u()))] : [], [orderBy("createdAt", "desc"), limit(PAGE)]));
  var first = true;
  off = onSnapshot(q, function (snap) {
    if (my !== tab + tag) return; if (first) f.innerHTML = "";
    if (tab === "tag") { f.innerHTML = ""; snap.docs.slice().sort(function (a, b) { return K.ms(b.data({ serverTimestamps: "estimate" }).createdAt) - K.ms(a.data({ serverTimestamps: "estimate" }).createdAt); }).forEach(function (d) { put(d, f); }); tail(false); return; }
    snap.docChanges().forEach(function (ch) {
      if (ch.type === "removed") { var o = cards[ch.doc.id]; // limit se bahar gaya ho to rakho, sach me mita ho to hatao
        if (o && ch.doc.id && snap.docs.length < PAGE) { o.remove(); delete cards[ch.doc.id]; } return; }
      if (ch.type === "modified" && cards[ch.doc.id]) { var n = card(ch.doc); if (n) { cards[ch.doc.id].replaceWith(n); cards[ch.doc.id] = n; } return; }
      if (cards[ch.doc.id]) return; var c = card(ch.doc); if (!c) return; cards[ch.doc.id] = c;
      var at = +c.dataset.at, ref = [].filter.call(f.children, function (x) { return x.dataset.at && +x.dataset.at < at; })[0]; f.insertBefore(c, ref || f.querySelector(".v3-tail"));
    });
    if (first) { lastSnap = snap.docs[snap.docs.length - 1]; more = snap.docs.length === PAGE; first = false; }
    if (!Object.keys(cards).length) empty(tab === "fol" ? T("They haven't posted yet.", "उन्होंने अभी पोस्ट नहीं की।") : T("No posts yet. Write the first one ✍️", "अभी कोई पोस्ट नहीं। पहली तुम लिखो ✍️")); else { var e = f.querySelector(".empty"); if (e) e.remove(); tail(more); }
  }, function (e) { if (e.code === "failed-precondition") empty(T("This list is being prepared. Try again in a few minutes.", "यह सूची तैयार हो रही है। कुछ मिनट बाद देखो।")); else fail(e); });
}
function empty(t) { var f = $("feed"); f.innerHTML = '<div class="empty" data-notr></div>'; f.firstChild.textContent = t; }
function tail(has) {
  var f = $("feed"), t = f.querySelector(".v3-tail"); if (!t) { t = el('<div class="v3-tail" data-notr></div>'); f.appendChild(t); } t.innerHTML = ""; f.appendChild(t);
  if (!has) { t.textContent = T("✓ You're all caught up", "✓ सब देख लिया"); return; }
  var b = el('<button type="button" class="btn-outline"></button>'); b.textContent = T("Older posts", "पुरानी पोस्ट"); t.appendChild(b);
  b.addEventListener("click", function () { b.disabled = true; var ids = Object.keys(following).slice(0, 29); getDocs(query.apply(null, [collection(K.db, "posts")].concat(tab === "fol" ? [where("uid", "in", ids.concat(u()))] : [], [orderBy("createdAt", "desc"), startAfter(lastSnap), limit(PAGE)]))).then(function (s) { s.docs.forEach(function (d) { if (!cards[d.id]) put(d, f); }); lastSnap = s.docs[s.docs.length - 1] || lastSnap; more = s.docs.length === PAGE; tail(more); }).catch(function (e) { b.disabled = false; fail(e); }); });
}
function put(d, f) { var c = card(d); if (c) { cards[d.id] = c; f.insertBefore(c, f.querySelector(".v3-tail")); } }

// ---- ek post ----
function rxOf(p) { var c = {}, n = 0, seen = {}; Object.keys(p.rx || {}).forEach(function (k) { seen[k] = 1; c[p.rx[k]] = (c[p.rx[k]] || 0) + 1; n++; }); (p.likedBy || []).forEach(function (k) { if (!seen[k]) { c["❤️"] = (c["❤️"] || 0) + 1; n++; } }); return { n: n, top: Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 3).join(""), mine: (p.rx || {})[u()] || ((p.likedBy || []).indexOf(u()) >= 0 ? "❤️" : "") }; }
var IC = { c: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z"/></svg>', r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg>', s: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21Z"/></svg>', h: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.3-9.3-8.5C.9 9.4 2.4 6 5.6 6c1.9 0 3.2 1.1 4.4 2.5C11.2 7.1 12.5 6 14.4 6c3.2 0 4.7 3.4 2.9 6.5C19 16.7 12 21 12 21Z"/></svg>', x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5"/></svg>' };
export function card(d, bare) {
  var p = K.snapData(d); if (!p || K.blocked().has(p.uid) || hidden()[d.id] || (!bare && muted()[p.uid])) return null;
  var r = rxOf(p), at = K.ms(p.createdAt), n = el('<article class="post" data-notr data-pid="' + d.id + '" data-at="' + at + '"><div class="post-head"><button type="button" class="v3-who" data-uid="' + Fmt.esc(p.uid) + '"><span class="av-sm" style="background:' + K.g(p.uid) + '">' + K.ini(p.name) + '</span><span class="who"><span class="name">' + Fmt.esc(p.name) + '</span><span class="meta">' + K.ago(at) + (p.editedAt ? " · " + T("edited", "बदली गई") : "") + (p.ai ? ' · <b class="aim">✦ ' + T("Made with AI", "AI से बनी") + "</b>" : "") + '</span></span></button>' + (bare ? "" : '<button type="button" class="v3-dots" aria-label="' + T("Post options", "पोस्ट के विकल्प") + '">⋯</button>') + '</div></article>');
  K.paintPhoto(n.querySelector(".av-sm"), p.uid);
  if (p.text) { var t = el('<p class="post-text"></p>'); t.innerHTML = Fmt.html(p.text, { tags: true }); if (p.text.length > 260 || p.text.split("\n").length > 6) { t.classList.add("clip"); var m = el('<button type="button" class="v3-more"></button>'); m.textContent = T("Read more", "और पढ़ो"); m.addEventListener("click", function () { t.classList.remove("clip"); m.remove(); }); n.append(t, m); } else n.appendChild(t); }
  if (p.img && K.JPEG.test(p.img)) { var im = el('<img class="post-img" loading="lazy">'); im.alt = T("Photo by ", "फ़ोटो: ") + p.name; im.src = p.img; n.appendChild(im); var tm = 0; im.addEventListener("click", function () { if (tm) { clearTimeout(tm); tm = 0; if (!r.mine) react(d.ref, p, "❤️"); im.classList.remove("beat"); void im.offsetWidth; im.classList.add("beat"); return; } tm = setTimeout(function () { tm = 0; K.viewImg(p.img); }, 260); }); }
  if (p.poll) n.appendChild(pollBox(d, p));
  if (p.qid) { var q = el('<div class="v3-quote"></div>'); q.textContent = "…"; n.appendChild(q); getDoc(doc(K.db, "posts", p.qid)).then(function (s) { if (!s.exists() || K.blocked().has(s.data().uid)) { q.textContent = T("The original post is not available.", "मूल पोस्ट उपलब्ध नहीं है।"); return; } var c = card(s, true); q.innerHTML = ""; if (c) { q.appendChild(c); q.addEventListener("click", function (e) { if (!e.target.closest("button,a,img")) openPost(p.qid); }); } }).catch(function () { q.textContent = ""; }); }
  if (bare) return n;
  var a = el('<div class="post-actions"><button type="button" class="act like' + (r.mine ? " liked" : "") + '" aria-label="' + T("React", "पसंद") + '" aria-pressed="' + !!r.mine + '">' + (r.mine && r.mine !== "❤️" ? '<em>' + r.mine + "</em>" : IC.h) + '<span class="cnt">' + Fmt.short(r.n) + '</span></button><button type="button" class="act cm" aria-label="' + T("Comments", "कमेंट") + '">' + IC.c + '<span class="cnt">' + Fmt.short(p.cc || 0) + '</span></button><button type="button" class="act rp" aria-label="' + T("Repost", "आगे पोस्ट करो") + '">' + IC.r + '</button><button type="button" class="act sv' + (saved[d.id] ? " on" : "") + '" aria-label="' + T("Save", "सेव") + '">' + IC.s + '</button><button type="button" class="act sh" aria-label="' + T("Share", "शेयर") + '">' + IC.x + "</button></div>");
  if (r.n && r.top !== "❤️") { var tp = el('<div class="v3-top"></div>'); tp.textContent = r.top; n.appendChild(tp); } n.appendChild(a);
  var like = a.querySelector(".like"), hold = 0, held = false;
  var pick = function () { held = true; var s = el('<div class="v3-rx" role="menu"></div>'); RX.forEach(function (e) { var b = el('<button type="button" role="menuitem"></button>'); b.textContent = e; b.addEventListener("click", function (ev) { ev.stopPropagation(); s.remove(); react(d.ref, p, r.mine === e ? "" : e); }); s.appendChild(b); }); document.querySelectorAll(".v3-rx").forEach(function (x) { x.remove(); }); a.appendChild(s); setTimeout(function () { document.addEventListener("click", function z() { s.remove(); document.removeEventListener("click", z); }); }, 0); };
  like.addEventListener("pointerdown", function () { held = false; hold = setTimeout(pick, 380); }); ["pointerup", "pointerleave", "pointercancel"].forEach(function (x) { like.addEventListener(x, function () { clearTimeout(hold); }); }); like.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  like.addEventListener("click", function (e) { if (held) { e.stopPropagation(); held = false; return; } react(d.ref, p, r.mine ? "" : "❤️"); });
  a.querySelector(".cm").addEventListener("click", function () { comments(d.id, p); });
  a.querySelector(".rp").addEventListener("click", function () { quoteId = p.qid && !p.text ? p.qid : d.id; paintAttach(); K.showTab("feed"); $("composerText").focus(); K.toast(T("Add your words, then tap Post", "अपने शब्द लिखो, फिर Post दबाओ")); });
  a.querySelector(".sv").addEventListener("click", function () { var on = !saved[d.id], b = this, ref = doc(K.db, "users", u(), "saved", d.id); (on ? setDoc(ref, { at: serverTimestamp() }) : deleteDoc(ref)).then(function () { if (on) saved[d.id] = 1; else delete saved[d.id]; b.classList.toggle("on", on); K.toast(on ? T("Saved. Only you can see this.", "सेव हो गई। सिर्फ़ तुम देख सकते हो।") : T("Removed from saved", "सेव से हटाई")); }).catch(fail); });
  a.querySelector(".sh").addEventListener("click", function () { share(WEB + "?p=" + d.id, p.name + T(" on Pulse: ", " Pulse पर: ") + p.text.slice(0, 80)); });
  n.querySelector(".v3-dots").addEventListener("click", function () { postMenu(d, p); }); return n;
}
export function share(link, text) { if (navigator.share) navigator.share({ text: text + " " + link }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { K.toast(T("Link copied", "लिंक कॉपी हुआ")); }); }
function react(ref, p, e) { var x = {}; x["rx." + u()] = e || deleteField(); if (!e || (p.likedBy || []).indexOf(u()) >= 0) x.likedBy = arrayRemove(u()); updateDoc(ref, x).then(function () { if (e) notify(p.uid, "like", ref.id, e + " " + p.text); }).catch(fail); }
function pollBox(d, p) {
  var v = p.pv || {}, mine = v[u()], tot = Object.keys(v).length, b = el('<div class="v3-poll" role="group"></div>');
  p.poll.forEach(function (o, i) { var n = Object.keys(v).filter(function (k) { return v[k] === i; }).length, pc = tot ? Math.round(n / tot * 100) : 0, x = el('<button type="button"><i></i><span></span><b></b></button>'); x.querySelector("span").textContent = (mine === i ? "✓ " : "") + o; if (mine !== undefined) { x.querySelector("i").style.width = pc + "%"; x.querySelector("b").textContent = pc + "%"; } x.classList.toggle("on", mine === i); x.addEventListener("click", function () { var y = {}; y["pv." + u()] = mine === i ? deleteField() : i; updateDoc(d.ref, y).catch(fail); }); b.appendChild(x); });
  var s = el("<small></small>"); s.textContent = tot + " " + T(tot === 1 ? "vote" : "votes", "वोट") + " · " + T("not anonymous", "गुप्त नहीं"); b.appendChild(s); return b;
}
function hidden() { return ls("pulse_hideposts") || {}; }
function muted() { return ls("pulse_mutepeople") || {}; }
function postMenu(d, p) {
  var mine = p.uid === u(), gone = function () { var c = cards[d.id]; if (c) c.remove(); };
  menu(T("Post", "पोस्ट"), mine ? [
    ["✏️", T("Edit", "बदलो"), function () { var s = sheet(T("Edit post", "पोस्ट बदलो")), t = el('<textarea rows="5" maxlength="500" class="v3-in"></textarea>'), b = el('<button type="button" class="btn-grad v3-wide"></button>'); t.value = p.text; t.setAttribute("aria-label", T("Post text", "पोस्ट")); b.textContent = T("Save", "सेव करो"); b.addEventListener("click", function () { var x = t.value.trim().slice(0, 500); if (!x) return; b.disabled = true; K.autoFlag(x, "post"); updateDoc(d.ref, { text: x, tags: Fmt.tagsOf(x), editedAt: serverTimestamp() }).then(s.close).catch(function (e) { b.disabled = false; fail(e); }); }); s.body.append(t, b); t.focus(); }],
    ["🗑", T("Delete", "मिटाओ"), function () { ask(T("Delete this post?", "यह पोस्ट मिटानी है?"), T("Its comments and reactions go too. This can't be undone.", "इसके कमेंट और पसंद भी चले जाएँगे। यह वापस नहीं होगा।"), T("Delete", "मिटाओ"), function () { wipePost(d.ref).then(function () { gone(); K.toast(T("Post deleted", "पोस्ट मिट गई")); }).catch(fail); }); }, "bad"]
  ] : [
    [following[p.uid] ? "➖" : "➕", (following[p.uid] ? T("Unfollow ", "अनफ़ॉलो: ") : T("Follow ", "फ़ॉलो: ")) + p.name, function () { follow(p.uid, !following[p.uid]); }],
    ["🙈", T("Hide this post", "यह पोस्ट छुपाओ"), function () { var h = hidden(); h[d.id] = 1; ls("pulse_hideposts", h); gone(); }],
    ["🔇", T("Mute ", "म्यूट: ") + p.name, function () { var h = muted(); h[p.uid] = p.name; ls("pulse_mutepeople", h); listen(); K.toast(T("Muted. They won't know. Undo it in Settings.", "म्यूट किया। उन्हें पता नहीं चलेगा। सेटिंग्स से वापस कर सकते हो।")); }],
    ["🚩", T("Report", "शिकायत करो"), function () { report(p.uid, "post " + d.id); }, "bad"]
  ]);
}
export function report(uid, what) {
  menu(T("What's wrong?", "क्या गलत है?"), [["💸", T("Scam or asks for money", "ठगी या पैसे माँगना")], ["🎭", T("Fake profile", "नकली प्रोफ़ाइल")], ["🤬", T("Abuse or hate", "गाली या नफ़रत")], ["🔞", T("Nudity or a minor", "अश्लील या नाबालिग")], ["🤖", T("AI content without a label", "बिना लेबल AI सामग्री")], ["📢", T("Spam", "स्पैम")]].map(function (x, i) { var en = ["Scam/money", "Fake profile", "Abuse/hate", "Nudity/minor", "Unlabelled AI", "Spam"][i]; return [x[0], x[1], function () { if (!K.rate("report", 5, 600000)) return; addDoc(collection(K.db, "reports"), { from: u(), to: uid, reason: (en + ": " + what).slice(0, 180), createdAt: serverTimestamp() }).then(function () { K.toast(T("Report sent. Thank you.", "शिकायत भेज दी। शुक्रिया।")); }).catch(fail); }]; }));
}
function wipePost(ref) { return getDocs(query(collection(ref, "comments"), limit(200))).then(function (s) { return Promise.all(s.docs.map(function (d) { return deleteDoc(d.ref).catch(function () {}); })); }).catch(function () {}).then(function () { return deleteDoc(ref); }); }

// ---- comment ----
export function comments(pid, p) {
  var s = sheet(T("Comments", "कमेंट"), "tall"), l = el('<div class="v3-cl" aria-live="polite"></div>'), f = el('<form class="v3-ci"><input maxlength="300" autocomplete="off"><button type="submit" class="send-btn">➤</button></form>'), i = f.querySelector("input"), pr = doc(K.db, "posts", pid); i.placeholder = T("Write a comment", "कमेंट लिखो"); i.setAttribute("aria-label", i.placeholder); f.querySelector("button").setAttribute("aria-label", T("Send", "भेजो")); s.body.append(l, f); l.textContent = "…";
  s.onclose = onSnapshot(query(collection(pr, "comments"), orderBy("createdAt", "desc"), limit(100)), function (q) {
    l.innerHTML = ""; var a = q.docs.slice().reverse().filter(function (d) { return !K.blocked().has(d.data().uid); }); if (!a.length) l.textContent = T("No comments yet. Say something kind.", "अभी कोई कमेंट नहीं। कुछ अच्छा लिखो।");
    a.forEach(function (d) { var c = K.snapData(d), n = el('<div class="v3-cm"><span class="av-sm" data-uid="' + Fmt.esc(c.uid) + '" style="background:' + K.g(c.uid) + '">' + K.ini(c.name) + '</span><div><b></b><p></p><small></small></div></div>'); K.paintPhoto(n.querySelector(".av-sm"), c.uid); n.querySelector("b").textContent = c.name; n.querySelector("p").innerHTML = Fmt.html(c.text, { tags: true }); var sm = n.querySelector("small"); sm.textContent = K.ago(K.ms(c.createdAt)) + "  ";
      var add = function (t, g) { var b = el('<button type="button"></button>'); b.textContent = t; b.addEventListener("click", g); sm.appendChild(b); }; if (c.uid !== u()) add(T("Reply", "जवाब"), function () { getDoc(doc(K.db, "users", c.uid)).then(function (x) { var h = x.exists() && x.data().un; i.value = (h ? "@" + h : c.name + ",") + " " + i.value; i.focus(); }); });
      if (c.uid === u() || p.uid === u()) add(T("Delete", "मिटाओ"), function () { var b = writeBatch(K.db); b.delete(d.ref); b.update(pr, { cc: increment(-1), lc: d.id }); b.commit().catch(fail); }); if (c.uid !== u()) add(T("Report", "शिकायत"), function () { report(c.uid, "comment " + pid + "/" + d.id); }); l.appendChild(n); }); l.scrollTop = l.scrollHeight;
  }, fail);
  f.addEventListener("submit", function (e) { e.preventDefault(); var t = i.value.trim().slice(0, 300); if (!t || !K.rate("cmt", 6, 60000)) return; i.value = ""; K.autoFlag(t, "comment"); var c = doc(collection(pr, "comments")), b = writeBatch(K.db); b.set(c, Object.assign(names(), { text: t, createdAt: serverTimestamp() })); b.update(pr, { cc: increment(1), lc: c.id }); b.set(doc(K.db, "limits", u()), { cmt: serverTimestamp() }, { merge: true });
    settle(b.commit(), c).then(function () { notify(p.uid, "cmt", pid, t); }).catch(function (e) { i.value = i.value || t; K.toast(e.code === "permission-denied" ? T("Wait a few seconds between comments", "दो कमेंट के बीच कुछ सेकंड रुको") : K.errMsg(e)); }); });
}

// ---- likhna ----
function composer() {
  var ta = $("composerText"), foot = $("postBtn").parentNode; if ($("cmpTools")) { paintAttach(); return; }
  var t = el('<div class="v3-tools" id="cmpTools" data-notr></div>'), inp = el('<input type="file" id="postPhoto" accept="image/*" hidden>'), att = el('<div id="cmpAtt" data-notr></div>'); foot.insertBefore(t, foot.firstChild); foot.parentNode.insertBefore(att, foot); foot.parentNode.appendChild(inp);
  var b = function (ic, lb, f) { var x = el('<button type="button"></button>'); x.textContent = ic; x.title = lb; x.setAttribute("aria-label", lb); x.addEventListener("click", f); t.appendChild(x); return x; };
  b("📷", T("Add a photo", "फ़ोटो जोड़ो"), function () { inp.click(); }).id = "cmpPhoto"; b("📊", T("Add a poll", "पोल जोड़ो"), function () { poll = poll ? null : ["", ""]; paintAttach(); }).id = "cmpPoll"; b("✦", T("Label as made with AI", "AI से बनी का लेबल"), function () { isAi = !isAi; paintAttach(); }).id = "cmpAi";
  inp.addEventListener("change", function () { var f = inp.files[0]; inp.value = ""; if (!f) return; var go = function (m, q) { return K.shrink(f, m, q); }; go(1080, .66).then(function (d) { return d.length > 160000 ? go(860, .55) : d; }).then(function (d) { return d.length > 160000 ? go(640, .5) : d; }).then(function (d) { if (d.length > 165000) throw new Error(T("This photo is too large", "यह फ़ोटो बहुत बड़ी है")); img = d; paintAttach(); }).catch(fail); });
  ta.addEventListener("input", ready);
}
function ready() { var t = $("composerText").value.trim(); $("postBtn").disabled = !(t || img || quoteId) || !!(poll && (!t || poll.filter(function (x) { return x.trim(); }).length < 2)); }
function paintAttach() {
  var a = $("cmpAtt"); if (!a) return; a.innerHTML = ""; $("cmpAi").classList.toggle("on", isAi); $("cmpPoll").classList.toggle("on", !!poll);
  if (img) { var x = el('<div class="v3-pv"><img alt=""><button type="button">✕</button></div>'); x.querySelector("img").src = img; x.querySelector("button").setAttribute("aria-label", T("Remove photo", "फ़ोटो हटाओ")); x.querySelector("button").addEventListener("click", function () { img = ""; paintAttach(); }); a.appendChild(x); }
  if (quoteId) { var q = el('<div class="v3-pill"><span></span><button type="button">✕</button></div>'); q.firstChild.textContent = "↻ " + T("Reposting", "आगे पोस्ट कर रहे हो"); q.lastChild.setAttribute("aria-label", T("Cancel", "रद्द")); q.lastChild.addEventListener("click", function () { quoteId = ""; paintAttach(); }); a.appendChild(q); }
  if (poll) { poll.forEach(function (o, i) { var n = el('<input class="v3-in" maxlength="60">'); n.placeholder = T("Option ", "विकल्प ") + (i + 1); n.setAttribute("aria-label", n.placeholder); n.value = o; n.addEventListener("input", function () { poll[i] = n.value; ready(); }); a.appendChild(n); }); if (poll.length < 4) { var m = el('<button type="button" class="v3-more"></button>'); m.textContent = "+ " + T("Add option", "विकल्प जोड़ो"); m.addEventListener("click", function () { poll.push(""); paintAttach(); }); a.appendChild(m); } }
  if (isAi) { var z = el('<div class="v3-pill"><span></span></div>'); z.firstChild.textContent = "✦ " + T("Will show “Made with AI”", "“AI से बनी” दिखेगा"); a.appendChild(z); } ready();
}
export function submitPost(done) {
  var ta = $("composerText"), t = ta.value.trim().slice(0, 500), d = Object.assign(names(), { text: t, likedBy: [], createdAt: serverTimestamp() }), tg = Fmt.tagsOf(t);
  if (poll) { var o = poll.map(function (x) { return x.trim().slice(0, 60); }).filter(Boolean); if (o.length > 1) d.poll = o; } if (img) d.img = img; if (tg.length) d.tags = tg; if (isAi) d.ai = true; if (quoteId) d.qid = quoteId;
  K.autoFlag(t, "post"); return addDoc(collection(K.db, "posts"), d).then(function (r) { ta.value = ""; ta.style.height = "auto"; $("charCount").textContent = "0/500"; img = ""; poll = null; isAi = false; quoteId = ""; paintAttach(); K.toast(T("Posted 🎉", "पोस्ट हो गई 🎉")); K.bump("cPosts"); Fmt.mentionsOf(t).forEach(function (h) { getDoc(doc(K.db, "handles", h)).then(function (s) { if (s.exists()) notify(s.data().uid, "men", r.id, t); }).catch(function () {}); }); });
}
export function openPost(pid) { getDoc(doc(K.db, "posts", pid)).then(function (d) { var c = d.exists() && card(d); if (!c) { K.toast(T("This post is not available", "यह पोस्ट उपलब्ध नहीं है")); return; } var p = page(T("Post", "पोस्ट")); p.body.appendChild(c); }).catch(fail); }
function openLink() { try { var p = sessionStorage.getItem("pulse_p"); if (p) { sessionStorage.removeItem("pulse_p"); openPost(p); } var a = sessionStorage.getItem("pulse_u"); if (a) { sessionStorage.removeItem("pulse_u"); byHandle(a); } } catch (e) {} }
(function () { try { var q = new URLSearchParams(location.search), p = q.get("p"), a = q.get("u"); if (p && /^[A-Za-z0-9]{8,40}$/.test(p)) sessionStorage.setItem("pulse_p", p); if (a && /^[a-z0-9_]{3,20}$/.test(a)) sessionStorage.setItem("pulse_u", a); if (p || a) history.replaceState(null, "", location.pathname); } catch (e) {} })();

// ---- follow, @naam, khoj ----
export function isFollowing(x) { return !!following[x]; }
export function follow(x, on) { var r = doc(K.db, "follows", u() + "_" + x); return (on ? setDoc(r, { from: u(), to: x, createdAt: serverTimestamp() }) : deleteDoc(r)).then(function () { if (on) { following[x] = 1; notify(x, "fol"); } else delete following[x]; K.toast(on ? T("Following", "फ़ॉलो किया") : T("Unfollowed", "अनफ़ॉलो किया")); }).catch(function (e) { fail(e); throw e; }); }
export function byHandle(h) { getDoc(doc(K.db, "handles", String(h).toLowerCase())).then(function (s) { if (s.exists()) K.openProfile(s.data().uid); else K.toast(T("No one has that username", "इस नाम का कोई नहीं है")); }).catch(fail); }
export function setHandle(h) {
  h = String(h || "").trim().toLowerCase().replace(/^@/, ""); var old = K.me().un || "", b = writeBatch(K.db); if (h === old) return Promise.resolve();
  if (h && !Fmt.handleOk(h)) return Promise.reject(new Error(T("Use 3 to 20 letters, numbers or _ (English)", "3 से 20 अंग्रेज़ी अक्षर, अंक या _ रखो")));
  if (old) b.delete(doc(K.db, "handles", old)); if (h) b.set(doc(K.db, "handles", h), { uid: u(), at: serverTimestamp() }); b.update(doc(K.db, "users", u()), { un: h });
  return b.commit().then(function () { K.me().un = h; }).catch(function (e) { throw e.code === "permission-denied" ? new Error(T("That username is taken", "यह नाम किसी और के पास है")) : e; });
}
export function openSearch() {
  var p = page(T("Search", "खोजो")), i = el('<input type="search" class="v3-in" maxlength="40" id="v3Search">'), o = el('<div aria-live="polite" id="v3Found"></div>'), tm = 0, my = 0; i.placeholder = T("Name, @username or #tag", "नाम, @यूज़रनेम या #टैग"); i.setAttribute("aria-label", i.placeholder); p.body.append(i, o); i.focus();
  var person = function (id, x) { var r = el('<button type="button" class="v3-row" data-uid="' + Fmt.esc(id) + '"><span class="av-sm" style="background:' + K.g(id) + '">' + K.ini(x.name) + '</span><span><b></b><small></small></span></button>'); r.querySelector("b").textContent = x.name + (x.verified ? " ✔️" : ""); r.querySelector("small").textContent = [x.un ? "@" + x.un : "", x.city].filter(Boolean).join(" · "); if (x.photo && K.JPEG.test(x.photo)) { var a = r.querySelector(".av-sm"); a.style.background = "center/cover url(" + x.photo + ")"; a.textContent = ""; } return r; };
  i.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () {
    var q = i.value.trim(), n = ++my; o.innerHTML = ""; if (q.length < 2) return;
    if (q[0] === "#") { var b = el('<button type="button" class="v3-row"><i>#</i><span></span></button>'); b.lastChild.textContent = T("Posts tagged ", "इस टैग की पोस्ट: ") + q; b.addEventListener("click", function () { p.close(); openTag(q.slice(1)); }); o.appendChild(b); return; }
    var A = q.replace(/^@/, "").toLowerCase(), N = q.charAt(0).toUpperCase() + q.slice(1), pre = function (k, v) { return getDocs(query(collection(K.db, "users"), orderBy(k), startAt(v), endAt(v + "\uf8ff"), limit(15))).then(function (s) { return s.docs; }).catch(function () { return []; }); };
    Promise.all([/^[a-z0-9_]+$/.test(A) ? pre("un", A) : [], q[0] === "@" ? [] : pre("name", N), q[0] === "@" || N === q ? [] : pre("name", q)]).then(function (r) { if (n !== my) return; var seen = {}; [].concat.apply([], r).forEach(function (d) { var x = d.data(); if (seen[d.id] || x.hidden || K.blocked().has(d.id)) return; seen[d.id] = 1; o.appendChild(person(d.id, x)); }); if (!o.children.length) o.textContent = T("No one found. Try the start of the name.", "कोई नहीं मिला। नाम के शुरू के अक्षर लिखो।"); });
  }, 300); });
}
export function openTag(t) { tag = String(t).toLowerCase(); tab = "tag"; document.querySelectorAll(".v3-page,.v3-sheet").forEach(function (x) { x.close && x.close(); }); K.showTab("feed"); chips(); listen(); }
document.addEventListener("click", function (e) { if (!K) return; var a = e.target.closest && e.target.closest("a.tag"); if (!a) return; e.preventDefault(); e.stopPropagation(); if (a.dataset.tag) openTag(a.dataset.tag); else byHandle(a.dataset.un); }, true);

// ---- profile ka hissa ----
export function profileExtras(uid, x, host) {
  var mine = uid === u(), w = el('<div class="v3-pf" data-notr></div>'); host.appendChild(w); if (x.un) { var h = el('<div class="v3-un"></div>'); h.textContent = "@" + x.un; w.appendChild(h); }
  var r = el('<div class="jrow"></div>'); w.appendChild(r);
  if (!mine) { var f = el('<button type="button" class="btn-grad" id="pfFollow"></button>'), pt = function () { f.textContent = following[uid] ? T("✓ Following", "✓ फ़ॉलो कर रहे हो") : T("+ Follow", "+ फ़ॉलो करो"); }; pt(); f.addEventListener("click", function () { f.disabled = true; follow(uid, !following[uid]).catch(function () {}).then(function () { f.disabled = false; pt(); }); }); r.appendChild(f); }
  else { var n = el('<div class="v3-un"></div>'); w.insertBefore(n, r); Promise.all(["to", "from"].map(function (k) { return getCountFromServer(query(collection(K.db, "follows"), where(k, "==", u()))).then(function (s) { return s.data().count; }).catch(function () { return "–"; }); })).then(function (c) { n.textContent = c[0] + " " + T("followers", "फ़ॉलोअर") + " · " + c[1] + " " + T("following", "फ़ॉलो कर रहे हो") + " · " + T("only you see these numbers", "ये गिनती सिर्फ़ तुम्हें दिखती है"); }); }
  if (x.un) { var q = el('<button type="button" class="btn-outline"></button>'); q.textContent = T("QR code", "QR कोड"); q.addEventListener("click", function () { qr(x.un, x.name); }); r.appendChild(q); }
  var l = el("<div></div>"); w.appendChild(l); getDocs(query(collection(K.db, "posts"), where("uid", "==", uid), orderBy("createdAt", "desc"), limit(10))).then(function (s) { if (s.docs.length) { var t = el('<div class="sub-h"></div>'); t.textContent = T("Posts", "पोस्ट"); l.appendChild(t); } s.docs.forEach(function (d) { var c = card(d, true); if (c) { c.addEventListener("click", function (e) { if (!e.target.closest("a,button,img")) openPost(d.id); }); l.appendChild(c); } }); }).catch(function () {});
}
export function qr(un, name) { var link = WEB + "?u=" + un, c = qrcode(0, "M"); c.addData(link); c.make(); var s = sheet(name), d = el('<div class="v3-qr" role="img"></div>'); d.setAttribute("aria-label", "QR " + link); d.innerHTML = c.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); var t = el("<p></p>"); t.textContent = "@" + un + " · " + T("Scan with any camera", "किसी भी कैमरे से स्कैन करो"); var b = el('<button type="button" class="btn-grad v3-wide"></button>'); b.textContent = T("Share link", "लिंक शेयर करो"); b.addEventListener("click", function () { share(link, name + T(" is on Pulse", " Pulse पर है")); }); s.body.append(d, t, b); }

// ---- suchna ----
function notify(to, k, pid, t) { if (!to || to === u()) return; var d = { k: k, from: u(), name: K.me().name, at: serverTimestamp() }; if (pid) d.pid = pid; if (t) d.t = String(t).slice(0, 80); setDoc(doc(K.db, "notices", to, "items", k + "_" + u() + "_" + (pid || "x")), d).catch(function () {}); }
var bell = [];
function notices() { unsubs.push(onSnapshot(query(collection(K.db, "notices", u(), "items"), orderBy("at", "desc"), limit(60)), function (s) { bell = s.docs.map(function (d) { return Object.assign({ id: d.id }, K.snapData(d)); }).filter(function (x) { return !K.blocked().has(x.from) && !muted()[x.from]; }); var seen = ls("pulse_bell_" + u()) || 0, n = bell.filter(function (x) { return K.ms(x.at) > seen; }).length, d = $("bellDot"); if (d) { d.hidden = !n; d.textContent = n > 9 ? "9+" : n; } }, function () {})); }
export function openNotices() {
  var p = page(T("Notifications", "सूचनाएँ")), seen = ls("pulse_bell_" + u()) || 0; ls("pulse_bell_" + u(), Date.now()); $("bellDot").hidden = true;
  if (!bell.length) { p.body.innerHTML = '<div class="empty"></div>'; p.body.firstChild.textContent = T("Nothing yet. Likes, comments and new followers show up here.", "अभी कुछ नहीं। लाइक, कमेंट और नए फ़ॉलोअर यहाँ दिखेंगे।"); return; }
  var c = el('<button type="button" class="v3-more"></button>'); c.textContent = T("Clear all", "सब हटाओ"); c.addEventListener("click", function () { Promise.all(bell.map(function (x) { return deleteDoc(doc(K.db, "notices", u(), "items", x.id)); })).then(p.close).catch(fail); }); p.body.appendChild(c);
  bell.forEach(function (x) { var say = { like: T("reacted to your post", "को तुम्हारी पोस्ट पसंद आई"), cmt: T("commented on your post", "ने तुम्हारी पोस्ट पर कमेंट किया"), fol: T("started following you", "अब तुम्हें फ़ॉलो करते हैं"), men: T("mentioned you", "ने तुम्हारा ज़िक्र किया") }[x.k], r = el('<button type="button" class="v3-row' + (K.ms(x.at) > seen ? " new" : "") + '"><span class="av-sm" style="background:' + K.g(x.from) + '">' + K.ini(x.name) + '</span><span><b></b> <span></span><small></small></span></button>'); K.paintPhoto(r.querySelector(".av-sm"), x.from); r.querySelector("b").textContent = x.name; r.querySelector("b + span").textContent = say; r.querySelector("small").textContent = (x.t ? x.t + " · " : "") + K.ago(K.ms(x.at)); r.addEventListener("click", function () { if (x.k === "fol") K.openProfile(x.from); else openPost(x.pid); }); p.body.appendChild(r); });
}
export function mutedPeople() { return muted(); }
export function unmute(id) { var m = muted(); delete m[id]; ls("pulse_mutepeople", m); listen(); }
