/**
 * Step 3's layers (docs/design/cp-xml.md section 6): the Xerces classes of ADL's DOM parse (scripts/sax-frontier.ts,
 * domRequired) in the order they are translated, and the references from a layer to a later one, read from the
 * bytecode of the required methods. There is none, so each layer is translated and tested without those after it; a
 * call the later layer overrides is made on the earlier layer's class.
 *
 * Every class the DOM parse needs has a layer: step 2's, for a class the SAX parse needs too, or one of the four. A
 * class without one is an error, not a class left out: util.DOMErrorHandlerWrapper, which CoreDocumentImpl's
 * constructor creates, was left out at first.
 *
 * Not counted: what an arm held for a later step refers to (ledger/held-arms.json), which names its method and classes.
 */
import { readFileSync } from "node:fs";
import { decode, OP } from "./lib/bytecode.ts";
import { domRequired, saxRequired } from "./sax-frontier.ts";
import { loadXercesClasses } from "./xerces-slice.ts";

/** Each layer's classes, less "org.apache.xerces."; the first that matches has the class. Core is the rest of dom. */
const LAYERS: readonly (readonly [string, RegExp])[] = [
  ["parser", /^parsers\.(AbstractDOMParser|DOMParser)$/],
  ["deferred", /^dom\.Deferred/],
  ["document", /^dom\.(DocumentImpl(\$.*)?|DOMImplementationImpl|LCount|events\..*)$/],
  ["core", /^(dom3?\.|util\.DOMErrorHandlerWrapper$)/],
];
const ORDER = ["step 2", "core", "document", "deferred", "parser"];

const info = loadXercesClasses();
const held = (JSON.parse(readFileSync(new URL("../ledger/held-arms.json", import.meta.url), "utf8")) as { holds: { method: string; waitsFor: string[] }[] }).holds;
const step2 = saxRequired().members;
/** An interface of methods without code: no trace or fixpoint names it, and referring to it runs nothing. */
function declaresNoCode(cls: string): boolean {
  const ci = info.get(cls);
  return ci !== undefined && ci.methods.every((m) => m.code === null);
}
export function layerOf(cls: string): string {
  const short = cls.replace("org.apache.xerces.", "");
  const layer = LAYERS.find(([, re]) => re.test(short))?.[0] ?? (step2.has(cls) || declaresNoCode(cls) ? "step 2" : undefined);
  if (layer === undefined) throw new Error(`${cls} is in no layer of scripts/dom-layers.ts`);
  return layer;
}

/** "class#member -> class", for each reference of a required method to a later layer. */
export function upwardReferences(): string[] {
  const out = new Set<string>();
  for (const [cls, members] of domRequired().members) {
    const from = layerOf(cls);
    const ci = info.get(cls);
    if (ci === undefined) throw new Error(`${cls} is not in the jar`);
    for (const key of members) {
      const m = ci.methods.find((x) => x.name + x.descriptor === key);
      if (!m?.code) continue;
      const waits = held.filter((h) => h.method === `java:${cls}#${key}`).flatMap((h) => h.waitsFor);
      for (const ins of decode(m.code)) {
        if (ins.cp === undefined) continue;
        const type = ins.op === OP.new || ins.op === OP.checkcast || ins.op === OP.instanceof;
        const target = (type ? ci.pool.className(ins.cp) : ci.pool.memberRef(ins.cp)?.owner)?.replace(/\//g, ".");
        if (target === undefined || !info.has(target) || target.startsWith("org.w3c.") || waits.includes(target)) continue;
        const to = layerOf(target);
        if (ORDER.indexOf(to) > ORDER.indexOf(from)) out.add(`${cls}#${key} -> ${target}`);
      }
    }
  }
  return [...out].sort();
}
