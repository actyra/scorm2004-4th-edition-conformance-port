// Writes oracle/plants/uri-handler.json and ims-manifest-at-root-checker.json, each run against the test of the
// same name: hand plants for every statement of URIHandler and IMSManifestAtRootChecker (each test crossed or
// dropped, each call dropped, each constant and offset moved, each dereference whose loss shows). Adds to
// oracle/plants/jdk-shim.json, run against test/jdk-shim.test.ts, the plants of String.replace(char, char)
// (src/java/runtime.ts) and LinkedList.remove(int) (src/java/collections.ts) this PR adds. Checks that every
// "from" occurs exactly once in its file. Equivalents are planted, run and missed before their reasons are
// written.
// Run from port/: node scripts/plants-uri-handler.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const UH = "src/org/adl/validator/util/processor/URIHandler.ts";
const CK = "src/org/adl/validator/packagechecker/checks/IMSManifestAtRootChecker.ts";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const uh = p(UH);
const ck = p(CK);
const rt = p("src/java/runtime.ts");
const col = p("src/java/collections.ts");

const uhPlants = [
  // encode
  uh("encode: a null string read as \"\"", R`    const string3 = deref(string);`, R`    const string3 = string ?? "";`),
  uh("encode: a null encoding read as UTF-16", R`    const string4 = deref(string2);`, R`    const string4 = string2 ?? "UTF-16";`),
  uh("encode: char 127 escaped", R`      string5 = c > 127 ?`, R`      string5 = c >= 127 ?`),
  uh("encode: nothing escaped", R`      string5 = c > 127 ?`, R`      string5 = false ?`),
  uh("encode: hex padded to four digits", R`string5 + "%" + javaIntegerToString(c, 16)`, R`string5 + "%" + javaIntegerToString(c, 16).padStart(4, "0")`),
  uh("encode: hex in upper case", R`string5 + "%" + javaIntegerToString(c, 16)`, R`string5 + "%" + javaIntegerToString(c, 16).toUpperCase()`),
  uh("encode: no '%'", R`string5 + "%" + javaIntegerToString(c, 16)`, R`string5 + javaIntegerToString(c, 16)`),
  uh("encode: the char kept after its escape", R`string5 + "%" + javaIntegerToString(c, 16) : string5 + c2;`, R`string5 + "%" + javaIntegerToString(c, 16) + c2 : string5 + c2;`),
  uh("encode: no round trip", R`      const byArray = javaGetBytes(string5, string4);
      const string6 = javaNewString(byArray, string4);
      string5 = string6;`, R`      void string4;`),
  uh("encode: an unknown encoding gives the escaped string", R`      caught($e, "UnsupportedEncodingException");
      return string;`, R`      caught($e, "UnsupportedEncodingException");
      return string5;`),
  // decode
  uh("decode: a null string read as \"\"", R`    let string8 = deref(string);`, R`    let string8 = string ?? "";`),
  uh("decode: a null encoding read as UTF-16", R`    const string9 = deref(string2);`, R`    const string9 = string2 ?? "UTF-16";`),
  uh("decode: a leading '%' not looked for", R`    if (n > -1) {`, R`    if (n > 0) {`),
  uh("decode: nothing decoded", R`    if (n > -1) {`, R`    if (false) {`),
  uh("decode: the text after the escape from its second digit", R`string5 = javaSubstring(string8, i + 3, string8.length);`, R`string5 = javaSubstring(string8, i + 2, string8.length);`),
  uh("decode: one hex digit read", R`string3 = javaSubstring(string8, i + 1, i + 3);`, R`string3 = javaSubstring(string8, i + 1, i + 2);`),
  uh("decode: the text before the escape kept with its '%'", R`string4 = javaSubstring(string8, 0, i);`, R`string4 = javaSubstring(string8, 0, i + 1);`),
  uh("decode: hex not lower-cased", R`        string3 = javaToLowerCase(string3);
`, ""),
  uh("decode: decimal, not hex", R`const n3 = parseJavaIntRadix(string3, 16);`, R`const n3 = parseJavaIntRadix(string3, 10);`),
  uh("decode: the char not masked", R`const c = n3 & 0xffff;`, R`const c = n3;`),
  uh("decode: a bad escape thrown, not null", R`          caught($e, "NumberFormatException");
          return null;`, R`          throw $e;`),
  uh("decode: a bad escape kept as it is", R`          caught($e, "NumberFormatException");
          return null;`, R`          caught($e, "NumberFormatException");
          string6 = "%" + string3;`),
  uh("decode: a decoded '%' decoded again", R`        n2 -= 2;
      }`, R`        n2 -= 2;
        i--;
      }`),
  uh("decode: the length not shortened", R`        n2 -= 2;
      }`, R`      }`),
  uh("decode: no round trip", R`      const byArray = javaGetBytes(string8, string9);
      string8 = javaNewString(byArray, string9);`, R`      void string9;`),
  uh("decode: an unknown encoding gives the decoded string", R`      caught($e, "UnsupportedEncodingException");
      return null;`, R`      caught($e, "UnsupportedEncodingException");
      return string8;`),
  // escapeDirectories
  uh("escape: the count not reset", R`    this.mBeyondRoot = 0;
    const linkedList`, R`    const linkedList`),
  uh("escape: the count reset after the path is read", R`    this.mBeyondRoot = 0;
    const linkedList = JavaLinkedList.new$() as JavaLinkedList<string>;
    string = javaReplaceChar(deref(string), JavaFile.separatorChar, "/");`, R`    const linkedList = JavaLinkedList.new$() as JavaLinkedList<string>;
    string = javaReplaceChar(deref(string), JavaFile.separatorChar, "/");
    this.mBeyondRoot = 0;`),
  uh("escape: backslashes kept", R`    string = javaReplaceChar(deref(string), JavaFile.separatorChar, "/");`, R`    string = deref(string);`),
  uh("escape: no names", R`      linkedList.add(at(stringArray, n));`, R`      void at(stringArray, n);`),
  uh("escape: '..' never seen", R`      if (!(deref(linkedList.get(n)) === "..")) continue;`, R`      if (true) continue;`),
  uh("escape: '.' taken for '..'", R`      if (!(deref(linkedList.get(n)) === "..")) continue;`, R`      if (!(deref(linkedList.get(n)) === ".." || deref(linkedList.get(n)) === ".")) continue;`),
  uh("escape: '..' itself kept", R`      if (!(deref(linkedList.get(n)) === "..")) continue;
      linkedList.remove(n);`, R`      if (!(deref(linkedList.get(n)) === "..")) continue;`),
  uh("escape: the name before '..' kept", R`        linkedList.remove(n - 1);
`, ""),
  uh("escape: one step back, not two", R`        n -= 2;`, R`        n -= 1;`),
  uh("escape: '..' at the start not counted", R`      ++this.mBeyondRoot;
`, ""),
  uh("escape: no step back at the start", R`      ++this.mBeyondRoot;
      --n;`, R`      ++this.mBeyondRoot;`),
  uh("escape: past the root folded anyway", R`    if (this.mBeyondRoot > 0) {`, R`    if (false) {`),
  uh("escape: past the root gives \"\"", R`    if (this.mBeyondRoot > 0) {
      return string;`, R`    if (this.mBeyondRoot > 0) {
      return "";`),
  uh("escape: no '/' between names", R`        string2 = string2 + "/";`, R`        string2 = string2 + "";`),
  uh("escape: a '/' before the first name", R`      if (n2 > 0) {`, R`      if (n2 >= 0) {`),
  uh("escape: the names in reverse", R`      string2 = string2 + string3;`, R`      string2 = n2 > 0 ? string3 + "/" + string2.slice(0, -1) : string3;`),
  uh("wasRootExceeded: always 0", R`    return this.mBeyondRoot;`, R`    return 0;`),
  // isURL
  uh("isURL: null not let through", R`    if (string !== null) {`, R`    if (string !== undefined) {`),
  uh("isURL: \"http:\" needs a sixth char", R`(string.length > 4 && javaSubstring(string, 0, 5) === "http:")`, R`(string.length > 5 && javaSubstring(string, 0, 5) === "http:")`),
  uh("isURL: http not accepted", R`javaSubstring(string, 0, 5) === "http:")`, R`javaSubstring(string, 0, 5) === "http;")`),
  uh("isURL: \"https:\" needs a seventh char", R`(string.length > 5 && javaSubstring(string, 0, 6) === "https:")`, R`(string.length > 6 && javaSubstring(string, 0, 6) === "https:")`),
  uh("isURL: https not accepted", R`javaSubstring(string, 0, 6) === "https:")`, R`javaSubstring(string, 0, 6) === "https;")`),
  uh("isURL: \"ftp:\" needs a fifth char", R`(string.length > 3 && javaSubstring(string, 0, 4) === "ftp:")`, R`(string.length > 4 && javaSubstring(string, 0, 4) === "ftp:")`),
  uh("isURL: ftp not accepted", R`javaSubstring(string, 0, 4) === "ftp:")`, R`javaSubstring(string, 0, 4) === "ftp;")`),
  uh("isURL: \"ftps:\" needs a sixth char", R`(string.length > 4 && javaSubstring(string, 0, 5) === "ftps:")`, R`(string.length > 5 && javaSubstring(string, 0, 5) === "ftps:")`),
  uh("isURL: ftps not accepted", R`javaSubstring(string, 0, 5) === "ftps:")`, R`javaSubstring(string, 0, 5) === "ftps;")`),
  uh("isURL: null is a URL", R`    }
    return false;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#containsSpecialCharacters`, R`    }
    return true;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#containsSpecialCharacters`),
  // containsSpecialCharacters
  ...["{", "}", "^", "%", "&", "`", "#"].map((ch) => uh(`special: '${ch}' not special`, `deref(string).indexOf("${ch}") !== -1`, `deref(string).indexOf("~") !== -1`)),
  uh("special: a null string not dereferenced", R`    return deref(string).indexOf("{") !== -1 ||`, R`    return (string ?? "").indexOf("{") !== -1 ||`),
  // escapeSpecialCharacters
  ...[["%", "%25"], ["[{]", "%7B"], ["[}]", "%7D"], ["\\^", "%5E"], ["&", "%26"], ["`", "%60"], ["#", "%23"]].map(([re, rep]) =>
    uh(`escapeSpecial: '${rep}' not written`, `    string = javaReplaceAll(string, "${re.replace(/\\/g, "\\\\")}", "${rep}");\n`, "")),
  uh("escapeSpecial: '%' escaped last", R`    string = javaReplaceAll(string, "%", "%25");
    string = javaReplaceAll(string, "[{]", "%7B");`, R`    string = javaReplaceAll(string, "[{]", "%7B");
    string = javaReplaceAll(string, "%", "%25");`),
  // processWhitespace
  uh("whitespace: null not let through", R`    if (string === null) {
      return string;
    }
    let string2`, R`    let string2`),
  uh("whitespace: \"%20\" kept", R`    let string2 = javaReplaceAll(string, "%20", " ");`, R`    let string2 = deref(string);`),
  uh("whitespace: not trimmed", R`    string2 = javaTrim(string2);
`, ""),
  uh("whitespace: JavaScript's trim", R`    string2 = javaTrim(string2);`, R`    string2 = string2.trim();`),
  uh("whitespace: one pass of double spaces", R`    while (string2.indexOf("  ") !== -1) {`, R`    if (string2.indexOf("  ") !== -1) {`),
  // isValidExtension
  uh("extension: backslashes kept", R`    string = javaReplaceAll(string, "\\\\", "/");`, R`    string = deref(string);`),
  uh("extension: the first name, not the last", R`at(javaSplit(string, "/"), javaSplit(string, "/").length - 1)`, R`at(javaSplit(string, "/"), 0)`),
  uh("extension: the whole path when it has a '/'", R`    const string2 = string.indexOf("/") !== -1 ?`, R`    const string2 = false ?`),
  uh("extension: from the first '.'", R`javaSubstring(string2, string2.lastIndexOf(".") + 1, string2.length)`, R`javaSubstring(string2, string2.indexOf(".") + 1, string2.length)`),
  uh("extension: the '.' kept in it", R`javaSubstring(string2, string2.lastIndexOf(".") + 1, string2.length)`, R`javaSubstring(string2, string2.lastIndexOf("."), string2.length)`),
  uh("extension: no '.' gives the name", R`    const string3 = string2.indexOf(".") === -1 ? "" :`, R`    const string3 = string2.indexOf(".") === -1 ? string2 :`),
  uh("extension: the answer inverted", R`    return !(string3 === "");`, R`    return string3 === "";`),
];

