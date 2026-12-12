/**
 * Call scenarios for the Object methods the JDK calls back on translated Xerces classes (#119,
 * scripts/sax-frontier.ts JDK_CALLBACKS): QName's hashCode, equals and toString, which a Hashtable keyed by a
 * QName and a StringBuffer appending one run, and the toString of AugmentationsImpl and its SmallContainer.
 * For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-object-methods.ts > oracle/scenarios/xerces-object-methods.json
 *   npm run oracle -- call oracle/scenarios/xerces-object-methods.json oracle/golden/xerces-object-methods.json
 *
 * Reference identity: QName.equals compares uri, localpart and rawname with == (ledger/xerces-identity.json,
 * kind interned). The parser fills a QName with symbols, so every part a scenario compares is passed as
 * {"intern": ...}: two equal texts are then one String on the JVM, as two symbols are. The false arms come from
 * distinct texts, never from equal texts that are not interned, whose identity is the harness's.
 *
 * Where the branches part:
 * - hashCode: uri null (rawname's hash); uri set (uri's hash plus localpart's, in 32-bit arithmetic: the
 *   XHTML namespace and "resource" overflow, the ADL namespace and "organization" too, the other way); a null
 *   localpart with a uri, a null rawname with none (NullPointerException).
 * - equals: an argument that is not a QName (a String, null); the other's uri set: equal, another localpart,
 *   another uri, this uri null; the other's uri null: this uri null and rawname equal or not, this uri set.
 * - toString: no part set (the empty string), each part alone (no leading comma), prefix with rawname,
 *   localpart with uri, all four; a part that is the empty string still counts as set.
 * - SmallContainer.toString: all twenty slots whatever fNumEntries says: nulls; a String, a QName (its own
 *   toString) and an object of a class that does not override toString (SymbolTable: its class name, "@" and
 *   the identity hash, 1 under the oracle's -XX:hashCode=2); a shorter array (ArrayIndexOutOfBoundsException at
 *   its length); no array (NullPointerException). AugmentationsImpl.toString gives the container's, and with
 *   no container throws NullPointerException.
 */
import type { Scenario, Step } from "./messages.ts";

const QN = "org.apache.xerces.xni.QName";
const AI = "org.apache.xerces.util.AugmentationsImpl";
const ST = "org.apache.xerces.util.SymbolTable";
const S = "Ljava/lang/String;";
const r = (ref: string): { ref: string } => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
type Part = string | null;
const part = (p: Part): { intern: string } | null => (p === null ? null : i(p));
const qn = (as: string, prefix: Part, local: Part, raw: Part, uri: Part): Step => ({
  new: QN,
  desc: `(${S}${S}${S}${S})V`,
  args: [part(prefix), part(local), part(raw), part(uri)],
  as,
});
const hash = (q: string): Step => ({ call: q, method: "hashCode", desc: "()I", args: [] });
const eq = (q: string, other: unknown): Step => ({ call: q, method: "equals", desc: "(Ljava/lang/Object;)Z", args: [other] });
const str = (q: string): Step => ({ call: q, method: "toString", desc: "()Ljava/lang/String;", args: [] });

const XHTML = "http://www.w3.org/1999/xhtml";
const ADLCP = "http://www.adlnet.org/xsd/adlcp_v1p3";
const scenarios: Scenario[] = [];

scenarios.push({
  name: "QName.hashCode: rawname's with no uri, uri's and localpart's summed in 32 bits",
  err: true,
  steps: [
    qn("raw", "p", "manifest", "p:manifest", null), hash("raw"),
    qn("ns", null, "manifest", "manifest", "urn:example:ns"), hash("ns"),
    qn("over", null, "resource", "resource", XHTML), hash("over"),
    qn("under", "adlcp", "organization", "adlcp:organization", ADLCP), hash("under"),
    qn("empty", "", "", "", ""), hash("empty"),
    qn("nolocal", "p", null, "p:x", "urn:example:ns"), hash("nolocal"),
    qn("noraw", "p", "x", null, null), hash("noraw"),
    { new: QN, desc: "()V", as: "blank" }, hash("blank"),
  ],
});

scenarios.push({
  name: "QName.equals: not a QName, the other's uri set, the other's uri null",
  steps: [
    qn("a", "p", "item", "p:item", "urn:example:ns"),
    eq("a", "p:item"), eq("a", null),
    eq("a", r("a")),
    qn("same", "q", "item", "q:item", "urn:example:ns"), eq("a", r("same")),
    qn("otherlocal", "p", "title", "p:item", "urn:example:ns"), eq("a", r("otherlocal")),
    qn("otheruri", "p", "item", "p:item", XHTML), eq("a", r("otheruri")),
    qn("raw", "p", "item", "p:item", null),
    // The other's uri set, this one's null: null == "urn:example:ns" is false.
    eq("raw", r("a")),
    // The other's uri null: this one's uri null, rawname compared alone.
    qn("raw2", "x", "y", "p:item", null), eq("raw", r("raw2")),
    qn("raw3", "p", "item", "p:title", null), eq("raw", r("raw3")),
    // The other's uri null, this one's set: false whatever the rawnames.
    eq("a", r("raw")),
    { new: QN, desc: "()V", as: "b1" }, { new: QN, desc: "()V", as: "b2" }, eq("b1", r("b2")),
    eq("b1", r("a")),
  ],
});

scenarios.push({
  name: "QName.toString: the parts that are set, in order, comma-separated",
  steps: [
    { new: QN, desc: "()V", as: "none" }, str("none"),
    qn("p", "p", null, null, null), str("p"),
    qn("l", null, "local", null, null), str("l"),
    qn("raw", null, null, "raw", null), str("raw"),
    qn("u", null, null, null, "urn:u"), str("u"),
    qn("pr", "p", null, "p:raw", null), str("pr"),
    qn("lu", null, "local", null, "urn:u"), str("lu"),
    qn("all", "p", "local", "p:local", "urn:u"), str("all"),
    qn("emptyparts", "", "", null, ""), str("emptyparts"),
  ],
});

const fill = (values: unknown[]): unknown[] => [...values, ...new Array<null>(20 - values.length).fill(null)];
scenarios.push({
  name: "AugmentationsImpl.toString: the SmallContainer's twenty slots, whatever fNumEntries says",
  err: true,
  steps: [
    { new: AI, desc: "()V", as: "aug" },
    str("aug"),
    { get: "aug", field: "fAugmentationsContainer", as: "sc" },
    str("sc"),
    qn("item", "p", "local", "p:local", "urn:u"),
    { new: ST, desc: "()V", as: "table" },
    { set: "sc", field: "fAugmentations", value: fill(["k1", "v1", "k2", r("item"), r("table"), null, null, "v4"]) },
    { set: "sc", field: "fNumEntries", value: 2 },
    str("aug"),
    { set: "sc", field: "fNumEntries", value: -3 },
    str("sc"),
    { set: "sc", field: "fAugmentations", value: ["k1", "v1", "k2", "v2"] },
    str("sc"),
    { set: "sc", field: "fAugmentations", value: null },
    str("sc"),
    { set: "aug", field: "fAugmentationsContainer", value: null },
    str("aug"),
  ],
});

// A new or call step with no arguments says so.
for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
