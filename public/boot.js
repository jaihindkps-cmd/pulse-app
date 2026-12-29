// Alag file isliye ki Content-Security-Policy inline script ko rokti hai (koi hamlawar apni script na chala sake).
try { if ((localStorage.pulse_lang || "en") !== "en") document.documentElement.lang = "hi"; } catch (e) {}
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
// Kam RAM ya kam core wala phone: halka roop. Baaki sab waisa hi chalta hai.
try { if (localStorage.pulse_lite !== "0") { var m = navigator.deviceMemory, c = navigator.hardwareConcurrency; if ((m && m <= 3) || (!m && c && c <= 4) || localStorage.pulse_lite === "1") document.documentElement.classList.add("lite"); } } catch (e) {}
