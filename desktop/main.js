// Pulse for Windows. Ye live Pulse kholta hai, isliye website update hote hi app bhi apne aap naya ho jata hai.
// Suraksha: page ko Node ya computer ki files tak koi pahunch nahi; sirf Pulse ka apna pata andar khulta hai, baaki link browser me.
const { app, BrowserWindow, Tray, Menu, shell, session, dialog, nativeImage, Notification } = require("electron");
const path = require("path"), fs = require("fs");
const HOME = "https://pulse-704e7.web.app/", ORIGIN = new URL(HOME).origin, APPID = "in.pulse.desktop";
const smokeArg = process.argv.find((a) => a.startsWith("--smoke=")), SMOKE = smokeArg && smokeArg.slice(8);
let win = null, tray = null, quitting = false;

const file = () => path.join(app.getPath("userData"), "desktop.json");
function load() { try { return JSON.parse(fs.readFileSync(file(), "utf8")); } catch (e) { return {}; } }
function save(k, v) { const d = load(); d[k] = v; try { fs.writeFileSync(file(), JSON.stringify(d)); } catch (e) { /* disk bhari ho to agli baar phir poochenge */ } }
const sameOrigin = (u) => { try { return new URL(u).origin === ORIGIN; } catch (e) { return false; } };
function outside(u) { try { if (["https:", "mailto:", "tel:"].includes(new URL(u).protocol)) shell.openExternal(u); } catch (e) { /* galat link */ } }
function show() { if (!win) return create(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

// Camera, mic, location: pehli baar poochho, jawab yaad rakho. Tray menu se dobara poochhne ko kaha ja sakta hai.
const ASK = { media: "camera and microphone (for calls, photos and voice notes)", geolocation: "your location (only when you share it)", notifications: "notifications for messages and calls" };
const FREE = ["fullscreen", "clipboard-sanitized-write"];
function permissions(ses) {
  const allowed = (p, u) => sameOrigin(u) && (FREE.includes(p) || load()["perm_" + p] === true);
  ses.setPermissionCheckHandler((wc, p, origin) => allowed(p, origin));
  ses.setPermissionRequestHandler(async (wc, p, cb, d) => {
    if (!sameOrigin(d.requestingUrl || wc.getURL())) return cb(false);
    if (FREE.includes(p)) return cb(true);
    if (!ASK[p]) return cb(false);
    if (load()["perm_" + p] === true) return cb(true);
    const r = await dialog.showMessageBox(win, { type: "question", buttons: ["Allow", "Don't allow"], defaultId: 0, cancelId: 1, noLink: true, title: "Pulse", message: "Allow Pulse to use " + ASK[p] + "?" });
    if (r.response === 0) save("perm_" + p, true);
    cb(r.response === 0);
  });
}
function create() {
  win = new BrowserWindow({ width: 480, height: 860, minWidth: 360, minHeight: 560, show: false, backgroundColor: "#0E1626", title: "Pulse", icon: path.join(__dirname, "icon.png"), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: true } });
  win.once("ready-to-show", () => win.show());
  win.on("close", (e) => {
    if (quitting || SMOKE) return;
    e.preventDefault(); win.hide(); // band karne par bhi message aur call aate rahein; poora band karna tray ke Quit se
    if (!load().trayTold) { save("trayTold", true); if (Notification.isSupported()) new Notification({ title: "Pulse is still running", body: "Messages and calls will keep coming. To close it fully, right-click the Pulse icon near the clock and choose Quit." }).show(); }
  });
  win.webContents.on("did-fail-load", (e, code, desc, url, main) => { if (main && code !== -3) win.loadFile(path.join(__dirname, "offline.html")); });
  win.webContents.on("render-process-gone", (e, d) => { if (d.reason !== "clean-exit") win.loadURL(HOME); });
  win.loadURL(HOME);
}
app.on("web-contents-created", (e, wc) => {
  wc.on("will-attach-webview", (ev) => ev.preventDefault());
  wc.on("will-navigate", (ev, u) => { if (!sameOrigin(u)) { ev.preventDefault(); outside(u); } });
  wc.on("will-redirect", (ev, u, inPlace, main) => { if (main && !sameOrigin(u)) ev.preventDefault(); });
  wc.setWindowOpenHandler(({ url }) => { if (sameOrigin(url)) return { action: "allow", overrideBrowserWindowOptions: { width: 720, height: 800, autoHideMenuBar: true } }; outside(url); return { action: "deny" }; });
});
// GitHub par bani exe ko khud chala kar jaanchne ke liye: page khula, app chali, Node band hai, tasveer li.
async function smoke() {
  const out = { ok: false };
  try {
    await new Promise((r) => setTimeout(r, 12000));
    Object.assign(out, await win.webContents.executeJavaScript('({ url: location.href, title: document.title, consent: /18\\+/.test(document.body.innerText), desktop: !!window.pulseDesktop, node: typeof require !== "undefined" || typeof process !== "undefined", googleHidden: document.documentElement.classList.contains("native-app"), sw: "serviceWorker" in navigator })'));
    fs.writeFileSync(SMOKE + ".png", (await win.webContents.capturePage()).toPNG());
    out.ok = sameOrigin(out.url) && out.consent && out.desktop && !out.node;
  } catch (e) { out.error = String(e); }
  fs.writeFileSync(SMOKE + ".json", JSON.stringify(out)); app.exit(out.ok ? 0 : 1);
}
app.setAppUserModelId(APPID);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.on("before-quit", () => { quitting = true; });
  app.on("window-all-closed", () => { if (quitting || SMOKE) app.quit(); });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: "editMenu" }, { label: "View", submenu: [{ role: "reload" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "resetZoom" }, { role: "togglefullscreen" }] }]));
    permissions(session.defaultSession); create();
    if (SMOKE) return smoke();
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "icon.png")).resize({ width: 16, height: 16 })); tray.setToolTip("Pulse"); tray.on("click", show);
    const start = () => app.getLoginItemSettings().openAtLogin;
    const menu = () => tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Open Pulse", click: show },
      { label: "Start with Windows", type: "checkbox", checked: start(), click: (i) => { app.setLoginItemSettings({ openAtLogin: i.checked }); menu(); } },
      { label: "Ask again for permissions", click: () => { Object.keys(ASK).forEach((p) => save("perm_" + p, false)); if (win) win.reload(); } },
      { type: "separator" }, { label: "Quit", click: () => { quitting = true; app.quit(); } }]));
    menu();
  });
}
