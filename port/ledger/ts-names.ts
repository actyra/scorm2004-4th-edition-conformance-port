/**
 * TypeScript names of ADL members: the exceptions recorded in ledger/ts-names.json (scripts/ts-names.ts),
 * and the defaults for everything else (a method or field keeps its Java name).
 */
import { readFileSync } from "node:fs";
import type { Ledger, LedgerUnit } from "./generate.ts";

const table = (JSON.parse(readFileSync(new URL("ts-names.json", import.meta.url), "utf8")) as { names: Record<string, string> }).names;

/** The TypeScript name of a member, given its unit id ("java:org.adl...") and ledger member key. */
export function tsName(unitId: string, memberKey: string): string {
  const t = table[`${unitId}#${memberKey}`];
  if (t !== undefined) return t;
  if (memberKey.startsWith("<")) throw new Error(`no TypeScript name recorded for ${unitId}#${memberKey}`);
  const colon = memberKey.indexOf(":");
  const paren = memberKey.indexOf("(");
  return paren >= 0 && (colon < 0 || paren < colon) ? memberKey.slice(0, paren) : memberKey.slice(0, colon);
}

/** The factory for a constructor: `init$X` -> `new$X`. */
export function tsFactory(unitId: string, ctorKey: string): string {
  return "new$" + tsName(unitId, ctorKey).slice("init$".length);
}

/**
 * The unit that declares `memberKey` for class `cls`, searching the superclass chain as Java resolves an
 * inherited method or field (ADL classes only; null when it comes from a JDK class).
 */
export function declaringUnit(ledger: Ledger, cls: string, memberKey: string): LedgerUnit | null {
  const units = new Map(ledger.units.map((u) => [u.id, u]));
  for (let name: string | null | undefined = cls; name; ) {
    const u = units.get(`java:${name}`);
    if (u === undefined) return null;
    if (u.members.some((m) => m.key === memberKey)) return u;
    name = u.superName;
  }
  return null;
}
