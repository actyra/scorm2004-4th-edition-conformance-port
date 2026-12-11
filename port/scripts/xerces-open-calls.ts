/**
 * The calls the SAX parse's record leaves open. oracle/sax-touched.json lists the Xerces methods the SAX parse
 * runs; a method in it may hold a branch no corpus input takes, and that branch may call a Xerces method the
 * record does not list. The branch is translated with its method (docs/design/cp-xml.md section 6), so what it
 * calls is needed too. This lists those callees, and what they call in turn.
 *
 *   node --experimental-strip-types --no-warnings scripts/xerces-open-calls.ts [class prefix...]
 *
 * With prefixes, only the executed methods of classes whose name starts with one of them are read (a simple
 * prefix of the binary name: org.apache.xerces.impl.XMLEntityManager takes its nested classes too).
 *
 * The callee is the method the instruction names; a call to an abstract method or an interface is listed as
 * abstract and not followed, so an override it dispatches to is not found.
 * Deterministic: classes and members sorted.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode, OP } from "./lib/bytecode.ts";
import type { ClassInfo, MemberInfo, MemberRef } from "./lib/classfile.ts";
import { SAX_TOUCHED_PATH, type SaxTouched } from "./sax-touched.ts";
import { loadXercesClasses } from "./xerces-slice.ts";

const INVOKES = new Set<number>([OP.invokevirtual, OP.invokespecial, OP.invokestatic, OP.invokeinterface]);

export interface OpenCall {
  /** "<class>#<name><descriptor>" of the callee that declares the body, or the abstract method. */
  member: string;
  abstract: boolean;
  instructions: number;
  /** The executed or open methods that call it. */
  from: string[];
}

/** The methods reached from the executed ones (of the classes named) that the record does not list. */
export function openCalls(prefixes: string[] = []): OpenCall[] {
  const touched = (JSON.parse(readFileSync(SAX_TOUCHED_PATH, "utf8")) as SaxTouched).executed;
  const info = loadXercesClasses();
  const executed = new Set(Object.entries(touched).flatMap(([c, ms]) => ms.map((m) => `${c}#${m}`)));
  // The method as the instruction names it, which the named class must declare: the lookup does not go up to a
  // superclass, and throws for a call that would need it. None does: the run over the whole parse completes.
  const find = (member: string): { c: ClassInfo; m: MemberInfo } => {
    const c = info.get(member.slice(0, member.indexOf("#")));
    const m = c?.methods.find((x) => x.name + x.descriptor === member.slice(member.indexOf("#") + 1));
    if (c === undefined || m === undefined) throw new Error(`xerces-open-calls: ${member} is not declared there`);
    return { c, m };
  };
  const open = new Map<string, OpenCall>();
  const queue = [...executed].filter((x) => prefixes.length === 0 || prefixes.some((p) => x.startsWith(p))).sort();
  const seen = new Set(queue);
  while (queue.length > 0) {
    const from = queue.shift() as string;
    const at = find(from);
    if (at.m.code === null) continue;
    for (const i of decode(at.m.code)) {
      if (!INVOKES.has(i.op)) continue;
      const ref = at.c.pool.memberRef(i.cp as number) as MemberRef;
      const owner = ref.owner.replace(/\//g, ".");
      if (!info.has(owner)) continue;
      const member = `${owner}#${ref.name}${ref.descriptor}`;
      if (executed.has(member)) continue;
      const code = find(member).m.code;
      const abstract = code === null;
      const o = open.get(member) ?? { member, abstract, instructions: code === null ? 0 : decode(code).length, from: [] };
      if (!o.from.includes(from)) o.from.push(from);
      open.set(member, o);
      if (!abstract && !seen.has(member)) {
        seen.add(member);
        queue.push(member);
      }
    }
  }
  return [...open.values()].sort((a, b) => (a.member < b.member ? -1 : 1));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const calls = openCalls(process.argv.slice(2));
  for (const c of calls) console.log(`${c.member} ${c.abstract ? "abstract" : c.instructions} <- ${c.from.map((f) => f.slice(f.lastIndexOf(".") + 1)).join(", ")}`);
  console.log(`${calls.length} methods, ${calls.reduce((n, c) => n + c.instructions, 0)} instructions`);
}
