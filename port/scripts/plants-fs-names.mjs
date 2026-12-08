// Puts the plants for the names Windows forbids (test/lib/memory-fs.ts: forbidden() and the answers of
// attributes, createDirectory, list, canonicalize and the opens for those names, which the jdk case fsOps holds to
// NTFS) into oracle/plants/jdk-shim.json (run against test/jdk-shim.test.ts), replacing any plant of the same
// name. Run from port/:
//   node scripts/plants-fs-names.mjs
//
// Not planted: the refusals (a ":" in the last name of an open, or where the name before it exists; a forbidden
// name with "." or ".."). They throw an Error instead of answering, and no record reaches them.
import { readFileSync, writeFileSync } from "node:fs";
const mem = (name, from, to) => ({ name, file: "test/lib/memory-fs.ts", from, to });
const R = String.raw;
const plants = [
  mem("memory fs: a forbidden name exists", R`    if (this.forbidden(path) !== null) return null;
    this.refuseUnrecorded(path, "attributes");`, R`    if (this.forbidden(path) !== null) return "directory";
    this.refuseUnrecorded(path, "attributes");`),
  mem("memory fs: a folder made with a forbidden name", R`    if (this.forbidden(path) !== null) return false;
    this.refuseUnrecorded(path, "createDirectory");`, R`    if (this.forbidden(path) !== null) return true;
    this.refuseUnrecorded(path, "createDirectory");`),
  mem("memory fs: a forbidden name lists as an empty folder", R`    if (this.forbidden(path) !== null) return null;
    this.refuseUnrecorded(path, "list");`, R`    if (this.forbidden(path) !== null) return [];
    this.refuseUnrecorded(path, "list");`),
  mem("memory fs: a wildcard path canonicalized", R`      if (bad.wildcard) throwJava("IOException", "Invalid argument");
`, ""),
  mem("memory fs: a colon or bar before the last name canonicalized", R`      if (bad.beforeLast) throwJava("IOException", SYNTAX);
`, ""),
  mem("memory fs: a forbidden last name fails to canonicalize", R`      return this.spell(this.abs(path));
    }
    this.refuseUnrecorded(path, "canonicalize");`, R`      throwJava("IOException", SYNTAX);
    }
    this.refuseUnrecorded(path, "canonicalize");`),
  mem("memory fs: an open of a forbidden name allowed", R`      return SYNTAX;
    }`, R`      return null;
    }`),
  mem("memory fs: a bar before the last name not counted", R`beforeLast: before.some((n) => /[:|]/.test(n))`, R`beforeLast: before.some((n) => /[:]/.test(n))`),
  mem("memory fs: a missing folder before a forbidden name not reported", R`      if (!bad.colonBeforeLast && this.missingBeforeForbidden(path)) return "The system cannot find the path specified";
`, ""),
  mem("memory fs: a colon before the last name reported as a missing folder", R`if (!bad.colonBeforeLast && this.missingBeforeForbidden(path))`, R`if (this.missingBeforeForbidden(path))`),
  mem("memory fs: a bar before the last name counted as a colon", R`colonBeforeLast: before.some((n) => n.includes(":"))`, R`colonBeforeLast: before.some((n) => /[:|]/.test(n))`),
  mem("memory fs: the folder just above a forbidden name not checked", R`    for (let i = 1; i <= first; i++) {`, R`    for (let i = 1; i < first; i++) {`),
  mem("memory fs: \"<\" counted as a wildcard", R`const WILDCARDS = /[?*]/;`, R`const WILDCARDS = /[?*<]/;`),
  mem("memory fs: a quote not forbidden", R`const FORBIDDEN = /[<>:"|?*]/;`, R`const FORBIDDEN = /[<>:|?*]/;`),
  mem("memory fs: the drive's colon counted as forbidden", R`    const body = /^[A-Za-z]:/.test(path) ? path.substring(2) : path;`, R`    const body = path;`),
];
// Planted, run and missed, then found to change nothing a caller can see.
const EQUIV = {};
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(plants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...plants.filter((x) => !(x.name in EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...plants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", plants.length - Object.keys(EQUIV).length, "equivalent", Object.keys(EQUIV).length);
