// Ek hi jagah se poora build: app.js aur admin.js, upar maalik ka naam, phir version ki mohar.
const esbuild = require("esbuild"), path = require("path"), root = path.join(__dirname, "..");
const owner = require("../src/owner.json");
const common = {
  absWorkingDir: root, bundle: true, minify: true, format: "iife", target: "es2019", logLevel: "warning",
  alias: { re2js: "./src/stub-re2.js" }, // Firestore pipeline ke liye 150 KB ka regex engine; Pulse use nahi karta
  banner: { js: `/*! Pulse. Copyright (c) ${owner.since}-${new Date().getFullYear()} ${owner.name}. All rights reserved. No copying, hosting or reuse without written permission. */` },
};
Promise.all([["src/app.js", "public/app.js"], ["src/admin.js", "public/admin.js"]].map(([i, o]) => esbuild.build({ ...common, entryPoints: [i], outfile: o })))
  .then(() => require("./stamp-version.js")).catch(() => process.exit(1));
