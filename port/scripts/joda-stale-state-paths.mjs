// From joda-direct's iso-* scenarios and golden (the jar's own objects): for every MatchingParser option
// after the first, does parsing reach a nested MatchingParser before any element that changes the bucket?
// Only literals change nothing. Prints each such path, then a count.
// Cited by oracle/plants/joda-core.json's equivalent for SavedState.restoreState returning false.
// Usage: node scripts/joda-stale-state-paths.mjs <port root>
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const sc = JSON.parse(readFileSync(join(root, "oracle/scenarios/joda-direct.json"), "utf8"));
const golden = JSON.parse(readFileSync(join(root, "oracle/golden/joda-direct.json"), "utf8")).scenarios;
const LITERAL = /\$(CharacterLiteral|StringLiteral)$/;
let hits = 0;
let options = 0;
for (const s of sc.filter((x) => x.name.startsWith("iso-"))) {
  const r = golden.find((x) => x.name === s.name).results;
  const cls = new Map();
  const arrays = new Map();
  const children = new Map();
  s.steps.forEach((st, i) => {
    const ret = r[i].ret;
    if (st.as === undefined || ret === null || typeof ret !== "object") return;
    if (typeof ret.obj === "string") cls.set(st.as, ret.obj);
    if (typeof ret.array === "number") arrays.set(st.as, ret.array);
    if (st.get !== undefined) children.set(`${st.get}.${st.field}`, st.as);
    if (st.element !== undefined) children.set(`${st.element}[${st.index}]`, st.as);
  });
  const parsersOf = (ref, field) => {
    const arr = children.get(`${ref}.${field}`);
    if (arr === undefined) return [];
    const out = [];
    for (let i = 0; i < (arrays.get(arr) ?? 0); i++) out.push(children.get(`${arr}[${i}]`) ?? null);
    return out;
  };
  // The first element that is not a literal, following a Composite's parsers in order.
  const leading = (ref) => {
    const k = cls.get(ref);
    if (k === undefined) return null;
    if (k.endsWith("$Composite")) {
      for (const p of parsersOf(ref, "iParsers")) {
        if (p === null) continue;
        if (LITERAL.test(cls.get(p) ?? "")) continue;
        return leading(p);
      }
      return null;
    }
    return ref;
  };
  // A literal's text: what its own printTo printed (the walk prints with every printer node).
  const textOf = new Map();
  s.steps.forEach((st, i) => {
    if (st.method === "printTo" && !textOf.has(st.call) && s.steps[i + 1]?.text !== undefined) textOf.set(st.call, r[i + 1].ret);
  });
  const describe = (ref) => {
    if (ref === null) return "null";
    const k = (cls.get(ref) ?? "?").split("$").pop();
    if (k === "Composite") return "[" + parsersOf(ref, "iParsers").map(describe).join(" ") + "]";
    if (k === "MatchingParser") return "M{" + parsersOf(ref, "iParsers").map(describe).join(" | ") + "}";
    if (/Literal/.test(k)) return JSON.stringify(textOf.get(ref));
    return k;
  };
  for (const [ref, k] of cls) {
    if (!k.endsWith("$MatchingParser")) continue;
    parsersOf(ref, "iParsers").forEach((opt, i) => {
      if (i === 0 || opt === null) return;
      options++;
      const lead = leading(opt);
      if (lead !== null && (cls.get(lead) ?? "").endsWith("$MatchingParser")) {
        hits++;
        console.log(`${s.name}: option ${i} of ${ref}\n    ` + parsersOf(ref, "iParsers").map(describe).join("\n  | "));
      }
    });
  }
}
console.log(`options after the first: ${options}; reaching a MatchingParser past literals only: ${hits}`);
