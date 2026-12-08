/**
 * Rapid Type Analysis over class files: which members of a library's code can run, from the members another
 * body of code refers to. Used for the Joda-Time slice (scripts/joda-slice.ts) and the Xerces slice
 * (scripts/xerces-slice.ts); the rules are those of docs/design/joda-slice.md, with hooks for what a library
 * does by reflection or through the JDK:
 *
 *  - a static call, static field access or `new` initializes the declaring class and its superclasses;
 *  - `new` instantiates the class; a String constant that names an analysed class counts as instantiating it
 *    too (Class.forName), and with namedConstructor, also runs its no-argument constructor (newInstance());
 *  - static and special calls reach the method they resolve to; a virtual or interface call reaches the
 *    override in every instantiated class that is a subtype of the declared owner, including calls declared on
 *    JDK types;
 *  - JDK code that calls back into the analysed objects is modelled by callbacks (owner pattern -> virtual
 *    calls), by rootVirtuals (always made), and by jdkBodies: the calls of a JDK method with code, followed as
 *    if it were analysed code when a call resolves to it;
 *  - onCall runs for each call the analysed code (or an entry, or a JDK body) makes to a JDK member, and
 *    onReach for each analysed method reached: the hooks for service lookups and reflection.
 */
import { memberRefKey, type ClassInfo, type MemberInfo } from "./classfile.ts";
import { decode, OP } from "./bytecode.ts";

const ACC_STATIC = 0x0008;
const ACC_ABSTRACT = 0x0400;

