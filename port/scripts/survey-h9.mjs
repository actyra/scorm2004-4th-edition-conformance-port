// H9 survey: in the site's pages and scripts, (1) a call ".name(" whose name equals a page applet method's name
// in another case only, and (2) a call of a public method java.applet.Applet and its superclasses declare that
// no page applet class declares itself. Prints each hit with its file; deterministic.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const table = readFileSync("web/host/applet-methods.ts", "utf8");
const own = new Set([...table.matchAll(/name: "([^"]+)"/g)].map((m) => m[1]));
const lowerOwn = new Map([...own].map((n) => [n.toLowerCase(), n]));

const jdk = new Set();
for (const c of ["java.applet.Applet", "java.awt.Panel", "java.awt.Container", "java.awt.Component", "java.lang.Object"]) {
  const out = execFileSync("javap", ["-public", c], { encoding: "utf8" });
  for (const m of out.matchAll(/^\s+public\s+[^(]*?\s(\w+)\(/gm)) jdk.add(m[1]);
}
const inherited = [...jdk].filter((n) => !own.has(n));

const files = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(htm|html|js)$/i.test(f)) files.push(p);
  }
};
walk("site/TestSuite");

const miscased = [];
const jdkCalls = new Map();
for (const f of files) {
  const text = readFileSync(f, "latin1");
  for (const m of text.matchAll(/\.([A-Za-z_]\w*)\s*\(/g)) {
    const n = m[1];
    const exact = lowerOwn.get(n.toLowerCase());
    if (exact !== undefined && exact !== n && !own.has(n)) miscased.push(`${f}: .${n}( (table: ${exact})`);
    if (inherited.includes(n)) jdkCalls.set(n, [...(jdkCalls.get(n) ?? []), f]);
  }
}
console.log(`files ${files.length}; own method names ${own.size}; inherited JDK names ${inherited.length}`);
console.log(`miscased calls: ${miscased.length}`);
for (const m of miscased) console.log("  " + m);
console.log(`calls named like an inherited JDK method: ${jdkCalls.size}`);
for (const [n, fs] of jdkCalls) console.log(`  ${n}: ${[...new Set(fs)].join(", ")}`);
