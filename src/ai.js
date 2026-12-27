// Asli AI: Firebase AI Logic (Gemini Developer API). Client se seedha, koi server nahi.
// 2 Nov 2026 se Google ne AI Logic par App Check ZAROORI kar diya hai: bina App Check token har call 403 hoti hai.
// Isliye firebase-config.json me "recaptchaKey" (reCAPTCHA Enterprise site key) chahiye. Tareeka: docs/AI-SETUP.md.
// Key na ho to cloud AI band maana jaata hai aur Saathi apne internal dimaag (brain.js) se chalta hai.
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getLang } from "./i18n.js";

var ai = null, good = null, lastError = null;
var MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]; // dono free tier (billing zaroori nahi)

export function initAI(app, cfg) {
  ai = null; good = null; var key = cfg && cfg.recaptchaKey;
  if (cfg && cfg.emu && cfg.emu.ai && location.hostname === "127.0.0.1") { ai = getAI(app, { backend: new GoogleAIBackend() }); return true; } // sirf apne test me
  if (!key) return false;
  try { initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(key), isTokenAutoRefreshEnabled: true }); ai = getAI(app, { backend: new GoogleAIBackend() }); } catch (e) { ai = null; lastError = e; }
  return !!ai;
}
// Lagatar 3 baar fail ho to 10 minute tak cloud ko mat chhedo: user ko har baar intezaar na karna pade.
var fails = 0, restTill = 0;
export function aiReady() { return !!ai && Date.now() > restTill; }
function ok() { fails = 0; } function bad() { if (++fails >= 3) { fails = 0; restTill = Date.now() + 600000; } }
export function aiError() { return lastError; }
export function aiWorking() { return good; }
// "denied" = Firebase AI Logic / Gemini API project par chalu nahi (console step), "net" = internet, "other" = baaki.
export function aiState() {
  var m = String((lastError && (lastError.message || lastError.code)) || "").toLowerCase();
  if (!ai) return "off";
  if (/timeout/.test(m)) return "slow";
  if (/permission|403|401|not been used|disabled|api key|blocked|app.?check|unauthor|genai|config|service/.test(m)) return "denied";
  if (/network|fetch|offline|failed to|timeout|unavailable/.test(m)) return "net";
  return lastError ? "other" : "ok";
}

function model(name, system, json) {
  var cfg = { model: name, generationConfig: { temperature: json ? 1 : 0.85, maxOutputTokens: json ? 2200 : 2048 } };
  if (system) cfg.systemInstruction = system + (getLang() === "hi"
    ? "\n\nLanguage rule: unless the user clearly writes in another language or script, answer in simple Hindi written in Devanagari (not Roman letters)."
    : "\n\nLanguage rule: unless the user clearly writes in another language or script, answer in simple English (not Hinglish in Roman letters).");
  if (json) cfg.generationConfig.responseMimeType = "application/json";
  return getGenerativeModel(ai, cfg);
}
function withTimeout(p, ms, label) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error("timeout " + label)); }, ms); p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); }); }
export function aiErrCode() { return lastError ? String(lastError.code || lastError.message || lastError).replace(/\s+/g, " ") : ""; }
function order() { return good ? [good] : MODELS.slice(0, 2); }

// history: [{role:"user"|"model", text}]; onPart(textSoFar) streaming ke liye
export async function chat(system, history, onPart) {
  if (!aiReady()) throw lastError || new Error("AI shuru nahi hua");
  var contents = history.map(function (m) { return { role: m.role, parts: [{ text: m.text }] }; }), err = null;
  for (var name of order()) {
    try {
      var res = await withTimeout(model(name, system, false).generateContentStream({ contents: contents }), 15000, name), full = "";
      var it = res.stream[Symbol.asyncIterator]();
      for (;;) {
        var nx = await withTimeout(it.next(), full ? 20000 : 15000, name + " stream");
        if (nx.done) break;
        full += nx.value.text(); onPart && onPart(full);
      }
      if (!full.trim()) throw new Error("khaali jawab");
      good = name; lastError = null; ok(); return full.trim();
    } catch (e) { err = e; }
  }
  lastError = err; good = null; bad(); throw err;
}

export async function json(system, prompt) {
  if (!aiReady()) throw lastError || new Error("AI shuru nahi hua");
  var err = null;
  for (var name of order()) {
    try {
      var r = await withTimeout(model(name, system, true).generateContent({ contents: [{ role: "user", parts: [{ text: prompt }] }] }), 25000, name);
      var t = r.response.text().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
      good = name; lastError = null; ok(); return JSON.parse(t);
    } catch (e) { err = e; }
  }
  lastError = err; good = null; bad(); throw err;
}
