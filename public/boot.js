// Alag file isliye ki Content-Security-Policy inline script ko rokti hai (koi hamlawar apni script na chala sake).
try { if ((localStorage.pulse_lang || "en") !== "en") document.documentElement.lang = "hi"; } catch (e) {}
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
