// Unpacks the 188 LMS test packages (zips inside legacy/SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip)
// into <out>/<ID>/, for oracle/cp-probe.js (docs/design/cp-xml.md section 2). The output is a corpus, not committed.
//   node --experimental-strip-types --no-warnings scripts/extract-lms-packages.ts <out dir>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readZipSync } from "./lib/zip.ts";

const out = process.argv[2];
if (!out) throw new Error("usage: extract-lms-packages.ts <out dir>");
const outer = readZipSync(readFileSync(new URL("../../legacy/SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip", import.meta.url)));
let n = 0;
for (const z of outer) {
  const m = /LMSTestPackage_([^/]+)\.zip$/.exec(z.name);
  if (m === null) continue;
  for (const e of readZipSync(z.data)) {
    if (e.name.endsWith("/")) continue;
    const p = join(out, m[1], e.name);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, e.data);
  }
  n++;
}
console.log(`${n} packages`);
