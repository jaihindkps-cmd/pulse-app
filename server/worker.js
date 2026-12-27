// Pulse ka chhota server (Cloudflare Workers, muft plan). Do kaam: app band hone par notification, aur calls ke liye TURN password.
// Kaise bharosa karta hai: user ka Firebase ID token hi Firestore ko dikhata hai. Firestore ke rules tay karte hain ki wo is chat me hai ya nahi.
// Secrets (Cloudflare me, code me nahi): SA_JSON (sirf "Firebase Cloud Messaging API Admin" + "Cloud Datastore User" role), TURN_KEY_ID, TURN_KEY_TOKEN.
// Vars: PROJECT_ID, ORIGINS (comma se alag).
const enc = new TextEncoder(), hits = new Map();
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function limited(k, n, ms) { const t = Date.now(), a = (hits.get(k) || []).filter((x) => t - x < ms); a.push(t); hits.set(k, a); if (hits.size > 5000) hits.clear(); return a.length > n; }
function uidOf(tok) { try { const p = JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return typeof p.user_id === "string" && /^[A-Za-z0-9]{10,128}$/.test(p.user_id) ? p.user_id : null; } catch { return null; } }
let saTok = null, saTill = 0;
async function serviceToken(env) {
  if (saTok && Date.now() < saTill) return saTok;
  const sa = JSON.parse(env.SA_JSON), now = Math.floor(Date.now() / 1000), pem = atob(sa.private_key.replace(/-----[^-]+-----|\s/g, ""));
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(pem, (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const head = b64u(enc.encode('{"alg":"RS256","typ":"JWT"}')) + "." + b64u(enc.encode(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })));
  const jwt = head + "." + b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(head)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt });
  if (!r.ok) throw new Error("oauth " + r.status); saTok = (await r.json()).access_token; saTill = Date.now() + 3000000; return saTok;
}
const fsUrl = (env, p) => "https://firestore.googleapis.com/v1/projects/" + env.PROJECT_ID + "/databases/(default)/documents/" + p;
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "", good = (env.ORIGINS || "").split(",").includes(origin), h = { "Content-Type": "application/json", "Cache-Control": "no-store", Vary: "Origin", ...(good ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "POST" } : {}) };
    const out = (s, o) => new Response(JSON.stringify(o), { status: s, headers: h });
    if (!good) return out(403, { error: "origin" }); if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h }); if (req.method !== "POST") return out(405, { error: "method" });
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""), uid = uidOf(tok), path = new URL(req.url).pathname; if (!uid || tok.length > 4000) return out(401, { error: "login" });
    try {
      if (limited(uid + path, path === "/turn" ? 10 : 30, 60000)) return out(429, { error: "slow down" });
      if (path === "/turn") {
        // Token asli hai ya nahi: apni profile padhkar dekho (nakli token par Firestore 401/403 deta hai)
        const me = await fetch(fsUrl(env, "users/" + uid) + "?mask.fieldPaths=name", { headers: { Authorization: "Bearer " + tok } }); if (!me.ok) return out(401, { error: "login" });
        if (!env.TURN_KEY_ID) return out(200, { iceServers: null });
        const t = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + env.TURN_KEY_ID + "/credentials/generate-ice-servers", { method: "POST", headers: { Authorization: "Bearer " + env.TURN_KEY_TOKEN, "Content-Type": "application/json" }, body: '{"ttl":7200}' });
        return t.ok ? out(200, { iceServers: (await t.json()).iceServers }) : out(502, { error: "turn" });
      }
      if (path === "/notify") {
        const mid = String((await req.json()).mid || ""), pair = mid.split("_"); if (!/^[A-Za-z0-9]{10,128}_[A-Za-z0-9]{10,128}$/.test(mid) || !pair.includes(uid)) return out(400, { error: "chat" });
        const m = await fetch(fsUrl(env, "matches/" + mid), { headers: { Authorization: "Bearer " + tok } }); if (!m.ok) return out(403, { error: "chat" });
        const f = (await m.json()).fields || {}; if (!f.lastFrom || f.lastFrom.stringValue !== uid || Date.now() - Date.parse(f.lastAt.timestampValue) > 60000) return out(409, { error: "no new message" }); // bina asli message ke ghanti nahi
        const to = pair[0] === uid ? pair[1] : pair[0]; if (limited("to" + mid, 1, 20000)) return out(200, { sent: 0 }); // ek chat se 20 second me ek hi ghanti
        const st = await serviceToken(env), sh = { Authorization: "Bearer " + st, "Content-Type": "application/json" };
        const bl = await fetch(fsUrl(env, "blocks/" + to + "_" + uid), { headers: sh }); if (bl.status !== 404) return out(200, { sent: 0 });
        const p = await fetch(fsUrl(env, "push/" + to), { headers: sh }); if (!p.ok) return out(200, { sent: 0 });
        const tokens = (((await p.json()).fields || {}).tokens?.arrayValue?.values || []).map((v) => v.stringValue).slice(-5); let sent = 0;
        // Notification me na naam, na text: lock screen par kuch niji nahi dikhta.
        for (const t of tokens) { const r = await fetch("https://fcm.googleapis.com/v1/projects/" + env.PROJECT_ID + "/messages:send", { method: "POST", headers: sh, body: JSON.stringify({ message: { token: t, notification: { title: "Pulse", body: "New message / नया मैसेज" }, android: { priority: "HIGH", collapse_key: "chat" } } }) }); if (r.ok) sent++; }
        return out(200, { sent });
      }
      return out(404, { error: "path" });
    } catch (e) { return out(500, { error: "server" }); }
  }
};