const ckPlants = [
  ck("new: no name", R`setPackageCheckerName("MANIFEST_AT_ROOT");`, R`setPackageCheckerName("MANIFEST");`),
  ck("new: the root not dereferenced", R`javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory")))`, R`javaStringValueOf(CheckerStateData.getInstance().getObjectValue("rootDirectory"))`),
  ck("new: the file name not dereferenced", R`javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("xmlFileName")))`, R`javaStringValueOf(CheckerStateData.getInstance().getObjectValue("xmlFileName"))`),
  ck("new: a separator before the manifest's name", R`getObjectValue("rootDirectory"))) + "imsmanifest.xml";`, R`getObjectValue("rootDirectory"))) + "\\imsmanifest.xml";`),
  ck("new: not decoded", R`    this.mIMSManifestFile$$IMSManifestAtRootChecker = URIHandler.decode(this.mIMSManifestFile$$IMSManifestAtRootChecker, "UTF-16");
`, ""),
  ck("new: the file name read from the root", R`getObjectValue("xmlFileName")`, R`getObjectValue("rootDirectory")`),
  ck("check: a null path not caught", R`    if (this.mIMSManifestFile$$IMSManifestAtRootChecker === null || this.mFileName === null) {`, R`    if (this.mFileName === null) {`),
  ck("check: a null file name not caught", R`    if (this.mIMSManifestFile$$IMSManifestAtRootChecker === null || this.mFileName === null) {`, R`    if (this.mIMSManifestFile$$IMSManifestAtRootChecker === null) {`),
  ck("check: the XML error not reported", R`      deref(this.mResult).addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML"));
`, ""),
  ck("check: the XML error a warning", R`ValidatorMessage.new$IS(3, "The error ocurred`, R`ValidatorMessage.new$IS(1, "The error ocurred`),
  ck("check: the XML error passes", R`      deref(this.mResult).setPackageCheckerPassed(false);
      deref(this.mResult).setTestStopped(true);
      return this.mResult;`, R`      deref(this.mResult).setTestStopped(true);
      return this.mResult;`),
  ck("check: the XML error does not stop", R`      deref(this.mResult).setTestStopped(true);
      return this.mResult;`, R`      return this.mResult;`),
  ck("check: skipped not cleared", R`    deref(this.mResult).setCheckerSkipped(false);
`, ""),
  ck("check: imsmanifest.xml in any case", R`!(this.mFileName === "imsmanifest.xml")`, R`!(javaToLowerCase(this.mFileName) === "imsmanifest.xml")`),
  ck("check: a .zip in upper case not seen", R`javaToLowerCase(this.mFileName).indexOf(".zip") === -1`, R`this.mFileName.indexOf(".zip") === -1`),
  ck("check: every other name passes", R`!(this.mFileName === "imsmanifest.xml") && javaToLowerCase`, R`false && javaToLowerCase`),
  ck("check: a .zip anywhere is no zip", R`javaToLowerCase(this.mFileName).indexOf(".zip") === -1`, R`!javaToLowerCase(this.mFileName).endsWith(".zip")`),
  ck("check: the name warning not reported", R`      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(1, string));
`, ""),
  ck("check: the name warning a failure", R`ValidatorMessage.new$IS(1, string)`, R`ValidatorMessage.new$IS(3, string)`),
  ck("check: existence inverted", R`    if (file.exists()) {`, R`    if (!file.exists()) {`),
  ck("check: found does not set passed", R`      deref(this.mResult).setPackageCheckerPassed(true);
`, ""),
  ck("check: found does not clear stopped", R`      deref(this.mResult).setTestStopped(false);
    } else {`, R`    } else {`),
  ck("check: missing passes", R`    } else {
      deref(this.mResult).setPackageCheckerPassed(false);`, R`    } else {`),
  ck("check: missing does not stop", R`      deref(this.mResult).setTestStopped(true);
      string = "The imsmanifest.xml`, R`      string = "The imsmanifest.xml`),
  ck("check: missing not in the overall status", R`      deref(this.mResult).addOverallStatusMessage(ValidatorMessage.new$IS(3, string));
`, ""),
  ck("check: missing not in the checker's messages", R`      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, string));
`, ""),
  ck("check: missing a warning", R`      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, string));`, R`      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(1, string));`),
];

