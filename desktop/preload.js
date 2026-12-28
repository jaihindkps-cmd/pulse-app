// Page ko bas itna batata hai ki wo Windows app ke andar hai. Koi takat nahi deta.
require("electron").contextBridge.exposeInMainWorld("pulseDesktop", { platform: "windows" });
