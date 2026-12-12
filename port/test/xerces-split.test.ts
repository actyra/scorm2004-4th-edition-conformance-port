/**
 * The split Xerces classes against what step 2 needs (translation-conventions.md section 2, #117). A Xerces
 * class is split when its file has member tags and no unit-level tag; it must then be tagged with exactly the
 * members scripts/sax-frontier.ts's saxRequired() gives for it: the methods the SAX parse runs
 * (oracle/sax-touched.json), every Xerces method their bytecode can call, to a fixpoint, so that each
 * translated method is whole, and the fields those methods use. A missing member is a call a translated method
 * makes into nothing; an extra one is a line no recorded scenario of the parse's needs was written for. A whole
 * class (unit-level tag) is held to every member of the slice by the ledger (ledger/check.ts R4), not here.
 *
 * One class is listed instead, with the reason and the pull request that lifts it; the test fails once a
 * listed class no longer differs, so the listing cannot outlive its reason.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLedger, measure, XERCES_LIBRARY } from "../ledger/check.ts";
import { saxRequired } from "../scripts/sax-frontier.ts";

const LISTED: Readonly<Record<string, string>> = {
  // #113 translated the slice's members but the two that take a ValidationState (addValidationState,
  // setEntityState), which step 2 needs; isGrammarFound, among those it did translate, only XMLSchemaValidator
  // calls. With ValidationState, in the utilities pull request of part (d), the class is whole.
  "org.apache.xerces.impl.validation.ValidationManager": "test/xerces-entity-leaves.test.ts holds its tags until the utilities of part (d)",
};

const ledger = loadLedger();
const coverage = measure(ledger);
const { members: required } = saxRequired();
const split = ledger.units
  .filter((u) => u.library === XERCES_LIBRARY && u.kind === "java-class" && !coverage.unitsStarted.has(u.id))
  .map((u) => ({ cls: u.id.slice("java:".length), tagged: u.members.map((m) => m.key).filter((k) => coverage.marks.has(`${u.id}#${k}`)).sort() }))
  .filter((c) => c.tagged.length > 0);

test("the ledger reads the Xerces tags without errors, and finds split classes", () => {
  assert.deepEqual(coverage.errors, []);
  assert.ok(split.length >= 6, `${split.length} split classes`);
});

for (const { cls, tagged } of split) {
  test(`${cls}: tagged with exactly the members step 2 needs of it`, () => {
    const need = required.get(cls) ?? [];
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

test("every listed class is a split Xerces class", () => {
  for (const cls of Object.keys(LISTED)) assert.ok(split.some((c) => c.cls === cls), `${cls} is listed but not split`);
});
