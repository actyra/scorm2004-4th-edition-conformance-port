// Writes oracle/plants/schematron-handler.json, run against test/schematron-handler.test.ts: plants for the
// statements of SchematronResultContentHandler and for the SAX shims this replay drives (src/java/sax.ts).
// Checks that every "from" occurs exactly once in its file. Equivalents are planted, run and missed before
// their reasons are written.
// Run from port/: node scripts/plants-schematron-handler.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const h = p("src/org/adl/validator/packagechecker/parsers/SchematronResultContentHandler.ts");
const sax = p("src/java/sax.ts");

const plants = [
  h("init: no list", R`    this.mMessageList = JavaArrayList.new$<ValidatorMessage>();`, ""),
  h("start: another element", R`deref(string3) === "svrl:successful-assert"`, R`deref(string3) === "svrl:failed-assert"`),
  h("start: case ignored", R`deref(string3) === "svrl:successful-assert"`, R`deref(string3).toLowerCase() === "svrl:successful-assert"`),
  h("start: local name", R`deref(string3) === "svrl:successful-assert"`, R`deref(_string2) === "successful-assert"`),
  h("start: null qName tolerated", R`deref(string3) === "svrl:successful-assert"`, R`string3 === "svrl:successful-assert"`),
  h("start: null attributes read", R` && attributes !== null) {`, R`) {`),
  h("start: one attribute fewer", R`for (let i = 0; i < n; i++) {`, R`for (let i = 0; i < n - 1; i++) {`),
  h("start: first attribute only", R`for (let i = 0; i < n; i++) {`, R`for (let i = 0; i < Math.min(n, 1); i++) {`),
  h("start: break, not continue", R`if (deref(attributes.getQName(i)) !== "result") continue;`, R`if (deref(attributes.getQName(i)) !== "result") break;`),
  h("start: any attribute", R`if (deref(attributes.getQName(i)) !== "result") continue;`, R`void deref(attributes.getQName(i));`),
  h("start: null attribute name tolerated", R`if (deref(attributes.getQName(i)) !== "result") continue;`, R`if (attributes.getQName(i) !== "result") continue;`),
  h("start: another separator", R`javaSplit(deref(attributes.getValue(i)), "~")`, R`javaSplit(deref(attributes.getValue(i)), "!")`),
  h("start: trailing empties kept", R`javaSplit(deref(attributes.getValue(i)), "~")`, R`javaSplit(deref(attributes.getValue(i)), "~", -1)`),
  h("start: at most two parts", R`javaSplit(deref(attributes.getValue(i)), "~")`, R`javaSplit(deref(attributes.getValue(i)), "~", 2)`),
  h("start: null value tolerated", R`javaSplit(deref(attributes.getValue(i)), "~")`, R`javaSplit(attributes.getValue(i) ?? "", "~")`),
  h("start: parts swapped", R`ValidatorMessage.findMessageType(at(stringArray, 0)), at(stringArray, 1)`, R`ValidatorMessage.findMessageType(at(stringArray, 1)), at(stringArray, 0)`),
  h("start: missing text tolerated", R`ValidatorMessage.findMessageType(at(stringArray, 0)), at(stringArray, 1)`, R`ValidatorMessage.findMessageType(at(stringArray, 0)), stringArray[1] ?? null`),
  h("start: type fixed", R`ValidatorMessage.findMessageType(at(stringArray, 0))`, R`ValidatorMessage.findMessageType("INFO")`),
  h("start: not added", R`    deref(this.mMessageList).add(ValidatorMessage`, R`    void (ValidatorMessage`),
  h("getResultMessages: a copy", R`    return this.mMessageList;`, R`    const c = JavaArrayList.new$<ValidatorMessage>(); const it = deref(this.mMessageList).iterator(); while (it.hasNext()) c.add(it.next()); return c;`),
  h("warning: null tolerated", R`  warning(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();`, R`  warning(sAXParseException: JavaSAXParseException | null): void {
    sAXParseException?.printStackTrace();`),
  h("error: null tolerated", R`  error(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();`, R`  error(sAXParseException: JavaSAXParseException | null): void {
    sAXParseException?.printStackTrace();`),
  h("fatalError: null tolerated", R`  fatalError(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();`, R`  fatalError(sAXParseException: JavaSAXParseException | null): void {
    sAXParseException?.printStackTrace();`),
  h("fatalError: rethrown", R`  fatalError(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();`, R`  fatalError(sAXParseException: JavaSAXParseException | null): void {
    throw deref(sAXParseException);`),
  h("warning: not printed", R`  warning(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();`, R`  warning(sAXParseException: JavaSAXParseException | null): void {
    void deref(sAXParseException);`),

  sax("Attributes: count one fewer", R`    return this.items.length;
  }
  getQName`, R`    return Math.max(0, this.items.length - 1);
  }
  getQName`),
  sax("Attributes: value of the next", R`this.items[index][1] : null;`, R`(this.items[index + 1] ?? this.items[index])[1] : null;`),
  sax("toString: separator before publicId", R`buf += "publicId: " + this.publicId;`, R`buf += "; publicId: " + this.publicId;`),
  sax("toString: no systemId", R`    if (this.systemId !== null) buf += "; systemId: " + this.systemId;
`, ""),
  sax("toString: lineNumber 0 hidden", R`if (this.lineNumber !== -1)`, R`if (this.lineNumber > 0)`),
  sax("toString: columnNumber 0 hidden", R`if (this.columnNumber !== -1)`, R`if (this.columnNumber > 0)`),
  sax("toString: message without separator", R`if (message !== null) buf += "; " + message;`, R`if (message !== null) buf += ": " + message;`),
  sax("Locator constructor: line 0", R`return new JavaSAXParseException(message, null, null, -1, -1);`, R`return new JavaSAXParseException(message, null, null, 0, -1);`),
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
  "warning: not printed": "printStackTrace writes only to System.err, which neither the oracle nor the replay records (translation-conventions.md section 4 \"printStackTrace\"); the call's other effects (none) and its NullPointerException on null are kept, and the same plant on error and fatalError would miss for the same reason.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/schematron-handler.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/schematron-handler.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
