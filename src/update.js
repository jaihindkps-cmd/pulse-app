// In-app update check (Android app only). The APK is built by GitHub Actions and published as the "latest" release.
// On start the app compares the build it was made from (version.json) with the newest release asset (pulse-<sha>.apk).
// If they differ it shows a small banner; one tap downloads the new APK, and because every build is signed with the same key
// Android installs it OVER the old app (login and data stay).
var REPO = "jaihindkps-cmd/pulse-app";
function isNative() { return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform()); }
function show(url, isHi) {
  if (document.getElementById("pxUpd")) return;
  var d = document.createElement("div"); d.id = "pxUpd";
  d.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(var(--sa-bottom,0px) + 84px);z-index:300;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:#1b2540;color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.4);font:600 14px system-ui,sans-serif";
  var t = document.createElement("span"); t.style.flex = "1"; t.textContent = isHi ? "नया Pulse अपडेट तैयार है" : "A new Pulse update is ready";
  var a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = isHi ? "अपडेट करो" : "Update";
  a.style.cssText = "background:linear-gradient(135deg,#7c3aed,#ec1f6e);color:#fff;text-decoration:none;padding:9px 16px;border-radius:12px;font-weight:700";
  var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "Close");
  x.style.cssText = "background:none;border:none;color:#fff;font-size:18px;opacity:.7";
  x.onclick = function () { d.remove(); try { sessionStorage.setItem("pulse_upd_dismissed", "1"); } catch (e) {} };
  d.appendChild(t); d.appendChild(a); d.appendChild(x); document.body.appendChild(d);
}
export function checkUpdate() {
  if (!isNative()) return;
  try { if (sessionStorage.getItem("pulse_upd_dismissed")) return; } catch (e) {}
  var hi = (document.documentElement.lang || "").indexOf("hi") === 0;
  fetch("version.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (v) {
    if (!v || !v.sha) return;
    return fetch("https://api.github.com/repos/" + REPO + "/releases/tags/latest", { headers: { Accept: "application/vnd.github+json" } }).then(function (r) { return r.json(); }).then(function (rel) {
      var asset = (rel.assets || []).filter(function (x) { return /^pulse-.*\.apk$/.test(x.name); })[0];
      if (!asset) return;
      if (asset.name.indexOf(v.sha) === -1) show(asset.browser_download_url, hi);
    });
  }).catch(function () {});
}
