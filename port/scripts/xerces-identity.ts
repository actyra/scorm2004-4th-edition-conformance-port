/**
 * The reference comparisons (if_acmpeq, if_acmpne) in given Xerces methods, read from xercesImpl.jar: by
 * default the methods the SAX parse runs (oracle/sax-touched.json). Java compares references there; the port's
 * `===` on strings compares content. ledger/xerces-identity.json classifies each method's sites, and
 * test/xerces-identity.test.ts holds the two equal, for the methods the parse runs and every translated Xerces
 * method (#118: the fixpoint of step 2 translates methods the parse never ran), so a site cannot be added or
 * lost unseen.
 *
 *   node --experimental-strip-types --no-warnings scripts/xerces-identity.ts     prints the parse's sites
 *
 * Deterministic: methods in the order given (the record's: classes and members sorted), sites by bytecode
 * offset.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode } from "./lib/bytecode.ts";
import { loadXercesClasses } from "./xerces-slice.ts";
import { SAX_TOUCHED_PATH, type SaxTouched } from "./sax-touched.ts";

const IF_ACMPEQ = 0xa5;
const IF_ACMPNE = 0xa6;

/** The methods the SAX parse runs, by class (oracle/sax-touched.json). */
export function touchedMethods(): Record<string, string[]> {
  return (JSON.parse(readFileSync(SAX_TOUCHED_PATH, "utf8")) as SaxTouched).executed;
}

/** Each given method with at least one reference comparison: "<class>#<name><descriptor>" to ["eq@pc" | "ne@pc"]. */
export function identitySites(methods: Readonly<Record<string, readonly string[]>> = touchedMethods()): Record<string, string[]> {
  const info = loadXercesClasses();
  const out: Record<string, string[]> = {};
  for (const [cls, members] of Object.entries(methods)) {
    const c = info.get(cls);
    if (c === undefined) throw new Error(`xerces-identity: ${cls} is not an analysed class`);
    for (const key of members) {
      const m = c.methods.find((x) => x.name + x.descriptor === key);
      if (m === undefined) throw new Error(`xerces-identity: ${cls} declares no ${key}`);
      if (m.code === null) continue;
      const sites = decode(m.code)
        .filter((i) => i.op === IF_ACMPEQ || i.op === IF_ACMPNE)
        .map((i) => `${i.op === IF_ACMPEQ ? "eq" : "ne"}@${i.pc}`);
      if (sites.length > 0) out[`${cls}#${key}`] = sites;
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sites = identitySites();
  for (const [m, s] of Object.entries(sites)) console.log(`${m}: ${s.join(" ")}`);
  console.log(`${Object.values(sites).flat().length} sites in ${Object.keys(sites).length} methods`);
}
