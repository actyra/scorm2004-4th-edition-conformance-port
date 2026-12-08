/**
 * The facts behind docs/design/joda-slice.md section 10: for every class of the Joda slice outside the
 * largest dependency cycle, what ties it to that cycle, if anything. It prints facts, not verdicts, so a
 * reviewer can check the section's reasons against them:
 *
 *   npm run -s joda-deferral-reasons
 *
 * Per class, in translation order (`npm run joda-slice -- --order`): whether it is translated (a module
 * under src/org carries its class tag), its reached members, the reached members whose descriptor names a
 * cycle class, whether its outer class is in the cycle (an inner class lives in its outer class's module,
 * translation-conventions.md section 1), whether it is an interface, and every slice class at or below it
 * that Joda instantiates, each marked when it is in the cycle. Reads ledger/joda-slice.json, which
 * `npm run joda-slice -- --check` keeps equal to the jar.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { SLICE_PATH, translationOrder, type Slice } from "./joda-slice.ts";

const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as Slice;
const order = translationOrder(slice);
const cycle = order.reduce((a, b) => (b.length > a.length ? b : a), [] as string[]);
const inCycle = new Set(cycle);

/** Class tags (`// @port java:<class>`, no member key) in every module under src/org. */
function translatedClasses(): Set<string> {
  const out = new Set<string>();
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".ts")) {
        for (const m of readFileSync(p, "utf8").matchAll(/^\/\/ @port java:([\w.$]+)$/gm)) out.add(m[1]);
      }
    }
  };
  walk(fileURLToPath(new URL("../src/org", import.meta.url)));
  return out;
}
const translated = translatedClasses();

/** Every slice class whose superclass chain reaches `c` (c included). */
function selfAndSubclasses(c: string): string[] {
  return Object.keys(slice.classes).filter((k) => {
    for (let x: string | null = k; x !== null && x in slice.classes; x = slice.classes[x].super) if (x === c) return true;
    return false;
  });
}

const short = (c: string): string => c.replace(/^org\.joda\.time\./, "");
const descriptorOf = (c: string): string => "L" + c.replace(/\./g, "/") + ";";

console.log(`largest cycle: ${cycle.length} classes; ${order.length} components in all`);
for (const comp of order) {
  if (comp === cycle) continue;
  for (const c of comp) {
    const e = slice.classes[c];
    const sig = e.members.filter((m) => cycle.some((k) => m.includes(descriptorOf(k))));
    const outer = c.includes("$") ? c.slice(0, c.indexOf("$")) : null;
    const instances = selfAndSubclasses(c).filter((k) => slice.classes[k].instantiated);
    const facts = [
      translated.has(c) ? "translated" : "not translated",
      `${e.members.length} reached`,
      e.interface ? "interface" : null,
      sig.length > 0 ? `descriptor names a cycle class: ${sig.join(" ")}` : null,
      outer !== null && inCycle.has(outer) ? `outer class ${short(outer)} is in the cycle` : null,
      e.interface ? null : `instantiated at or below: ${instances.length === 0 ? "none" : instances.map((k) => short(k) + (inCycle.has(k) ? " (cycle)" : "")).join(", ")}`,
    ].filter((x) => x !== null);
    console.log(`${short(c)}${comp.length > 1 ? ` [component of ${comp.length}]` : ""}: ${facts.join("; ")}`);
  }
}
