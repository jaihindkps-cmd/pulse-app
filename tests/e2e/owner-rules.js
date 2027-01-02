// Test ke liye rules ki nakal: maalik ka hash badal kar owner@pulse.test.
const fs = require("fs"), path = require("path"), r = path.join(__dirname, "../.."), h = require("crypto").createHash("sha256").update("owner@pulse.test").digest("hex");
const a = fs.readFileSync(path.join(r, "firestore.rules"), "utf8"), b = a.replace(/myHash\(\) == '[a-f0-9]{64}'/, "myHash() == '" + h + "'"); if (a === b) throw new Error("owner hash not found in rules");
fs.writeFileSync(path.join(r, "firestore.owner-test.rules"), b); fs.writeFileSync(path.join(r, "firebase.owner-test.json"), fs.readFileSync(path.join(r, "firebase.test.json"), "utf8").replace("firestore.rules", "firestore.owner-test.rules"));
