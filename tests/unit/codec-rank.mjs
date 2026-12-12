// Run: node tests/unit/codec-rank.mjs   (no dependencies)
import fs from "node:fs";
const src = fs.readFileSync(new URL("../../src/call.js", import.meta.url), "utf8");
const m = src.match(/export function codecRank\(cores\) \{[\s\S]*?\n\}/);
const codecRank = new Function(m[0].replace("export ", "") + "; return codecRank;")();
let bad = 0; const t = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) bad++; };
t("weak phone: H264 first", codecRank(4)["video/H264"] === 0 && codecRank(4)["video/AV1"] === undefined);
t("unknown cores: H264 first", codecRank(undefined)["video/H264"] === 0);
t("strong phone: AV1 first, VP9 second", codecRank(8)["video/AV1"] === 0 && codecRank(8)["video/VP9"] === 1);
process.exit(bad ? 1 : 0);
