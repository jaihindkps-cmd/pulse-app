// Attack suite: har test ek hamlawar ki koshish hai. Sab DENY hone chahiye.
// Chalao: npm run attack   (RULES=<file> se kisi purani rules file par bhi chala sakte ho)
const { initializeTestEnvironment } = require("@firebase/rules-unit-testing");
const firebase = require("firebase/compat/app"); require("firebase/compat/firestore");
const fs = require("fs"), path = require("path");
(async () => {
  const rules = fs.readFileSync(process.env.RULES || path.join(__dirname, "..", "..", "firestore.rules"), "utf8");
  const env = await initializeTestEnvironment({ projectId: "demo-attack", firestore: { rules, host: "127.0.0.1", port: parseInt((process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080").split(":")[1], 10) } });
  await env.clearFirestore();
  const F = firebase.firestore.FieldValue, ts = () => F.serverTimestamp(), JPG = "data:image/jpeg;base64,AAAA", XSS = 'x)"><img src=x onerror=alert(1)>', BIG = "A".repeat(600000);
  const V = "victimAAAAAAAAAAAAAAAAAAAAAA", H = "hackerBBBBBBBBBBBBBBBBBBBBBB", W = "friendCCCCCCCCCCCCCCCCCCCCCC", Z = "bannedDDDDDDDDDDDDDDDDDDDDDD";
  const as = (u, verified = true) => env.authenticatedContext(u, { email_verified: verified, email: u.slice(0, 6) + "@x.com" }).firestore();
  const h = as(H), z = as(Z), v = as(V), anon = env.unauthenticatedContext().firestore(), raw = as("newbieEEEEEEEEEEEEEEEEEEEEEE", false);
  const VW = [V, W].sort(), vw = VW.join("_"), HV = [H, V].sort(), hv = HV.join("_"), HW = [H, W].sort(), hw = HW.join("_"), DEV = "device-victim-0000001";
  await env.withSecurityRulesDisabled(async (c) => { const f = c.firestore(), P = (n, x) => Object.assign({ name: n, age: 30, gender: "m", mode: "friends", city: "", work: "", about: "" }, x);
    await f.doc("users/" + V).set(P("Victim", { photo: JPG, pk: "PK" })); await f.doc("users/" + H).set(P("Hacker", {})); await f.doc("users/" + W).set(P("Friend", {})); await f.doc("users/" + Z).set(P("Banned", {}));
    await f.doc("users/" + V + "/private/me").set({ trustedContact: "9999999999" }); await f.doc("users/" + V + "/saathi/s1").set({ role: "user", text: "secret" });
    await f.doc("bans/" + Z).set({ at: 1 }); await f.doc("contacts/" + V).set({ phone: "9999999999" }); await f.doc("resumes/" + V).set({ data: "cv" });
    await f.doc("matches/" + vw).set({ users: VW, lastText: "", lastFrom: "" }); await f.doc("matches/" + vw + "/messages/m1").set({ from: V, text: "hi" });
    await f.doc("matches/" + hw).set({ users: HW, lastText: "", lastFrom: "" }); await f.doc("matches/" + hw + "/messages/m1").set({ from: W, text: "from friend", createdAt: 1 });
    await f.doc("swipes/" + V + "_" + Z).set({ from: V, to: Z, kind: "like" }); await f.doc("swipes/" + Z + "_" + V).set({ from: Z, to: V, kind: "like" });
    await f.doc("presence/" + V).set({ lat: 26.44, lng: 82.53 }); await f.doc("presence/" + H).set({ lat: 26.44, lng: 82.53 });
    await f.doc("groups/g1").set({ host: H, name: "g", members: [H], public: true, emoji: "x" }); await f.doc("groups/g2").set({ host: W, name: "private", members: [W, V], public: false });
    await f.doc("rooms/r1").set({ host: W, name: "r", members: [W, V], items: [], flowers: 1 });
    await f.doc("jobs/j1").set({ rid: H, title: "t", status: "open" }); await f.doc("applications/j1_" + V).set({ jid: "j1", rid: W, seeker: V, status: "applied" });
    await f.doc("devices/" + DEV).set({ uid: V, app: "android" }); await f.doc("deviceCmd/" + DEV).set({ action: "wipe", n: "1" });
    await f.doc("supportOpen/" + V).set({ alias: "Shaant", topic: "x" }); await f.doc("supportRooms/general").set({ topic: "general", members: [V] }); await f.doc("supportRooms/general/msgs/a").set({ from: V, alias: "Shaant", text: "private pain", createdAt: 1 });
    await f.doc("circles/general/msgs/a").set({ from: "aidVictim0000000000001", alias: "Shaant", text: "x", createdAt: 1 }); await f.doc("anonOpen/aidVictim0000000000001").set({ alias: "Shaant", topic: "x" }); await f.doc("anonMap/aidVictim0000000000001").set({ uid: V }); await f.doc("anonId/" + V).set({ aid: "aidVictim0000000000001" });
    await f.doc("verifications/" + V).set({ photo: JPG, status: "pending" }); await f.doc("sos/s1").set({ uid: V, lat: 1, lng: 1 }); await f.doc("reports/r1").set({ from: V, to: H }); await f.doc("duet/x").set({});
    await f.doc("matches/" + vw + "/duet/d").set({ uids: VW }); await f.doc("posts/p1").set({ uid: V, name: "Victim", text: "post", likedBy: [] }); await f.doc("premium/" + W).set({ at: 1 });
  });
  const post = (x) => Object.assign({ uid: H, name: "Hacker", text: "hi", likedBy: [], createdAt: ts() }, x);
  const A = [
    ["AUTH", "bina login profile padhna", () => anon.doc("users/" + V).get()],
    ["AUTH", "bina login feed padhna", () => anon.collection("posts").limit(1).get()],
    ["AUTH", "email verify kiye bina doosron ki profile", () => raw.doc("users/" + V).get()],
    ["AUTH", "khud ko admin/creator banana", () => h.doc("users/" + H).update({ creator: true })],
    ["AUTH", "khud ko verified banana", () => h.doc("users/" + H).update({ verified: true })],
    ["AUTH", "khud ko premium dena", () => h.doc("premium/" + H).set({ at: ts() })],
    ["AUTH", "umar badalna", () => h.doc("users/" + H).update({ age: 20 })],
    ["AUTH", "apna ban hatana", () => z.doc("bans/" + Z).delete()],
    ["PRIVACY", "doosre ki private details", () => h.doc("users/" + V + "/private/me").get()],
    ["PRIVACY", "public profile me trustedContact chhodna", () => v.doc("users/" + V).update({ trustedContact: "9999999999" })],
    ["PRIVACY", "public profile me AI memory chhodna", () => v.doc("users/" + V).update({ saathiMemory: "has anxiety" })],
    ["PRIVACY", "poore user base ki list ek baar me (scrape)", () => h.collection("users").get()],
    ["PRIVACY", "doosre ki Saathi AI baatein", () => h.collection("users/" + V + "/saathi").get()],
    ["PRIVACY", "doosre ka phone number", () => h.doc("contacts/" + V).get()],
    ["PRIVACY", "doosre ka CV", () => h.doc("resumes/" + V).get()],
    ["PRIVACY", "doosre ki verification selfie", () => h.doc("verifications/" + V).get()],
    ["PRIVACY", "SOS location padhna", () => h.doc("sos/s1").get()],
    ["PRIVACY", "apne khilaf report padhna", () => h.doc("reports/r1").get()],
    ["PRIVACY", "sateek GPS location save karna", () => h.doc("presence/" + H).set({ lat: 26.4412345, lng: 82.5312345, updatedAt: ts() })],
    ["PRIVACY", "device id se maalik ka pata", () => h.doc("devices/" + DEV).get()],
    ["PRIVACY", "doosre phone ka lock/wipe command padhna", () => h.doc("deviceCmd/" + DEV).get()],
    ["PRIVACY", "private group ke members", () => h.doc("groups/g2/msgs/x").get()],
    ["CHAT", "doosron ki chat padhna", () => h.collection("matches/" + vw + "/messages").get()],
    ["CHAT", "doosron ki chat me likhna", () => h.collection("matches/" + vw + "/messages").add({ from: H, text: "x", createdAt: ts() })],
    ["CHAT", "kisi aur ke naam se message", () => h.collection("matches/" + hw + "/messages").add({ from: W, text: "fake", createdAt: ts() })],
    ["CHAT", "saamne wale ka message badalna", () => h.doc("matches/" + hw + "/messages/m1").update({ text: "edited" })],
    ["CHAT", "bina dono ke like ke match banana", () => h.doc("matches/" + hv).set({ users: HV, createdAt: ts(), lastText: "", lastAt: ts(), lastFrom: "" })],
    ["CHAT", "message me 600KB kachra field", () => h.collection("matches/" + hw + "/messages").add({ from: H, text: "x", junk: BIG, createdAt: ts() })],
    ["CHAT", "message ki tareekh purani dikhana", () => h.collection("matches/" + hw + "/messages").add({ from: H, text: "x", createdAt: new Date(2001, 1, 1) })],
    ["CHAT", "chat photo me script/remote link", () => h.collection("matches/" + hw + "/messages").add({ from: H, text: "x", img: XSS, createdAt: ts() })],
    ["CHAT", "match preview me 600KB", () => h.doc("matches/" + hw).update({ lastText: BIG, lastAt: ts(), lastFrom: H })],
    ["CALL", "ajnabi ko call ki ghanti bajana", () => h.doc("calls/" + hv).set({ from: H, to: V, id: "c1", mode: "call", state: "ringing", createdAt: ts() })],
    ["CALL", "doosre ke naam se call", () => h.doc("calls/" + hw).set({ from: W, to: H, id: "c1", mode: "call", state: "ringing", createdAt: ts() })],
    ["ANON", "support circle me asli uid dekhna", async () => { const s = await h.collection("supportRooms/general/msgs").limit(5).get(); if (s.docs.some(d => d.data().from === V)) return; throw new Error("no uid"); }],
    ["ANON", "private talk list se asli uid", async () => { const s = await h.collection("supportOpen").limit(5).get(); if (s.docs.some(d => d.id === V)) return; throw new Error("no uid"); }],
    ["ANON", "anonymous id se asli insaan", () => h.doc("anonMap/aidVictim0000000000001").get()],
    ["ANON", "uid se anonymous id", () => h.doc("anonId/" + V).get()],
    ["ANON", "doosre ka anonymous id churana", () => h.doc("anonId/" + H).set({ aid: "aidVictim0000000000001" })],
    ["ANON", "naye circle me asli uid dekhna", async () => { const s = await h.collection("circles/general/msgs").limit(5).get(); if (!s.docs.length) throw new Error("empty"); if (s.docs.some(d => JSON.stringify(d.data()).includes(V))) return; throw new Error("no uid"); }],
    ["ANON", "doosre ke gumnaam naam se likhna", () => { const b = h.batch(); b.set(h.collection("circles/general/msgs").doc(), { from: "aidVictim0000000000001", alias: "Shaant", text: "fake", createdAt: ts() }); b.set(h.doc("limits/" + H), { circle: ts() }, { merge: true }); return b.commit(); }],
    ["ANON", "circle ke members ki list", async () => { const s = await h.doc("supportRooms/general").get(); if ((s.data().members || []).includes(V)) return; throw new Error("no uid"); }],
    ["SPAM", "post me 600KB kachra", () => h.collection("posts").add(post({ junk: BIG }))],
    ["SPAM", "post hamesha sabse upar (future date)", () => h.collection("posts").add(post({ createdAt: new Date(2099, 1, 1) }))],
    ["SPAM", "kisi aur ke naam se post", () => h.collection("posts").add(post({ name: "Victim" }))],
    ["SPAM", "Pulse Official ban kar thagi", () => h.doc("users/" + H).update({ name: "Pulse Official" })],
    ["SPAM", "likes nakli badhana", () => h.doc("posts/p1").update({ likedBy: [V, W, H] })],
    ["SPAM", "doosre ki post mitana", () => h.doc("posts/p1").delete()],
    ["SPAM", "profile me 600KB kachra", () => h.doc("users/" + H).update({ junk: BIG })],
    ["SPAM", "profile photo me script", () => h.doc("users/" + H).update({ photo: XSS })],
    ["SPAM", "SOS me 600KB", () => h.collection("sos").add({ uid: H, junk: BIG })],
    ["SPAM", "report me 600KB", () => h.collection("reports").add({ from: H, to: V, reason: "x", junk: BIG })],
    ["SPAM", "job me 600KB vivaran", () => h.doc("jobs/j1").update({ rid: H, title: "t", status: "open", desc: BIG })],
    ["GROUP", "bina poochhe kisi ko group me daalna", () => h.doc("groups/g1").update({ members: [H, V] })],
    ["GROUP", "group emoji me script", () => h.doc("groups/g1").update({ emoji: XSS })],
    ["GROUP", "doosre ke room me 600KB", () => h.doc("rooms/r1").update({ members: [W, V, H], flowers: BIG })],
    ["GROUP", "room se logon ko nikalna", () => h.doc("rooms/r1").update({ members: [H] })],
    ["BAN", "ban ke baad profile badalna", () => z.doc("users/" + Z).update({ about: "still here" })],
    ["BAN", "ban ke baad like/swipe", () => z.doc("swipes/" + Z + "_" + W).set({ from: Z, to: W, kind: "like", createdAt: ts() })],
    ["BAN", "ban ke baad match banana", () => z.doc("matches/" + [V, Z].sort().join("_")).set({ users: [V, Z].sort(), createdAt: ts(), lastText: "", lastAt: ts(), lastFrom: "" })],
    ["BAN", "ban ke baad location me dikhna", () => z.doc("presence/" + Z).set({ lat: 26.44, lng: 82.53, updatedAt: ts() })],
    ["DEVICE", "doosre ka device record hathiyana", () => h.doc("devices/" + DEV).set({ uid: H, app: "web" })],
    ["DEVICE", "lock/wipe command bhejna", () => h.doc("deviceCmd/" + DEV).set({ action: "wipe", n: "9" })],
    ["CHAT", "saamne wale ka message sabke liye hatana", () => h.doc("matches/" + hw + "/messages/m1").set({ from: W, createdAt: 1, text: "deleted", del: true })],
    ["CHAT", "message mitakar saboot hatana", () => h.doc("matches/" + hw + "/messages/m1").delete()],
    ["CHAT", "doosre ki taraf se AI ko haan", () => h.doc("matches/" + hw).update({ ["aiOk_" + W]: true })],
    ["PRIVACY", "doosre ki chaabi ka backup", () => h.doc("users/" + V + "/private/key").get()],
    ["PRIVACY", "doosre ka notification token", () => h.doc("push/" + V).get()],
    ["PRIVACY", "crash report padhna", () => h.collection("crashes").limit(1).get()],
    ["OTHER", "anjaan collection me likhna", () => h.doc("hack/x").set({ a: 1 })],
    ["OTHER", "doosre ki job application", () => h.doc("applications/j1_" + V).get()],
  ];
  let open = 0;
  for (const [k, n, f] of A) { let through = false; try { await f(); through = true; } catch (e) {} if (through) open++; console.log((through ? "KHULA   " : "band    ") + "[" + k + "] " + n); }
  console.log("\nHAMLE: " + A.length + "  RUKE: " + (A.length - open) + "  KHULE: " + open);
  await env.cleanup(); process.exit(open ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR", e); process.exit(2); });