const shimPlants = [
  rt("replace(char, char): the first only", R`  return s.split(oldChar).join(newChar);`, R`  return s.replace(oldChar, newChar);`),
  rt("replace(char, char): a regex", R`  return s.split(oldChar).join(newChar);`, R`  return s.replace(new RegExp(oldChar.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"), "gu"), newChar);`),
  col("LinkedList.remove: size accepted", R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`);\n    this.modCount++;", R`    if (index < 0 || index > size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`);\n    this.modCount++;"),
  col("LinkedList.remove: a negative index accepted", R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`);\n    this.modCount++;", R`    if (index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`);\n    this.modCount++;"),
  col("LinkedList.remove: ArrayList's message", R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`);\n    this.modCount++;", R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index ${index} out of bounds for length ${size}`);\n    this.modCount++;"),
  col("LinkedList.remove: not a change", R`    this.modCount++;
    return this.items.splice(index, 1)[0];`, R`    return this.items.splice(index, 1)[0];`),
  col("LinkedList.remove: a failed remove is a change", R`  remove(index: number): T {
    const size = this.items.length;`, R`  remove(index: number): T {
    this.modCount++;
    const size = this.items.length;`),
  col("LinkedList.remove: returns the next element", R`    return this.items.splice(index, 1)[0];`, R`    this.items.splice(index, 1);
    return this.items[index];`),
];

