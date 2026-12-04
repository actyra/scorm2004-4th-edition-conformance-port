/**
 * Replays call-oracle scenarios (oracle/call-oracle.js) against the translated classes and compares each
 * step's record with the golden one.
 *
 * Resolution follows docs/design/translation-conventions.md section 3: a method whose name is overloaded
 * in the class is `name$<letters>` (S String, I int, J long, D double, Z boolean, C char, O other), else
 * `name`; a class with several constructors exposes `static new$<letters>(...)`. Before each scenario
 * the bundle cache is cleared and every registered class's $clinit runs again, which is what the oracle's
 * fresh class loader does on the Java side. The replay runs with Java profile "8", the oracle's JVM.
 */
import { readFileSync } from "node:fs";
import { asJava, setJavaProfile } from "../../src/java/runtime.ts";
import { resetBundleCache } from "../../src/java/properties.ts";
import { setSystemOut } from "../../src/java/system.ts";

export interface Step {
  new?: string;
  static?: string;
  call?: string;
  get?: string;
  field?: string;
  method?: string;
  desc?: string;
  args?: unknown[];
  as?: string;
}
export interface Scenario {
  name: string;
  steps: Step[];
}
export interface StepRecord {
  ret?: unknown;
  thr?: string;
  out?: string;
  jul?: unknown;
}
export interface Golden {
  scenarios: { name: string; results: StepRecord[] }[];
}

/** A translated class: its static side, with $clinit. */
export type JavaClass = { $clinit?: () => void } & Record<string, unknown>;

const LETTER: Record<string, string> = { "Ljava/lang/String;": "S", I: "I", J: "J", D: "D", Z: "Z", C: "C" };

/** Parameter and return descriptors of a JVM method descriptor. */
export function splitDescriptor(desc: string): { params: string[]; ret: string } {
  const close = desc.indexOf(")");
  const inner = desc.slice(1, close);
  const params: string[] = [];
  let i = 0;
  while (i < inner.length) {
    let j = i;
    while (inner[j] === "[") j++;
    if (inner[j] === "L") j = inner.indexOf(";", j);
    params.push(inner.slice(i, j + 1));
    i = j + 1;
  }
  return { params, ret: desc.slice(close + 1) };
}

export function overloadSuffix(desc: string): string {
  return splitDescriptor(desc).params.map((p) => LETTER[p] ?? "O").join("");
}

function resolve(target: Record<string, unknown>, name: string, desc: string): (...a: unknown[]) => unknown {
  const suffixed = `${name}$${overloadSuffix(desc)}`;
  const f = (suffixed in target ? target[suffixed] : target[name]) as unknown;
  if (typeof f !== "function") throw new Error(`replay: no member ${name} / ${suffixed}`);
  return f as (...a: unknown[]) => unknown;
}

function record(v: unknown, retDesc: string): unknown {
  if (v === null || v === undefined) return null;
  if (retDesc === "J") return { long: String(v) };
  if (retDesc === "D" || retDesc === "F") {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, v as number);
    return { double: dv.getBigInt64(0).toString() };
  }
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  const name = (v as { constructor?: { $javaName?: string } }).constructor?.$javaName;
  if (name === undefined) throw new Error("replay: returned object has no $javaName");
  return { obj: name, str: String(v) };
}

export function replay(classes: Record<string, JavaClass>, scenario: Scenario): StepRecord[] {
  setJavaProfile("8");
  let out = "";
  setSystemOut((t) => {
    out += t;
  });
  try {
    resetBundleCache();
    for (const c of Object.values(classes)) c.$clinit?.();
    const refs: Record<string, unknown> = {};
    const cls = (name: string): JavaClass => {
      const c = classes[name];
      if (c === undefined) throw new Error(`replay: class ${name} is not registered`);
      return c;
    };
    const arg = (a: unknown): unknown => (a !== null && typeof a === "object" && "ref" in (a as object) ? refs[(a as { ref: string }).ref] : a);
    return scenario.steps.map((s) => {
      out = "";
      const rec: StepRecord = {};
      try {
        let v: unknown;
        let retDesc = "V";
        if (s.new !== undefined) {
          const c = cls(s.new);
          const args = (s.args ?? []).map(arg);
          const factory = c[`new$${overloadSuffix(s.desc!)}`];
          v = typeof factory === "function" ? (factory as (...a: unknown[]) => unknown)(...args) : new (c as unknown as new (...a: unknown[]) => unknown)(...args);
          retDesc = "L";
        } else if (s.get !== undefined) {
          const holder = refs[s.get] ?? cls(s.get);
          v = (holder as Record<string, unknown>)[s.field!];
          retDesc = "L";
        } else {
          const target = (s.call !== undefined ? refs[s.call] : cls(s.static!)) as Record<string, unknown>;
          const f = resolve(target, s.method!, s.desc!);
          retDesc = splitDescriptor(s.desc!).ret;
          v = f.apply(target, (s.args ?? []).map(arg));
        }
        if (s.as !== undefined) refs[s.as] = v;
        rec.ret = record(v, retDesc);
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        rec.thr = j.toString();
      }
      if (out !== "") rec.out = out;
      return rec;
    });
  } finally {
    setSystemOut(() => {});
    setJavaProfile("6");
  }
}

export function loadJson<T>(url: URL): T {
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

/** Compares a replayed scenario with its golden records; returns readable mismatches. */
export function diff(scenario: Scenario, want: StepRecord[], got: StepRecord[], limit = 10): string[] {
  const out: string[] = [];
  if (want.length !== got.length) out.push(`step count ${got.length}, golden ${want.length}`);
  for (let i = 0; i < Math.min(want.length, got.length) && out.length < limit; i++) {
    const w = JSON.stringify(want[i]);
    const g = JSON.stringify(got[i]);
    if (w !== g) out.push(`#${i} ${JSON.stringify(scenario.steps[i]).slice(0, 200)}\n   want ${w.slice(0, 400)}\n   got  ${g.slice(0, 400)}`);
  }
  return out;
}
