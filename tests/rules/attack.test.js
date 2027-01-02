// Attack suite: har test ek hamlawar ki koshish hai. Sab DENY hone chahiye.
// Chalao: npm run attack   (RULES=<file> se kisi purani rules file par bhi chala sakte ho)
const { initializeTestEnvironment } = require("@firebase/rules-unit-testing");
const firebase = require("firebase/compat/app"); require("firebase/compat/firestore");
const sha = (x) => require("crypto").createHash("sha256").update(x).digest("hex"); const fs = require("fs"), path = require("path");
(async () => {
  const rules = fs.readFileSync(process.env.RULES || path.join(__dirname, "..", "..", "firestore.rules"), "utf8").replace(/myHash\(\) == '[a-f0-9]{64}'/, "myHash() == '" + sha("owner@pulse.test") + "'");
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
  await env.withSecurityRulesDisabled(async (c) => { const f = c.firestore(), P1 = f.doc("posts/p2pollAAAA"); await P1.set({ uid: V, name: "Victim", text: "poll", likedBy: [], poll: ["a", "b"], pv: { [W]: 0 }, rx: { [W]: "👍" }, cc: 1, lc: "c1" }); await P1.collection("comments").doc("c1").set({ uid: W, name: "Friend", text: "x", createdAt: 1 });
    await f.doc("handles/victim_1").set({ uid: V }); await f.doc("follows/" + W + "_" + V).set({ from: W, to: V }); await f.doc("notices/" + V + "/items/a").set({ k: "like", from: W }); await f.doc("notes/" + V).set({ text: "raaz" }); await f.doc("users/" + V + "/private/prefs").set({ j: "{}" }); await f.doc("users/" + V + "/saved/p1").set({ at: 1 });
    await f.doc("stories/s9").set({ uid: V, name: "Victim", mode: "friends", text: "x" }); await f.doc("stories/s9/views/" + W).set({ u: W, name: "Friend", e: "" }); await f.doc("matches/" + hw + "/messages/vo1").set({ from: W, text: "p", img: "e2m1:abc", vo: true, createdAt: 1 }); await f.doc("matches/" + vw + "/votes/m1_" + V).set({ m: "m1", u: V, o: 0 }); await f.doc("groups/g1/msgs/w1").set({ from: W, name: "Friend", text: "hi" }); await f.doc("groups/g2/votes/w1_" + V).set({ m: "w1", u: V, o: 1 });
    await f.doc("blocks/" + W + "_" + H).set({ blocker: W, blocked: H }); await f.doc("posts/pw000000").set({ uid: W, name: "Friend", text: "w", likedBy: [] }); });
  const mail = (u, e, ver = true) => env.authenticatedContext(u, { email_verified: ver, email: e }).firestore();
  const own = mail("ownerUUUUUUUUUUUUUUUUUUUUUUU", "Owner@Pulse.test"), co = mail("coownUUUUUUUUUUUUUUUUUUUUUUU", "co@x.com"), mod = mail("moderUUUUUUUUUUUUUUUUUUUUUUU", "mod@x.com"), fake = mail("fakeeUUUUUUUUUUUUUUUUUUUUUUU", "owner@pulse.test", false), coRaw = mail("coowwUUUUUUUUUUUUUUUUUUUUUUU", "co@x.com", false);
  await env.withSecurityRulesDisabled(async (c) => { const f = c.firestore(); await f.doc("team/" + sha("co@x.com")).set({ role: "coowner", hint: "co" }); await f.doc("team/" + sha("mod@x.com")).set({ role: "moderator", hint: "mo" }); await f.doc("audit/a1").set({ act: "ban", by: "x" }); await f.doc("banAsk/someuid1").set({ by: "x" }); await f.doc("crashes/c1").set({ msg: "x" }); await f.doc("config/app").set({ en: "hi" }); await f.doc("matches/" + vw + "/pq/" + "A".repeat(20)).set({ by: V, k: {} }); });
  const TM = (x) => Object.assign({ role: "moderator", label: "n", hint: "n", at: ts() }, x), AU = (by, x) => Object.assign({ by, act: "ban", on: "x", note: "", at: ts() }, x), CF = (x) => Object.assign({ en: "", hi: "", nid: "", maint: false, min: 0, off: [], at: ts() }, x);
  const KK = (a, b) => ({ [a]: "A".repeat(1500), [b]: "B".repeat(1500) }), pq = (id) => "matches/" + id + "/pq/" + "B".repeat(20);
  // Sahi kaam chalna bhi chahiye: warna "sab band" bhi test paas kar deta.
  const YES = [["maalik team jode", () => own.doc("team/" + sha("new@x.com")).set(TM())], ["maalik ban kare", () => own.doc("bans/u1").set({ at: ts(), by: "o" })], ["maalik switch badle", () => own.doc("config/app").set(CF({ off: ["calls"] }))], ["maalik devices dekhe", () => own.collection("devices").limit(5).get()],
    ["saathi maalik report padhe", () => co.collection("reports").limit(5).get()], ["saathi maalik verify dekhe", () => co.collection("verifications").limit(5).get()], ["saathi maalik Premium de", () => co.doc("premium/u1").set({ at: ts() })], ["moderator report padhe", () => mod.collection("reports").limit(5).get()], ["moderator ban maange", () => mod.doc("banAsk/someuid2").set({ by: "moderUUUUUUUUUUUUUUUUUUUUUUU", why: "x", rid: "", at: ts() })], ["moderator itihaas likhe", () => mod.collection("audit").add(AU("moderUUUUUUUUUUUUUUUUUUUUUUU"))], ["moderator apna role dekhe", () => mod.doc("team/" + sha("mod@x.com")).get()], ["bina login config padhe", () => anon.doc("config/app").get()], ["quantum raaz apni chat me", () => h.doc(pq(hw)).set({ by: H, k: KK(H, W), at: ts() })]];
  let yes = 0; for (const [n, f] of YES) { try { await f(); yes++; } catch (e) { console.log("SAHI KAAM RUKA:", n, e.code); process.exitCode = 1; } } console.log("SAHI KAAM: " + yes + "/" + YES.length);
  const PV = "posts/p2pollAAAA", cm = (pid, x, lim) => { const b = h.batch(), c = h.collection("posts/" + pid + "/comments").doc(); b.set(c, Object.assign({ uid: H, name: "Hacker", text: "hi", createdAt: ts() }, x)); b.update(h.doc("posts/" + pid), { cc: F.increment(1), lc: c.id }); if (lim !== false) b.set(h.doc("limits/" + H), { cmt: ts() }, { merge: true }); return b.commit(); };
  const post = (x) => Object.assign({ uid: H, name: "Hacker", text: "hi", likedBy: [], createdAt: ts() }, x);
  const A = [
    ["TEAM", "user khud ko team me daale", () => h.doc("team/" + sha(H.slice(0, 6) + "@x.com")).set(TM({ role: "coowner" }))],
    ["TEAM", "user team ki list dekhe", () => h.collection("team").get()],
    ["TEAM", "user doosre ka role dekhe", () => h.doc("team/" + sha("co@x.com")).get()],
    ["TEAM", "saathi maalik kisi ko jode", () => co.doc("team/" + sha("z@x.com")).set(TM())],
    ["TEAM", "saathi maalik moderator ko hataye", () => co.doc("team/" + sha("mod@x.com")).delete()],
    ["TEAM", "moderator khud ko saathi maalik banaye", () => mod.doc("team/" + sha("mod@x.com")).update({ role: "coowner", at: ts() })],
    ["TEAM", "role me 'owner' likhna", () => own.doc("team/" + sha("z@x.com")).set(TM({ role: "owner" }))],
    ["TEAM", "bina verify email se maalik banna", () => fake.collection("reports").limit(5).get()],
    ["TEAM", "bina verify email se saathi maalik banna", () => coRaw.collection("reports").limit(5).get()],
    ["TEAM", "saathi maalik ban kare", () => co.doc("bans/" + V).set({ at: ts() })],
    ["TEAM", "saathi maalik phone saaf kare", () => co.doc("deviceCmd/" + DEV).set({ action: "wipe", n: "2" })],
    ["TEAM", "saathi maalik phone ki list dekhe", () => co.collection("devices").limit(5).get()],
    ["TEAM", "saathi maalik gumnaam ka asli naam khole", () => co.doc("anonMap/aidVictim0000000000001").get()],
    ["TEAM", "saathi maalik switch badle", () => co.doc("config/app").set(CF({ maint: true }))],
    ["TEAM", "saathi maalik niji chat padhe", () => co.doc("matches/" + vw + "/messages/m1").get()],
    ["TEAM", "maalik niji chat padhe", () => own.doc("matches/" + vw + "/messages/m1").get()],
    ["TEAM", "moderator report mitaye", () => mod.doc("reports/r1").delete()],
    ["TEAM", "moderator verification selfie dekhe", () => mod.collection("verifications").limit(5).get()],
    ["TEAM", "moderator Premium de", () => mod.doc("premium/" + H).set({ at: ts() })],
    ["TEAM", "moderator ban maang hataye", () => mod.doc("banAsk/someuid1").delete()],
    ["AUDIT", "maalik bhi itihaas mitaye", () => own.doc("audit/a1").delete()],
    ["AUDIT", "maalik bhi itihaas badle", () => own.doc("audit/a1").update({ act: "x" })],
    ["AUDIT", "moderator kisi aur ke naam se likhe", () => mod.collection("audit").add(AU(V))],
    ["AUDIT", "user itihaas padhe", () => h.collection("audit").get()],
    ["AUDIT", "user itihaas likhe", () => h.collection("audit").add(AU(H))],
    ["CONFIG", "user maintenance laga de", () => h.doc("config/app").set(CF({ maint: true }))],
    ["CONFIG", "anjaan hissa band karna", () => own.doc("config/app").set(CF({ off: ["login"] }))],
    ["PQ", "doosron ki chat ka raaz padhna", () => h.doc("matches/" + vw + "/pq/" + "A".repeat(20)).get()],
    ["PQ", "doosron ki chat me raaz likhna", () => h.doc(pq(vw)).set({ by: H, k: KK(V, W), at: ts() })],
    ["PQ", "teesre insaan ki chaabi jodna", () => h.doc("matches/" + hw + "/pq/" + "C".repeat(20)).set({ by: H, k: KK(H, V), at: ts() })],
    ["PQ", "bana hua raaz badalna", () => h.doc(pq(hw)).update({ k: KK(H, W) })],
    ["PQ", "kachra raaz", () => h.doc("matches/" + hw + "/pq/" + "D".repeat(20)).set({ by: H, k: { [H]: "x", [W]: "y" }, at: ts() })],
    ["V3", "doosre ka poll vote badalna", () => h.doc(PV).update({ ["pv." + W]: 1 })],
    ["V3", "poll me galat vikalp", () => h.doc(PV).update({ ["pv." + H]: 9 })],
    ["V3", "doosre ka reaction hatana", () => h.doc(PV).update({ ["rx." + W]: F.delete() })],
    ["V3", "reaction me lamba text", () => h.doc(PV).update({ ["rx." + H]: XSS })],
    ["V3", "doosre ki post badalna", () => h.doc(PV).update({ text: "hacked", editedAt: ts() })],
    ["V3", "comment ki nakli ginti", () => h.doc(PV).update({ cc: 999, lc: "x" })],
    ["V3", "bina comment ginti badhana", () => h.doc(PV).update({ cc: 2, lc: "zzz" })],
    ["V3", "doosre ka comment mitana", () => h.doc(PV + "/comments/c1").delete()],
    ["V3", "doosre ke naam se comment", () => cm("p2pollAAAA", { uid: V, name: "Victim" })],
    ["V3", "bahut lamba comment", () => cm("p2pollAAAA", { text: BIG })],
    ["V3", "raftaar ki seema chhode bina comment", () => cm("p2pollAAAA", {}, false)],
    ["V3", "block karne wale ki post par comment", () => cm("pw000000", {})],
    ["V3", "post photo me script", () => h.collection("posts").add(post({ img: XSS }))],
    ["V3", "post me 600KB photo", () => h.collection("posts").add(post({ img: "data:image/jpeg;base64," + BIG }))],
    ["V3", "poll me 600KB vikalp", () => h.collection("posts").add(post({ poll: ["a", BIG] }))],
    ["V3", "poll me number ki jagah object", () => h.collection("posts").add(post({ poll: [{ a: 1 }, "b"] }))],
    ["V3", "tag me kachra", () => h.collection("posts").add(post({ tags: [BIG] }))],
    ["V3", "khaali post", () => h.collection("posts").add(post({ text: "" }))],
    ["V3", "doosre ka @naam churana", () => { const b = h.batch(); b.set(h.doc("handles/victim_1"), { uid: H, at: ts() }); b.update(h.doc("users/" + H), { un: "victim_1" }); return b.commit(); }],
    ["V3", "bina parchi ke @naam lagana", () => h.doc("users/" + H).update({ un: "victim_1" })],
    ["V3", "nakli official @naam", () => { const b = h.batch(); b.set(h.doc("handles/pulse_help"), { uid: H, at: ts() }); b.update(h.doc("users/" + H), { un: "pulse_help" }); return b.commit(); }],
    ["V3", "saare @naam ki list utaarna", () => h.collection("handles").get()],
    ["V3", "doosre ke naam se follow", () => h.doc("follows/" + W + "_" + H).set({ from: W, to: H, createdAt: ts() })],
    ["V3", "kisi teesre ke follower dekhna", () => h.collection("follows").where("to", "==", V).get()],
    ["V3", "block karne wale ko follow", () => h.doc("follows/" + H + "_" + W).set({ from: H, to: W, createdAt: ts() })],
    ["V3", "doosre ki suchna padhna", () => h.collection("notices/" + V + "/items").get()],
    ["V3", "jhoothi suchna (follow kiye bina)", () => h.doc("notices/" + V + "/items/fol_" + H + "_x").set({ k: "fol", from: H, name: "Hacker", at: ts() })],
    ["V3", "suchna me nakli naam", () => h.doc("notices/" + V + "/items/like_" + H + "_p2pollAAAA").set({ k: "like", from: H, name: "Pulse Team", pid: "p2pollAAAA", at: ts() })],
    ["V3", "doosre ki post se zikr", () => h.doc("notices/" + V + "/items/men_" + H + "_p2pollAAAA").set({ k: "men", from: H, name: "Hacker", pid: "p2pollAAAA", at: ts() })],
    ["V3", "bina match ke note padhna", () => h.doc("notes/" + V).get()],
    ["V3", "doosre ka note likhna", () => h.doc("notes/" + V).set({ text: "x", at: ts() })],
    ["V3", "doosre ki chat pasand padhna", () => h.doc("users/" + V + "/private/prefs").get()],
    ["V3", "doosre ki saved post dekhna", () => h.collection("users/" + V + "/saved").get()],
    ["V3", "kisne status dekha, teesra insaan padhe", () => h.collection("stories/s9/views").get()],
    ["V3", "doosre ke naam se status dekhna", () => h.doc("stories/s9/views/" + W).set({ u: W, name: "Friend", e: "❤️", at: ts() })],
    ["V3", "doosron ke comment ek saath utaarna", () => h.collectionGroup("comments").where("uid", "==", W).get()],
    ["V3", "doosron ke vote ek saath utaarna", () => h.collectionGroup("votes").get()],
    ["V3", "ajnabi chat ke poll vote padhna", () => h.collection("matches/" + vw + "/votes").get()],
    ["V3", "ajnabi chat ke poll me vote", () => h.doc("matches/" + vw + "/votes/m1_" + H).set({ m: "m1", u: H, o: 0, at: ts() })],
    ["V3", "doosre ke naam se vote", () => h.doc("matches/" + hw + "/votes/m1_" + W).set({ m: "m1", u: W, o: 0, at: ts() })],
    ["V3", "bahar se private group ke vote", () => h.collection("groups/g2/votes").get()],
    ["V3", "ek baar wali photo ki jagah doosra text", () => h.doc("matches/" + hw + "/messages/vo1").update({ img: F.delete(), seenAt: ts(), text: "badla" })],
    ["V3", "bina encryption document", () => h.collection("matches/" + hv + "/messages").add({ from: H, text: "d", createdAt: ts(), file: "data:x;base64,AAAA", fn: "a.pdf" })],
    ["V3", "ajnabi chat me pin", () => h.doc("matches/" + vw).update({ pin: "m1", pinBy: H })],
    ["V3", "doosre ke naam se pin", () => h.doc("matches/" + hw).update({ pin: "m1", pinBy: W })],
    ["V3", "group me doosre ka tag likhna", () => h.doc("groups/g1").update({ ["mt." + W]: "chor" })],
    ["V3", "group ke bahar se reaction", () => h.doc("groups/g2/msgs/x").update({ reactions: { [H]: "👍" } })],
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