let bad = 0;
const all = [...uhPlants, ...ckPlants, ...shimPlants];
for (const pl of all) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of all) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);

const EQUIV = {
  "decode: a null string read as \"\"": "The Java's own first read of the string is new String(string), which throws NullPointerException on null; the next statement, deref(string).indexOf(\"%\") (string.indexOf in the Java), throws the same exception before string8 is read, so a null string fails with NullPointerException either way. Planted and run against test/uri-handler.test.ts: missed (decode(null, \"UTF-16\") still throws).",
  "decode: hex not lower-cased": "The two chars go only to parseJavaIntRadix(string3, 16), which takes upper- and lower-case hex digits alike (Character.digit), and string3 is not read again. Planted and run: missed, while \"%E9\" and \"%7e%7E\" in the golden give the same chars as their lower-case forms.",
  "decode: the char not masked": "n3 comes from two chars parsed as hex, so it lies between -15 (\"-f\") and 255, and String.fromCharCode already takes its argument modulo 2^16 (ToUint16), as the Java's (char) cast does: fromCharCode(-1) is U+FFFF, as \"%-1\" records. Planted and run: missed.",
  "special: a null string not dereferenced": "With (string ?? \"\"), a null gives -1 for \"{\" and the || goes on to deref(string).indexOf(\"}\"), which throws the same NullPointerException the Java's string.indexOf(\"{\") does. Planted and run: missed (containsSpecialCharacters(null) still throws).",
  "check: a null file name not caught": "mFileName is set only in the constructor, to the toString() of the stored value, which is never null (an unset value fails the constructor with NullPointerException first), and the field is private. Planted and run against test/ims-manifest-at-root-checker.test.ts: missed.",
};
// Mutants that make the replay loop for ever: scripts/plant-defects.ts has no timeout, so they are kept apart
// with what was seen when they ran.
const HANGS = {
  "escape: '..' itself kept": "Caught by never finishing: with the '..' left in the list, escapeDirectories(\"a/..\") removes \"a\", steps back onto the '..' at index 0 and counts it past the root again and again; the replay of uri-handler ran for three hours until its test process was killed (phase1/uri-applet).",
};
const write = (file, list) => {
  const out = { plants: list.filter((pl) => !(pl.name in EQUIV) && !(pl.name in HANGS)), equivalent: list.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
  const hangs = list.filter((pl) => pl.name in HANGS).map((pl) => ({ ...pl, observed: HANGS[pl.name] }));
  if (hangs.length > 0) out.hangs = hangs;
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
};
write("oracle/plants/uri-handler.json", uhPlants);
write("oracle/plants/ims-manifest-at-root-checker.json", ckPlants);
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(shimPlants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => !(x.name in EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
writeFileSync(".tools/shim43.json", JSON.stringify({ plants: shimPlants.filter((x) => !(x.name in EQUIV)), equivalent: [] }, null, 2));
console.log("jdk-shim plants", j.plants.length, "of which this script's", shimPlants.filter((x) => !(x.name in EQUIV)).length);
