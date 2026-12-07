// Writes oracle/plants/lms-messages.json, run against test/lms-messages.test.ts: hand plants for every
// statement of LMSMessages (each test crossed or dropped, each call dropped, each constant and offset moved,
// each dereference whose loss shows) and for ResourceBundle.getBundle(String, Locale) in src/java/properties.ts,
// whose evidence is the same replay. Checks that every "from" occurs exactly once in its file. Equivalents are
// planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-messages.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const lm = p("src/org/adl/testsuite/rte/lms/util/LMSMessages.ts");
const pr = p("src/java/properties.ts");

const plants = [
  // <clinit>, <init>
  lm("clinit: a bundle's name wrong", R`"org.adl.testsuite.rte.lms.properties.commands", "org`, R`"org.adl.testsuite.rte.lms.properties.command", "org`),
  lm("clinit: Instructions not loaded", R`"org.adl.testsuite.rte.lms.properties.Instructions", `, ""),
  lm("init: no locale map", R`    this.mLocales = JavaHashMap.new$() as`, R`    void JavaHashMap.new$() as`),
  // getInstance, getIt, setLocale
  lm("getInstance: another default locale", R`LMSMessages.getIt(JavaLocale.getDefault())`, R`LMSMessages.getIt(JavaLocale.new$SS("fr", "FR"))`),
  lm("getInstance: a null locale", R`LMSMessages.getIt(JavaLocale.getDefault())`, R`LMSMessages.getIt(null)`),
  lm("getInstance(Locale): the default instead", R`    return LMSMessages.getIt(locale);`, R`    return LMSMessages.getIt(JavaLocale.getDefault());`),
  lm("getIt: a new instance every time", R`    if (LMSMessages.instance === null) {`, R`    if (true) {`),
  lm("getIt: the locale not set", R`    LMSMessages.instance.setLocale(locale);
`, ""),
  lm("setLocale: the locale not kept", R`    this.mCurrentLocale = locale;
`, ""),
  lm("setLocale: the bundle map not looked up", R`    this.mCurrentBundleMap = deref(this.mLocales).get(locale); // (HashMap): site C23`, R`    void deref(this.mLocales).get(locale);`),
  lm("setLocale: the bundle map always reloaded", R`    this.mCurrentBundleMap = deref(this.mLocales).get(locale); // (HashMap): site C23`, R`    this.mCurrentBundleMap = null;`),
  // getString(String, String)
  lm("getString: no load", R`    if (this.mCurrentBundleMap === null) {
      this.populatePropFiles();
    }
    return this.getFromResourceFile(string, string2);`, R`    return this.getFromResourceFile(string, string2);`),
  lm("getString: category and key swapped", R`    return this.getFromResourceFile(string, string2);`, R`    return this.getFromResourceFile(string2, string);`),
  // the forms
  lm("form 1: the value not passed", R`    const stringArray: (string | null)[] = [string3];`, R`    const stringArray: (string | null)[] = [];`),
  lm("form 1: values as they are", R`    const stringArray: (string | null)[] = [string3];
    return this.getString$SSASZ(string, string2, stringArray, false);`, R`    const stringArray: (string | null)[] = [string3];
    return this.getString$SSASZ(string, string2, stringArray, true);`),
  lm("form 2: values swapped", R`    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, false);`, R`    const stringArray: (string | null)[] = [string4, string3];
    return this.getString$SSASZ(string, string2, stringArray, false);`),
  lm("form 2: values as they are", R`    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, false);`, R`    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, true);`),
  lm("form 2 with a boolean: the boolean ignored", R`    return this.getString$SSASZ(string, string2, stringArray, bl);`, R`    return this.getString$SSASZ(string, string2, stringArray, false);`),
  lm("form 2 with a boolean: the second value dropped", R`    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, bl);`, R`    const stringArray: (string | null)[] = [string3];
    return this.getString$SSASZ(string, string2, stringArray, bl);`),
  lm("form 3: the third value dropped", R`    const stringArray: (string | null)[] = [string3, string4, string5];`, R`    const stringArray: (string | null)[] = [string3, string4];`),
  lm("form 3: values as they are", R`    const stringArray: (string | null)[] = [string3, string4, string5];
    return this.getString$SSASZ(string, string2, stringArray, false);`, R`    const stringArray: (string | null)[] = [string3, string4, string5];
    return this.getString$SSASZ(string, string2, stringArray, true);`),
  lm("form int: the int moved", R`[string3, "" + n]`, R`[string3, "" + (n + 1)]`),
  lm("form int: the string dropped", R`[string3, "" + n]`, R`["" + n]`),
  lm("form int: values as they are", R`    const stringArray: (string | null)[] = [string3, "" + n];
    return this.getString$SSASZ(string, string2, stringArray, false);`, R`    const stringArray: (string | null)[] = [string3, "" + n];
    return this.getString$SSASZ(string, string2, stringArray, true);`),
  // getString(String, String, String[], boolean)
  lm("array form: no load", R`    let string3: string | null;
    if (this.mCurrentBundleMap === null) {
      this.populatePropFiles();
    }`, R`    let string3: string | null;`),
  lm("array form: null not tested", R`(string3 = this.getFromResourceFile(string, string2)) !== null && `, R`(string3 = this.getFromResourceFile(string, string2)) !== undefined && `),
  lm("array form: the '!' test dropped", R` && !(string3 === "!" + string2 + "!")) {`, R`) {`),
  lm("array form: the '!' test inverted", R` && !(string3 === "!" + string2 + "!")) {`, R` && string3 === "!" + string2 + "!") {`),
  lm("array form: one value past the end", R`      for (let i = 0; i < deref(stringArray).length; ++i) {`, R`      for (let i = 0; i <= deref(stringArray).length; ++i) {`),
  lm("array form: the first value skipped", R`      for (let i = 0; i < deref(stringArray).length; ++i) {`, R`      for (let i = 1; i < deref(stringArray).length; ++i) {`),
  lm("array form: the boolean inverted", R`        string4 = !bl ? LMSMessages.mkRegxReady(`, R`        string4 = bl ? LMSMessages.mkRegxReady(`),
  lm("array form: a null value skipped", R`        if (string4 === null) {
          return "";
        }`, R`        if (string4 === null) {
          continue;
        }`),
  lm("array form: a null value gives null", R`        if (string4 === null) {
          return "";
        }`, R`        if (string4 === null) {
          return null;
        }`),
  lm("array form: 1000 chars kept", R`        if (string4.length >= 1000) {`, R`        if (string4.length > 1000) {`),
  lm("array form: 999 chars removed", R`        if (string4.length >= 1000) {`, R`        if (string4.length >= 999) {`),
  lm("array form: the notice changed", R`          string4 = "[ Original value removed due to size ]";`, R`          string4 = "Original value removed due to size";`),
  lm("array form: pN off by one", R`        string3 = javaReplaceAll(string3, "p" + (i + 1), string4);`, R`        string3 = javaReplaceAll(string3, "p" + i, string4);`),
  lm("array form: the first match only", R`        string3 = javaReplaceAll(string3, "p" + (i + 1), string4);`, R`        string3 = string3.replace("p" + (i + 1), () => string4);`),
  lm("array form: nothing put in", R`        string3 = javaReplaceAll(string3, "p" + (i + 1), string4);`, R`        void string4;`),
  // getFromResourceFile
  lm("lookup: a null category not tested", R`      if (string !== null && !(string === "") && string2`, R`      if (!(string === "") && string2`),
  lm("lookup: an empty category not tested", R`      if (string !== null && !(string === "") && string2`, R`      if (string !== null && string2`),
  lm("lookup: a null key not tested", R` && string2 !== null && !(string2 === "") && (resourceBundle`, R` && !(string2 === "") && (resourceBundle`),
  lm("lookup: an empty key not tested", R` && string2 !== null && !(string2 === "") && (resourceBundle`, R` && string2 !== null && (resourceBundle`),
  lm("lookup: an unknown category not tested", R`(resourceBundle = deref(this.mCurrentBundleMap).get(string)) !== null) {`, R`(resourceBundle = deref(this.mCurrentBundleMap).get(string)) !== undefined) {`),
  lm("lookup: a missing key gives \"\"", R`      caught($e, "MissingResourceException");
      return string2;`, R`      caught($e, "MissingResourceException");
      return "";`),
  lm("lookup: a missing key gives null", R`      caught($e, "MissingResourceException");
      return string2;`, R`      caught($e, "MissingResourceException");
      return null;`),
  lm("lookup: nothing found gives null", R`    let string3: string | null = "";
    try {`, R`    let string3: string | null = null;
    try {`),
  // populatePropFiles
  lm("load: no new bundle map", R`    this.mCurrentBundleMap = JavaHashMap.new$() as JavaHashMap<string | null, PropertyResourceBundle>;
    for`, R`    for`),
  lm("load: the map set after the bundles load", R`    this.mCurrentBundleMap = JavaHashMap.new$() as JavaHashMap<string | null, PropertyResourceBundle>;
    for (let i = 0; i < LMSMessages.BUNDLES.length; ++i) {
      const string = deref(at(LMSMessages.BUNDLES, i));
      const string2 = javaSubstring(string, string.lastIndexOf(".") + 1, string.length);
      const resourceBundle = getBundleForLocale(string, this.mCurrentLocale);
      this.mCurrentBundleMap.put(string2, resourceBundle);
    }`, R`    const map = JavaHashMap.new$() as JavaHashMap<string | null, PropertyResourceBundle>;
    for (let i = 0; i < LMSMessages.BUNDLES.length; ++i) {
      const string = deref(at(LMSMessages.BUNDLES, i));
      const string2 = javaSubstring(string, string.lastIndexOf(".") + 1, string.length);
      const resourceBundle = getBundleForLocale(string, this.mCurrentLocale);
      map.put(string2, resourceBundle);
    }
    this.mCurrentBundleMap = map;`),
  lm("load: the last bundle not loaded", R`    for (let i = 0; i < LMSMessages.BUNDLES.length; ++i) {`, R`    for (let i = 0; i < LMSMessages.BUNDLES.length - 1; ++i) {`),
  lm("load: the '.' kept in the name", R`string.lastIndexOf(".") + 1, string.length)`, R`string.lastIndexOf("."), string.length)`),
  lm("load: the default locale's bundles", R`getBundleForLocale(string, this.mCurrentLocale)`, R`getBundleForLocale(string, JavaLocale.getDefault())`),
  lm("load: not kept for the locale", R`    deref(this.mLocales).put(this.mCurrentLocale, this.mCurrentBundleMap);
`, ""),
  // mkRegxReady, replace
  lm("regx: '\\' not doubled", R`        string = LMSMessages.replace(string, "\\", "\\\\");`, R`        void string;`),
  lm("regx: '$' not escaped", R`        string = LMSMessages.replace(string, "$", "\\$");`, R`        void string;`),
  lm("regx: '$' escaped first", R`      if (string.indexOf("\\") !== -1) {
        string = LMSMessages.replace(string, "\\", "\\\\");
      }
      if (string.indexOf("$") !== -1) {
        string = LMSMessages.replace(string, "$", "\\$");
      }`, R`      if (string.indexOf("$") !== -1) {
        string = LMSMessages.replace(string, "$", "\\$");
      }
      if (string.indexOf("\\") !== -1) {
        string = LMSMessages.replace(string, "\\", "\\\\");
      }`),
  lm("regx: null dereferenced", R`    if (string !== null) {
      if (string.indexOf("\\")`, R`    if (deref(string) !== null) {
      if (string.indexOf("\\")`),
  lm("regx: the '\\' test dropped", R`      if (string.indexOf("\\") !== -1) {`, R`      if (true) {`),
  lm("regx: the '$' test dropped", R`      if (string.indexOf("$") !== -1) {`, R`      if (true) {`),
  lm("replace: the next search one char late", R`      n = n2 + string3.length;`, R`      n = n2 + string3.length + 1;`),
  lm("replace: a char after the match dropped", R`javaSubstring(string, n2 + string2.length, string.length)`, R`javaSubstring(string, n2 + string2.length + 1, string.length)`),
  // properties.ts getBundleForLocale
  pr("getBundle(Locale): a null locale let through", R`  if (locale === null) throwJava("NullPointerException");
  return baseBundle(baseName, locale.toString());`, R`  return baseBundle(baseName, String(locale));`),
  pr("getBundle(Locale): the null test dropped", R`  if (locale === null) throwJava("NullPointerException");
  return baseBundle(baseName, locale.toString());`, R`  return baseBundle(baseName, locale!.toString());`),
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
  "getInstance: another default locale": "ADL ships only the three base bundles (the ledger's resource units), so getBundle(name, locale) gives the same base bundle for every non-null locale; which non-null locale getInstance() sets cannot change a string. Planted and run against test/lms-messages.test.ts: missed, while en_US, fr_FR and de_DE in the golden give the same strings.",
  "setLocale: the bundle map always reloaded": "mLocales is only a cache: a locale whose map is not found gets a new map on the next getString, filled with the same three bundle objects (properties.ts loads each base bundle once). Every string is the same; only the reload is extra. Planted and run: missed.",
  "load: not kept for the locale": "As for the cache above: without the put, every setLocale finds no map and the next getString loads the same three bundles again. Planted and run: missed.",
  "array form: null not tested": "getFromResourceFile never returns null: it starts from \"\", takes a bundle's value (Properties values are never null) or, on MissingResourceException, string2, which is not null there because the lookup is only made for a non-null key. Planted and run: missed.",
  "array form: the '!' test dropped": "The test is true only when the lookup returns \"!\" + key + \"!\". A missing key gives the key itself, which is two chars shorter, an unknown category or empty key gives \"\", and no value of the three bundles starts with '!' (checked over all 189 entries). Planted and run: missed.",
  "lookup: a null category not tested": "With the test gone, a null category reaches the bundle map's get(null), which finds nothing (the map holds only the three names), so the lookup still gives \"\". Planted and run: missed (getString(null, \"tar\") in the golden is still \"\").",
  "lookup: an empty category not tested": "With the test gone, \"\" reaches the bundle map's get(\"\"), which finds nothing, so the lookup still gives \"\". Planted and run: missed.",
  "lookup: an empty key not tested": "With the test gone, \"\" reaches ResourceBundle.getString(\"\"); none of the three bundles has an empty key, so it throws MissingResourceException, and the catch returns the key, which is \"\" again. Planted and run: missed.",
  "regx: the '\\' test dropped": "replace(string, \"\\\\\", \"\\\\\\\\\") with no '\\' in the string finds nothing and returns it unchanged, so the indexOf test only skips a call that changes nothing. Planted and run: missed.",
  "regx: the '$' test dropped": "As for '\\': replace with no '$' in the string returns it unchanged. Planted and run: missed.",
  "getBundle(Locale): the null test dropped": "Without the test, locale!.toString() on null throws a JavaScript TypeError for reading a property of null, which runtime.ts (asJava) turns into the same NullPointerException with no message. Planted and run: missed (getInstance(null) then getString still throws NullPointerException).",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-messages.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/lms-messages.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
