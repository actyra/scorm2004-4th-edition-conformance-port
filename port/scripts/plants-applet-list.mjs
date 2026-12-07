// Writes oracle/plants/applet-list.json, run against test/applet-list.test.ts: plants for the statements of
// AppletList and for the Hashtable members this replay is the first to use (remove, size).
// Checks that every "from" occurs exactly once in its file. Equivalents are planted, run and missed before
// their reasons are written.
// Run from port/: node scripts/plants-applet-list.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const a = p("src/org/adl/testsuite/util/AppletList.ts");
const ht = p("src/java/Hashtable.ts");

const plants = [
  a("clinit: another logger", R`Logger.getLogger("org.adl.util.debug.testsuite");`, R`Logger.getLogger("org.adl.util.debug");`),
  a("clinit: capacity 16", R`AppletList.mApplets = new JavaHashtable<string | null, JavaApplet | null>();`, R`AppletList.mApplets = new JavaHashtable<string | null, JavaApplet | null>(16);`),
  a("register: no log", R`    deref(AppletList.mLogger).finest("registering Applet " + javaValueOf(string), at("register"));
`, ""),
  a("register: log at fine", R`deref(AppletList.mLogger).finest("registering Applet "`, R`deref(AppletList.mLogger).fine("registering Applet "`),
  a("register: log after put", R`    deref(AppletList.mLogger).finest("registering Applet " + javaValueOf(string), at("register"));
    deref(AppletList.mApplets).put(string, applet);`, R`    deref(AppletList.mApplets).put(string, applet);
    deref(AppletList.mLogger).finest("registering Applet " + javaValueOf(string), at("register"));`),
  a("register: not kept", R`    deref(AppletList.mApplets).put(string, applet);
`, ""),
  a("register: first one kept", R`    deref(AppletList.mApplets).put(string, applet);`, R`    if (!deref(AppletList.mApplets).containsKey(string)) deref(AppletList.mApplets).put(string, applet);`),
  a("register: null applet skipped", R`    deref(AppletList.mApplets).put(string, applet);`, R`    if (applet !== null) deref(AppletList.mApplets).put(string, applet);`),
  a("remove: no log", R`    deref(AppletList.mLogger).finest("removing Applet " + javaValueOf(string), at("remove"));
`, ""),
  a("remove: logged as registering", R`"removing Applet "`, R`"registering Applet "`),
  a("remove: nothing removed", R`    deref(AppletList.mApplets).remove(string);
`, ""),
  a("remove: null name skipped", R`    deref(AppletList.mApplets).remove(string);`, R`    if (string !== null) deref(AppletList.mApplets).remove(string);`),
  a("getApplet: null name tolerated", R`javaCheckCast(deref(AppletList.mApplets).get(string), isApplet`, R`javaCheckCast(string === null ? null : deref(AppletList.mApplets).get(string), isApplet`),
  a("getApplet: always null", R`    return applet;
  }`, R`    return applet === null ? null : null;
  }`),
  a("hasApplet: inverted", R`    return deref(AppletList.mApplets).containsKey(string);`, R`    return !deref(AppletList.mApplets).containsKey(string);`),
  a("hasApplet: null name false", R`    return deref(AppletList.mApplets).containsKey(string);`, R`    return string !== null && deref(AppletList.mApplets).containsKey(string);`),
  a("size: one more", R`    return deref(AppletList.mApplets).size();`, R`    return deref(AppletList.mApplets).size() + 1;`),

  ht("remove: head of bucket kept", R`        else this.table[index] = e.next;`, R`        else this.table[index] = e;`),
  ht("remove: count kept", R`        this.count--;
        return e.value;`, R`        return e.value;`),
  ht("remove: returns null", R`        this.count--;
        return e.value;`, R`        this.count--;
        return null;`),
  ht("remove: null key tolerated", R`  remove(key: K): V | null {
    if (key === null || key === undefined) throwJava("NullPointerException");`, R`  remove(key: K): V | null {
    if (key === null || key === undefined) return null;`),
];

let bad = 0;
const names = new Set();
for (const pl of plants) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {
  "remove: returns null": "Hashtable.remove's value is discarded by its only caller: AppletList.remove pops it (javap -c AppletList.remove, offset 32: pop), and ledger/jdk-surface.json lists no other ADL unit, translated or not, that references Hashtable.remove (checked 2026-12-07).",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/applet-list.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/applet-list.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
