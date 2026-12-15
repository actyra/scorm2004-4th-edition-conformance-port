/**
 * Step 3's layers (docs/design/cp-xml.md section 6): the Xerces classes of ADL's DOM parse (scripts/sax-frontier.ts,
 * domRequired) in the order they are translated, and the references from a layer to a later one, read from the
 * bytecode of the required methods. There is none, so each layer is translated and tested without those after it; a
 * call the later layer overrides is made on the earlier layer's class.
 */
import { decode, OP } from "./lib/bytecode.ts";
import { domRequired } from "./sax-frontier.ts";
import { loadXercesClasses } from "./xerces-slice.ts";

/** Each layer's classes, less "org.apache.xerces."; the first that matches has the class. Core is the rest of dom. */
const LAYERS: readonly (readonly [string, RegExp])[] = [
  ["parser", /^parsers\.(AbstractDOMParser|DOMParser)$/],
  ["deferred", /^dom\.Deferred/],
  ["document", /^dom\.(DocumentImpl(\$.*)?|DOMImplementationImpl|LCount|events\..*)$/],
  ["core", /^dom\./],
];
const ORDER = ["core", "document", "deferred", "parser"];

export function layerOf(cls: string): string | null {
  const short = cls.replace("org.apache.xerces.", "");
  return LAYERS.find(([, re]) => re.test(short))?.[0] ?? null;
}

/** "class#member -> class", for each reference of a required method to a later layer. */
export function upwardReferences(): string[] {
  const info = loadXercesClasses();
  const out = new Set<string>();
  for (const [cls, members] of domRequired().members) {
    const from = layerOf(cls);
    const ci = info.get(cls);
    if (from === null || ci === undefined) continue;
    for (const key of members) {
      const m = ci.methods.find((x) => x.name + x.descriptor === key);
      if (!m?.code) continue;
      for (const ins of decode(m.code)) {
        if (ins.cp === undefined) continue;
        const type = ins.op === OP.new || ins.op === OP.checkcast || ins.op === OP.instanceof;
        const target = (type ? ci.pool.className(ins.cp) : ci.pool.memberRef(ins.cp)?.owner)?.replace(/\//g, ".");
        const to = target === undefined ? null : layerOf(target);
        if (to !== null && ORDER.indexOf(to) > ORDER.indexOf(from)) out.add(`${cls}#${key} -> ${target}`);
      }
    }
  }
  return [...out].sort();
}
