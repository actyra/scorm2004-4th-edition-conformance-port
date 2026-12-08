/**
 * The Joda slice's dependencies member by member, for splitting the translation into pieces that each
 * typecheck and replay on their own (docs/design/joda-slice.md section 11).
 *
 *   npm run -s joda-member-order              components (largest first) and the dependency-first order
 *   npm run -s joda-member-order -- --json    the same as JSON
 *   ... -- --typed                            virtual calls need only the static type (see buildMemberGraph)
 *
 * Nodes are the reached members of ledger/joda-slice.json plus one "class" node per slice class (its
 * declaration: `class X extends Y implements Z`). Edges, from what the bytecode of each reached method does
 * (the same instruction walk as scripts/joda-slice.ts):
 *  - a static or special call: the method it resolves to;
 *  - a virtual or interface call (on a Joda type, or on a JDK type such as Object.toString): the override in
 *    every instantiated slice class below the declared owner, as RTA reaches them;
 *  - a JDK call that calls back into Joda objects (hash collections, sorting, string conversion): those
 *    callbacks, as in scripts/joda-slice.ts;
 *  - a field access: the field; a static access or `new`: the <clinit> of the class and its superclasses
 *    (initialization); `new`, a cast, instanceof or an array of a class: that class's declaration;
 *  - every member: its own class's declaration; a class declaration: its superclass's and interfaces'.
 * A `new` does not add an edge to the constructor: the constructor call is its own invokespecial.
 *
 * A strongly connected component of this graph is the smallest unit that can be translated: each member
 * needs every other member of its component. The order lists components with dependencies first, so any
 * prefix of it is closed (nothing in it needs a later component).
 */
import { readFileSync } from "node:fs";
import { decode, OP } from "./lib/bytecode.ts";
import { type ClassInfo, type MemberInfo } from "./lib/classfile.ts";
import { loadJodaClasses, SLICE_PATH, type Slice } from "./joda-slice.ts";

const ACC_ABSTRACT = 0x0400;

