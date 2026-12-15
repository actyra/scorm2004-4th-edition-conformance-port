/**
 * The split Xerces classes against what step 2 needs (translation-conventions.md section 2, #117). A Xerces
 * class is split when its file has member tags and no unit-level tag; it must then be tagged with exactly the
 * members scripts/sax-frontier.ts's saxRequired() gives for it: the methods the SAX parse runs
 * (oracle/sax-touched.json), every Xerces method their bytecode can call, to a fixpoint, so that each
 * translated method is whole, and the fields those methods use. A missing member is a call a translated method
 * makes into nothing (once a class has a member only step 3 needs, domRequired()'s members are added); an extra one is a line no recorded scenario of the parse's needs was written for. A whole
 * class (unit-level tag) is held to every member of the slice by the ledger (ledger/check.ts R4), not here.
 *
 * A class may be listed instead, with the reason and the pull request that lifts it; the test fails once a
 * listed class no longer differs, so the listing cannot outlive its reason. None is listed now: #117 listed
 * ValidationManager, translated by #113 but for the two members that take a ValidationState, and #118 made it
 * whole with them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLedger, measure, XERCES_LIBRARY } from "../ledger/check.ts";
import { domRequired, saxRequired } from "../scripts/sax-frontier.ts";

const LISTED: Readonly<Record<string, string>> = {};

const ledger = loadLedger();
const coverage = measure(ledger);
const { members: required } = saxRequired();
const { members: dom } = domRequired();
/** What step 3's layers translated so far add: a class with a member of step 3 alone tagged is held to both steps' members. */
const needed = (cls: string, tagged: readonly string[]): string[] => {
  const sax = required.get(cls) ?? [];
  const both = [...new Set([...sax, ...(dom.get(cls) ?? [])])].sort();
  return tagged.some((k) => !sax.includes(k) && both.includes(k)) ? both : sax;
};
const split = ledger.units
  .filter((u) => u.library === XERCES_LIBRARY && u.kind === "java-class" && !coverage.unitsStarted.has(u.id))
  .map((u) => ({ cls: u.id.slice("java:".length), tagged: u.members.map((m) => m.key).filter((k) => coverage.marks.has(`${u.id}#${k}`)).sort() }))
  .filter((c) => c.tagged.length > 0);

test("the ledger reads the Xerces tags without errors, and finds split classes", () => {
  assert.deepEqual(coverage.errors, []);
  assert.ok(split.length >= 6, `${split.length} split classes`);
});

for (const { cls, tagged } of split) {
  test(`${cls}: tagged with exactly the members steps 2 and 3 need of it`, () => {
    const need = needed(cls, tagged);
    if (LISTED[cls] !== undefined) {
      assert.notDeepEqual(tagged, need, `${cls} is listed (${LISTED[cls]}) but now matches: take it off the list`);
      return;
    }
    assert.deepEqual(
      { missing: need.filter((k) => !tagged.includes(k)), extra: tagged.filter((k) => !need.includes(k)) },
      { missing: [], extra: [] },
    );
  });
}

// #119: calls on JDK owners (scripts/sax-frontier.ts). The JDK calls back: a Hashtable keyed by CMStateSet
// (DFAContentModel.buildDFA) runs its hashCode and equals, and equals runs isSameSet; a StringBuffer appending
// an object runs its toString, resolved in every class the code creates, XMLParseException's too, whose
// superclasses end at RuntimeException within the slice. A Xerces call on a JDK owner dispatches like any
// virtual call: the scanner reads through java.io.Reader, so the UTF8Reader createReader makes runs its own
// read; and through the JDK's superclasses, so XNIException's constructor asking a Throwable for its message
// runs DatatypeException's getMessage. Object.clone on java.lang.Object is an array's, so QName's is not.
test("calls on JDK owners: overrides, the JDK's callbacks, and the JDK's superclasses", () => {
  const pick = (cls: string, ...want: string[]): string[] => want.filter((k) => (required.get(`org.apache.xerces.${cls}`) ?? []).includes(k));
  const cm = ["equals(Ljava/lang/Object;)Z", "hashCode()I", "isSameSet(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)Z"];
  assert.deepEqual(pick("impl.dtd.models.CMStateSet", ...cm), cm);
  assert.deepEqual(pick("xni.parser.XMLParseException", "toString()Ljava/lang/String;"), ["toString()Ljava/lang/String;"]);
  assert.deepEqual(pick("impl.io.UTF8Reader", "read([CII)I", "close()V"), ["read([CII)I", "close()V"]);
  assert.deepEqual(pick("impl.dv.DatatypeException", "getMessage()Ljava/lang/String;"), ["getMessage()Ljava/lang/String;"]);
  assert.deepEqual(pick("xni.QName", "clone()Ljava/lang/Object;"), []);
});

// A class whose method runs, whose static member is used, or that is created brings its static initializer
// (scripts/sax-frontier.ts). The split classes above have none that the rule decides, so the per-class tests
// cannot see it dropped: the four initializers it adds (measured at #119 by running saxRequired() with and
// without the rule) are named here. DFAContentModel's came whole in #120, and so did URI's and EncodingMap's
// before it; the ledger's R4, not this file, holds a whole class to its tags.
test("the fixpoint brings the static initializers of the classes it initializes", () => {
  const clinit = (cls: string): boolean => (required.get(`org.apache.xerces.${cls}`) ?? []).includes("<clinit>()V");
  assert.deepEqual(
    ["impl.dtd.models.DFAContentModel", "jaxp.DefaultValidationErrorHandler", "util.EncodingMap", "util.URI"].map(clinit),
    [true, true, true, true],
  );
});

test("every listed class is a split Xerces class", () => {
  for (const cls of Object.keys(LISTED)) assert.ok(split.some((c) => c.cls === cls), `${cls} is listed but not split`);
});