export const dots = (s: string): string => s.replace(/\//g, ".");

/** What the hooks may do. */
export interface RtaActions {
  instantiate(c: string): void;
  reach(c: string, sig: string): void;
  virtual(declared: string, sig: string): void;
  init(c: string): void;
  /** A call to a static member, as analysed code makes it (resolved, initialized, hooks run). */
  callStatic(owner: string, sig: string): void;
}

export interface RtaOptions {
  /** The analysed classes, by dotted name. */
  info: Map<string, ClassInfo>;
  /** Supertypes of a JDK class (one not in info): [superclass, ...interfaces], or undefined if unknown. */
  jdkSupers(c: string): readonly (string | null)[] | undefined;
  /** JDK classes whose methods call back into the objects handed to them: [owner pattern, [declared type, signature][]]. */
  callbacks: readonly [RegExp, readonly (readonly [string, string])[]][];
  /** Virtual calls the JDK makes on analysed objects whatever the code does. */
  rootVirtuals: readonly (readonly [string, string])[];
  /** Entry points: members as jdk-surface keys ("a/b/C.name:desc"). */
  entries: readonly string[];
  /** A String constant naming an analysed class also runs its no-argument constructor. */
  namedConstructor: boolean;
  /** JDK methods with known calls: "owner#sig" -> [opcode name, owner, sig][]. */
  jdkBodies?: Readonly<Record<string, readonly (readonly [string, string, string])[]>>;
  onCall?(owner: string, sig: string, act: RtaActions): void;
  onReach?(cls: string, sig: string, act: RtaActions): void;
}

export interface RtaResult {
  reached: Set<string>; // "cls#sig"
  reachedFields: Set<string>; // "cls#name:desc"
  instantiated: Set<string>;
  initialized: Set<string>;
  /** JDK bodies followed: "owner#sig". */
  jdkBodiesReached: Set<string>;
  jdkRefs: Map<string, number>;
  classJdkRefs: Map<string, Set<string>>;
  classDeps: Map<string, Set<string>>;
  supers(c: string): string[];
  method(c: string, s: string): MemberInfo | undefined;
}

export function rta(o: RtaOptions): RtaResult {
  const { info } = o;
  const sig = (m: MemberInfo) => m.name + m.descriptor;
  const method = (c: string, s: string) => info.get(c)?.methods.find((m) => sig(m) === s);
  const field = (c: string, s: string) => info.get(c)?.fields.find((f) => `${f.name}:${f.descriptor}` === s);
  const bodies = o.jdkBodies ?? {};

  const supersCache = new Map<string, string[]>();
  const supers = (c: string): string[] => {
    const hit = supersCache.get(c);
    if (hit) return hit;
    const out: string[] = [];
    const stack = [c];
    while (stack.length) {
      const x = stack.pop()!;
      if (out.includes(x)) continue;
      out.push(x);
      const i = info.get(x);
      if (i) stack.push(...(i.superName ? [i.superName] : []), ...i.interfaces);
      else stack.push(...((o.jdkSupers(x) ?? []).filter((s): s is string => s !== null)));
    }
    supersCache.set(c, out);
    return out;
  };
  /**
   * The class whose method a call on c with signature s executes (walking up superclasses), if it has code: an
   * analysed class, or a JDK class with a body in jdkBodies.
   */
  const resolve = (c: string, s: string): string | null => {
    let x: string | null = c;
    for (; x !== null && info.has(x); x = info.get(x)!.superName) {
      const m = method(x, s);
      if (m && (m.access & ACC_ABSTRACT) === 0) return x;
    }
    for (; x !== null && !info.has(x); x = (o.jdkSupers(x) ?? [null])[0]) if (`${x}#${s}` in bodies) return x;
    return null;
  };
  const fieldOwner = (c: string, s: string): string | null => {
    for (const x of supers(c)) if (field(x, s)) return x;
    return null;
  };

  const reached = new Set<string>();
  const reachedFields = new Set<string>();
  const instantiated = new Set<string>();
  const initialized = new Set<string>();
  const jdkBodiesReached = new Set<string>();
  const virtualCalls: { cls: string; sig: string }[] = [];
  const virtualSeen = new Set<string>();
  const jdkRefs = new Map<string, number>();
  const classJdkRefs = new Map<string, Set<string>>();
  const classDeps = new Map<string, Set<string>>();
  const dep = (from: string, to: string) => {
    if (from === to) return;
    if (!classDeps.has(from)) classDeps.set(from, new Set());
    classDeps.get(from)!.add(to);
  };
  const work: [string, string][] = [];

  const reach = (c: string, s: string) => {
    if (!info.has(c)) {
      // A JDK method with a known body.
      const k = `${c}#${s}`;
      if (!(k in bodies) || jdkBodiesReached.has(k)) return;
      jdkBodiesReached.add(k);
      work.push([c, s]);
      return;
    }
    const k = c + "#" + s;
    if (reached.has(k)) return;
    reached.add(k);
    work.push([c, s]);
  };
  const dispatch = (declared: string, s: string, only?: string) => {
    for (const c of only !== undefined ? [only] : [...instantiated]) {
      if (!supers(c).includes(declared)) continue;
      const r = resolve(c, s);
      if (r) reach(r, s);
    }
  };
  const virtual = (declared: string, s: string) => {
    const k = declared + "#" + s;
    if (virtualSeen.has(k)) return;
    virtualSeen.add(k);
    virtualCalls.push({ cls: declared, sig: s });
    dispatch(declared, s);
  };
  const init = (c: string) => {
    for (let x: string | null = c; x !== null && info.has(x); x = info.get(x)!.superName) {
      if (initialized.has(x)) continue;
      initialized.add(x);
      if (method(x, "<clinit>()V")) reach(x, "<clinit>()V");
    }
  };
  const instantiate = (c: string) => {
    if (instantiated.has(c) || !info.has(c)) return;
    instantiated.add(c);
    init(c);
    for (const v of virtualCalls) dispatch(v.cls, v.sig, c);
  };
  const callStatic = (owner: string, s: string) => {
    if (!info.has(owner)) {
      o.onCall?.(owner, s, actions);
      if (`${owner}#${s}` in bodies) reach(owner, s);
      return;
    }
    const r = resolve(owner, s);
    if (r === null) throw new Error(`no static ${owner}.${s}`);
    init(r);
    reach(r, s);
  };
  const actions: RtaActions = { instantiate, reach, virtual, init, callStatic };

  for (const key of o.entries) {
    const dot = key.indexOf(".");
    const colon = key.indexOf(":", dot);
    const owner = dots(key.slice(0, dot));
    const name = key.slice(dot + 1, colon);
    const desc = key.slice(colon + 1);
    if (!desc.startsWith("(")) {
      if (!info.has(owner) && fieldOwner(owner, `${name}:${desc}`) === null) continue; // a JDK constant
      const fo = fieldOwner(owner, `${name}:${desc}`);
      if (fo === null) throw new Error(`entry ${key}: no such field`);
      reachedFields.add(`${fo}#${name}:${desc}`);
      init(fo);
      continue;
    }
    const s = name + desc;
    if (!info.has(owner)) {
      // A JDK member: its hooks, its body if known, and dispatch into analysed subtypes.
      o.onCall?.(owner, s, actions);
      const r = resolve(owner, s);
      if (r !== null) reach(r, s);
      if (name !== "<init>") virtual(owner, s);
      continue;
    }
    if (name === "<init>") {
      instantiate(owner);
      reach(owner, s);
      continue;
    }
    const r = resolve(owner, s);
    const m = r === null ? undefined : method(r, s);
    if (m !== undefined && (m.access & ACC_STATIC) !== 0) {
      init(r!);
      reach(r!, s);
    } else virtual(owner, s);
  }
  for (const [d, s] of o.rootVirtuals) virtual(d, s);

  /** One call the code at c#s makes: op is an invoke opcode, ownerSlash as the bytecode names it. */
  const call = (c: string, s: string, op: number, ownerSlash: string, ms: string, key: string | null) => {
    if (!info.has(dots(ownerSlash.replace(/^\[.*/, "java/lang/Object")))) {
      if (key !== null) {
        jdkRefs.set(key, (jdkRefs.get(key) ?? 0) + 1);
        if (!classJdkRefs.has(c)) classJdkRefs.set(c, new Set());
        classJdkRefs.get(c)!.add(key);
      }
      const owner = dots(ownerSlash.replace(/^\[.*/, "java/lang/Object"));
      o.onCall?.(owner, ms, actions);
      if (op === OP.invokevirtual || op === OP.invokeinterface) virtual(owner, ms);
      else if (`${owner}#${ms}` in bodies) reach(owner, ms);
      for (const [re, cbs] of o.callbacks) if (re.test(ownerSlash)) for (const [d, cs] of cbs) virtual(d, cs);
      return;
    }
    const owner = dots(ownerSlash);
    dep(c, owner);
    if (op === OP.invokestatic) {
      const r = resolve(owner, ms);
      if (r === null) throw new Error(`${c}#${s}: no static ${owner}.${ms}`);
      init(r);
      reach(r, ms);
    } else if (op === OP.invokespecial) {
      const r = resolve(owner, ms);
      if (r === null) throw new Error(`${c}#${s}: no method for invokespecial ${owner}.${ms}`);
      reach(r, ms);
    } else virtual(owner, ms);
  };

  const OPS: Record<string, number> = { invokevirtual: OP.invokevirtual, invokespecial: OP.invokespecial, invokestatic: OP.invokestatic, invokeinterface: OP.invokeinterface };
  while (work.length) {
    const [c, s] = work.pop()!;
    const cls = info.get(c);
    if (cls === undefined) {
      // A JDK body: its calls, made from the JDK.
      for (const [op, owner, ms] of bodies[`${c}#${s}`]) call(c, s, OPS[op], owner.replace(/\./g, "/"), ms, null);
      continue;
    }
    o.onReach?.(c, s, actions);
    const m = method(c, s)!;
    if (m.code === null) continue;
    for (const insn of decode(m.code)) {
      if (insn.cp === undefined) continue;
      const op = insn.op;
      if (op === OP.ldc || op === OP.ldc_w) {
        const str = cls.pool.string(insn.cp);
        if (str !== undefined && info.has(str)) {
          instantiate(str);
          if (o.namedConstructor && method(str, "<init>()V")) reach(str, "<init>()V");
        }
        continue;
      }
      if (op === OP.new || op === OP.checkcast || op === OP.instanceof || op === OP.anewarray || op === OP.multianewarray) {
        const n = cls.pool.className(insn.cp)!.replace(/^\[+L?|;$/g, "");
        if (info.has(dots(n))) {
          dep(c, dots(n));
          if (op === OP.new) instantiate(dots(n));
        }
        continue;
      }
      const isField = op === OP.getstatic || op === OP.putstatic || op === OP.getfield || op === OP.putfield;
      const isCall = op === OP.invokevirtual || op === OP.invokespecial || op === OP.invokestatic || op === OP.invokeinterface;
      if (!isField && !isCall) continue;
      const ref = cls.pool.memberRef(insn.cp)!;
      if (isField) {
        if (!info.has(dots(ref.owner))) {
          const k = memberRefKey(ref);
          jdkRefs.set(k, (jdkRefs.get(k) ?? 0) + 1);
          if (!classJdkRefs.has(c)) classJdkRefs.set(c, new Set());
          classJdkRefs.get(c)!.add(k);
          continue;
        }
        const owner = dots(ref.owner);
        dep(c, owner);
        const fs = `${ref.name}:${ref.descriptor}`;
        const fo = fieldOwner(owner, fs);
        if (fo === null && supers(owner).some((x) => !info.has(x) && x !== "java.lang.Object")) {
          // A field a JDK superclass declares (JDOM's ContentList extends java.util.AbstractList and writes
          // its modCount): a JDK member.
          const k = memberRefKey(ref);
          jdkRefs.set(k, (jdkRefs.get(k) ?? 0) + 1);
          if (!classJdkRefs.has(c)) classJdkRefs.set(c, new Set());
          classJdkRefs.get(c)!.add(k);
          continue;
        }
        if (fo === null) throw new Error(`${c}#${s}: no field ${owner}.${fs}`);
        reachedFields.add(`${fo}#${fs}`);
        if (op === OP.getstatic || op === OP.putstatic) init(fo);
        continue;
      }
      call(c, s, op, ref.owner, ref.name + ref.descriptor, memberRefKey(ref));
    }
  }
  return { reached, reachedFields, instantiated, initialized, jdkBodiesReached, jdkRefs, classJdkRefs, classDeps, supers, method };
}