const JDK_SUPERS: Record<string, string[]> = {
  "java.lang.IllegalArgumentException": ["java.lang.RuntimeException"],
  "java.lang.RuntimeException": ["java.lang.Exception"],
  "java.lang.Exception": ["java.lang.Throwable"],
  "java.lang.Throwable": ["java.lang.Object", "java.io.Serializable"],
  "java.security.BasicPermission": ["java.security.Permission", "java.io.Serializable"],
  "java.security.Permission": ["java.lang.Object", "java.security.Guard", "java.io.Serializable"],
};
const CALLBACKS: [RegExp, [string, string][]][] = [
  [/^java\/util\/(HashMap|Hashtable|HashSet|TreeMap|TreeSet|WeakHashMap|Map|Set)$/, [["java.lang.Object", "hashCode()I"], ["java.lang.Object", "equals(Ljava/lang/Object;)Z"], ["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/util\/(Arrays|Collections)$/, [["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/lang\/(StringBuffer|StringBuilder|String)$/, [["java.lang.Object", "toString()Ljava/lang/String;"]]],
];

export interface MemberGraph {
  /** Node ids: "cls#member" for reached members, "cls#class" for declarations. */
  nodes: string[];
  edges: Map<string, Set<string>>;
  instructions: Map<string, number>;
}

const dots = (s: string) => s.replace(/\//g, ".");
const CLASS = "class";

export function buildMemberGraph(slice: Slice, info: Map<string, ClassInfo> = loadJodaClasses(), typed = false): MemberGraph {
  const sig = (m: MemberInfo) => m.name + m.descriptor;
  const method = (c: string, s: string) => info.get(c)?.methods.find((m) => sig(m) === s);
  const field = (c: string, s: string) => info.get(c)?.fields.find((f) => `${f.name}:${f.descriptor}` === s);
  const supers = (c: string): string[] => {
    const out: string[] = [];
    const stack = [c];
    while (stack.length) {
      const x = stack.pop()!;
      if (out.includes(x)) continue;
      out.push(x);
      const i = info.get(x);
      if (i) stack.push(...(i.superName ? [i.superName] : []), ...i.interfaces);
      else stack.push(...(JDK_SUPERS[x] ?? []));
    }
    return out;
  };
  const resolve = (c: string, s: string): string | null => {
    for (let x: string | null = c; x !== null && info.has(x); x = info.get(x)!.superName) {
      const m = method(x, s);
      if (m && (m.access & ACC_ABSTRACT) === 0) return x;
    }
    return null;
  };
  const fieldOwner = (c: string, s: string): string | null => {
    for (const x of supers(c)) if (field(x, s)) return x;
    return null;
  };

  const inSlice = (c: string) => c in slice.classes;
  const reached = new Set<string>();
  for (const [c, e] of Object.entries(slice.classes)) for (const m of e.members) reached.add(`${c}#${m}`);
  const instantiated = Object.keys(slice.classes).filter((c) => slice.classes[c].instantiated);

  const nodes: string[] = [];
  const edges = new Map<string, Set<string>>();
  const instructions = new Map<string, number>();
  const node = (id: string) => {
    if (!edges.has(id)) {
      edges.set(id, new Set());
      nodes.push(id);
    }
  };
  const edge = (from: string, to: string) => {
    if (from === to) return;
    if (!reached.has(to) && !to.endsWith("#" + CLASS)) throw new Error(`${from} -> ${to}: not a reached member`);
    node(to);
    edges.get(from)!.add(to);
  };
  const decl = (c: string) => `${c}#${CLASS}`;
  const clinits = (from: string, c: string) => {
    for (let x: string | null = c; x !== null && info.has(x); x = info.get(x)!.superName) {
      const k = `${x}#<clinit>()V`;
      if (reached.has(k)) edge(from, k);
      edge(from, decl(x));
    }
  };
  const dispatch = (from: string, declared: string, s: string) => {
    if (typed) {
      // Typed: the call needs the method on the static type only: its implementation there, or the
      // declaration (part of the class declaration); overrides come with their own classes (below).
      if (!inSlice(declared)) return;
      const r = resolve(declared, s);
      if (r !== null && reached.has(`${r}#${s}`)) edge(from, `${r}#${s}`);
      else edge(from, decl(declared));
      return;
    }
    for (const c of instantiated) {
      if (!supers(c).includes(declared)) continue;
      const r = resolve(c, s);
      if (r !== null && reached.has(`${r}#${s}`)) edge(from, `${r}#${s}`);
    }
  };

  for (const c of Object.keys(slice.classes)) {
    node(decl(c));
    const i = info.get(c)!;
    for (const x of [...(i.superName ? [i.superName] : []), ...i.interfaces]) if (inSlice(x)) edge(decl(c), decl(x));
  }
  if (typed) {
    // A class declaration carries its reached methods that override a supertype method: a class without
    // them would silently run the inherited version, and a concrete class must implement abstract ones.
    for (const id of reached) {
      const h = id.indexOf("#");
      const c = id.slice(0, h);
      const s = id.slice(h + 1);
      if (!s.includes("(") || s.startsWith("<")) continue;
      const overrides = supers(c).some((x) => x !== c && info.get(x)?.methods.some((m) => sig(m) === s));
      if (overrides) edge(decl(c), id);
    }
  }
  for (const id of reached) {
    node(id);
    const h = id.indexOf("#");
    const c = id.slice(0, h);
    const s = id.slice(h + 1);
    edge(id, decl(c));
    if (!s.includes("(")) continue;
    const cls = info.get(c)!;
    const m = method(c, s)!;
    if (m.code === null) {
      instructions.set(id, 0);
      continue;
    }
    const insns = decode(m.code);
    instructions.set(id, insns.length);
    for (const insn of insns) {
      if (insn.cp === undefined) continue;
      const op = insn.op;
      if (op === OP.ldc || op === OP.ldc_w) {
        const str = cls.pool.string(insn.cp);
        if (str !== undefined && inSlice(str)) clinits(id, str);
        continue;
      }
      if (op === OP.new || op === OP.checkcast || op === OP.instanceof || op === OP.anewarray) {
        const n = dots(cls.pool.className(insn.cp)!.replace(/^\[+L?|;$/g, ""));
        if (inSlice(n)) {
          if (op === OP.new) clinits(id, n);
          else edge(id, decl(n));
        }
        continue;
      }
      const isField = op === OP.getstatic || op === OP.putstatic || op === OP.getfield || op === OP.putfield;
      const isCall = op === OP.invokevirtual || op === OP.invokespecial || op === OP.invokestatic || op === OP.invokeinterface;
      if (!isField && !isCall) continue;
      const ref = cls.pool.memberRef(insn.cp)!;
      if (!ref.owner.startsWith("org/joda/")) {
        if (op === OP.invokevirtual || op === OP.invokeinterface) dispatch(id, dots(ref.owner.replace(/^\[.*/, "java/lang/Object")), ref.name + ref.descriptor);
        for (const [re, cbs] of CALLBACKS) if (re.test(ref.owner)) for (const [d, cs] of cbs) dispatch(id, d, cs);
        continue;
      }
      const owner = dots(ref.owner);
      if (isField) {
        const fs = `${ref.name}:${ref.descriptor}`;
        const o = fieldOwner(owner, fs)!;
        edge(id, `${o}#${fs}`);
        if (op === OP.getstatic || op === OP.putstatic) clinits(id, o);
        continue;
      }
      const ms = ref.name + ref.descriptor;
      if (op === OP.invokestatic) {
        const r = resolve(owner, ms)!;
        clinits(id, r);
        edge(id, `${r}#${ms}`);
      } else if (op === OP.invokespecial) {
        edge(id, `${resolve(owner, ms)!}#${ms}`);
      } else dispatch(id, owner, ms);
    }
  }
  return { nodes, edges, instructions };
}

/** Strongly connected components (Tarjan, iterative), dependencies first. */
export function components(g: MemberGraph): string[][] {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const out: string[][] = [];
  let n = 0;
  for (const root of [...g.nodes].sort()) {
    if (index.has(root)) continue;
    const frames: { v: string; it: Iterator<string> }[] = [];
    const open = (v: string) => {
      index.set(v, n);
      low.set(v, n);
      n++;
      stack.push(v);
      onStack.add(v);
      frames.push({ v, it: [...g.edges.get(v)!].sort()[Symbol.iterator]() });
    };
    open(root);
    while (frames.length) {
      const f = frames[frames.length - 1];
      const next = f.it.next();
      if (!next.done) {
        const w = next.value;
        if (!index.has(w)) open(w);
        else if (onStack.has(w)) low.set(f.v, Math.min(low.get(f.v)!, index.get(w)!));
        continue;
      }
      frames.pop();
      if (frames.length) {
        const p = frames[frames.length - 1].v;
        low.set(p, Math.min(low.get(p)!, low.get(f.v)!));
      }
      if (low.get(f.v) === index.get(f.v)) {
        const comp: string[] = [];
        let w: string;
        do {
          w = stack.pop()!;
          onStack.delete(w);
          comp.push(w);
        } while (w !== f.v);
        out.push(comp.sort());
      }
    }
  }
  return out;
}

if (process.argv[1]?.endsWith("joda-member-order.ts")) {
  const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as Slice;
  const g = buildMemberGraph(slice, loadJodaClasses(), process.argv.includes("--typed"));
  const comps = components(g);
  const short = (id: string) => id.replace(/^org\.joda\.time\./, "");
  const insns = (comp: string[]) => comp.reduce((a, id) => a + (g.instructions.get(id) ?? 0), 0);
  const members = (comp: string[]) => comp.filter((id) => !id.endsWith("#" + CLASS)).length;
  const classesOf = (comp: string[]) => [...new Set(comp.map((id) => short(id.slice(0, id.indexOf("#")))))].sort();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(comps.map((c) => ({ members: c, instructions: insns(c) })), null, 1));
  } else {
    const nontrivial = comps.filter((c) => c.length > 1).sort((a, b) => insns(b) - insns(a));
    console.log(`${g.nodes.length} nodes (${[...g.nodes].filter((id) => !id.endsWith("#" + CLASS)).length} members), ${[...g.edges.values()].reduce((a, s) => a + s.size, 0)} edges, ${comps.length} components, ${nontrivial.length} with more than one node`);
    for (const c of nontrivial.slice(0, 15)) {
      const cls = classesOf(c);
      console.log(`  ${members(c)} members, ${insns(c)} insns, ${cls.length} classes: ${cls.slice(0, 12).join(", ")}${cls.length > 12 ? ", ..." : ""}`);
    }
  }
}
