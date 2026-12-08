/**
 * Prints ledger coverage: how many of ADL's members are translated, replaced by a host interface,
 * inlined, carried as data, or still open - overall, per unit kind and per test.
 *
 *   node --experimental-strip-types ledger/report.ts [--open <test>]
 */
import { loadLedger, measure, summarize } from "./check.ts";

const ledger = loadLedger();
const cov = measure(ledger);
const rows = summarize(ledger, cov);
const pct = (n: number, d: number) => (d === 0 ? "-" : `${((100 * n) / d).toFixed(1)}%`);
console.log("scope               total  translated   host  inlined  resource    open   done");
for (const r of rows) {
  const done = r.total - r.open;
  console.log(
    `${r.scope.padEnd(18)} ${String(r.total).padStart(6)} ${String(r.translated).padStart(11)} ${String(r.host).padStart(6)} ${String(r.inlined).padStart(8)} ${String(r.resource).padStart(9)} ${String(r.open).padStart(7)} ${pct(done, r.total).padStart(6)}`,
  );
}
const i = process.argv.indexOf("--open");
if (i > 0) {
  const t = process.argv[i + 1];
  console.log(`\nopen units for ${t}:`);
  for (const u of ledger.units) {
    const inScope = t === "shared" ? u.tests.length === 0 : u.tests.includes(t as never);
    if (!inScope) continue;
    const open = u.members.filter((m) => !cov.marks.has(`${u.id}#${m.key}`)).length;
    if (open) console.log(`  ${u.id}  (${open}/${u.members.length})`);
  }
}
if (cov.errors.length) {
  console.log(`\n${cov.errors.length} ledger error(s):`);
  for (const e of cov.errors) console.log(`  ${e}`);
  process.exit(1);
}
