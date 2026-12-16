/**
 * Step 4 of docs/design/cp-xml.md, end to end: the Content Package validator's checkers over the corpus (215 inputs),
 * each made and run as PackageCheckerInvoker does, with the folder and file name PackageProcessor gave them, against
 * oracle/cp-parse.golden.json "validator" (Java 8). A checker is compared for the inputs whose validation reached it: the
 * original goes no further after a checker that stops the test, or an exception out of one.
 */
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { JavaArrayList } from "../src/java/collections.ts";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { JavaException } from "../src/java/runtime.ts";
import type { PackageChecker } from "../src/org/adl/validator/packagechecker/PackageChecker.ts";
import { RequiredFilesChecker } from "../src/org/adl/validator/packagechecker/checks/RequiredFilesChecker.ts";
import { ExcessBaggageChecker } from "../src/org/adl/validator/packagechecker/checks/ExcessBaggageChecker.ts";
import { ManifestRootElementChecker } from "../src/org/adl/validator/packagechecker/checks/ManifestRootElementChecker.ts";
import { ResourceHrefChecker } from "../src/org/adl/validator/packagechecker/checks/ResourceHrefChecker.ts";
import { IMSManifestAtRootChecker } from "../src/org/adl/validator/packagechecker/checks/IMSManifestAtRootChecker.ts";
import { WellformednessChecker } from "../src/org/adl/validator/packagechecker/checks/WellformednessChecker.ts";
import { CheckerStateData } from "../src/org/adl/validator/util/CheckerStateData.ts";
import type { ValidatorMessage } from "../src/org/adl/validator/util/ValidatorMessage.ts";
import { CP_PARSE_GOLDEN_PATH, type CpParseGolden } from "../scripts/cp-parse-golden.ts";
import { createJvm } from "../web/host/jvm.ts";
import { corpusFiles } from "./lib/cp-corpus.ts";
import { corpusPath, seedPackage } from "./lib/cp-file.ts";

const golden = JSON.parse(readFileSync(CP_PARSE_GOLDEN_PATH, "utf8")) as CpParseGolden;
const files = corpusFiles();
createJvm({ store: null });

/** The validator's checkers in its order (Validator.java): the one after the last with a result is the one that threw. */
const ORDER = ["MANIFEST_AT_ROOT", "WELLFORMEDNESS", "SUBMANIFEST", "MANIFEST_ROOT_ELEMENT", "REQUIRED_FILES_AT_ROOT", "SCHEMA_VALIDATION", "RESOURCE_HREF", "APPLICATION_PROFILE", "EXCESS_BAGGAGE"];

/** Each checker translated so far, by its name in the results, how many inputs it gave a result, how many of them passed, and how many ended in an exception. */
const CHECKERS: [string, () => PackageChecker, number, number, number][] = [
  ["MANIFEST_AT_ROOT", () => IMSManifestAtRootChecker.new$(), 215, 215, 0],
  ["WELLFORMEDNESS", () => WellformednessChecker.new$(), 214, 195, 1],
  ["MANIFEST_ROOT_ELEMENT", () => ManifestRootElementChecker.new$(), 192, 192, 3],
  ["REQUIRED_FILES_AT_ROOT", () => RequiredFilesChecker.new$(), 192, 192, 0],
  ["RESOURCE_HREF", () => ResourceHrefChecker.new$(), 192, 192, 0],
  ["EXCESS_BAGGAGE", () => ExcessBaggageChecker.new$(), 192, 192, 0],
];

beforeEach(() => setDefaultCharset("Cp1252"));
afterEach(() => {
  setDefaultCharset("UTF-8");
  setHostFileSystem(null);
  CheckerStateData.getInstance().clearCollection();
});

const messages = (list: JavaArrayList<ValidatorMessage | null> | null): unknown[][] => Array.from({ length: list!.size() }, (_, i) => [list!.get(i)!.getMessageType(), list!.get(i)!.getMessageText()]);

for (const [name, make, reached, passed, threw] of CHECKERS) {
  test(`${name}: every input that reached it ends as the original's`, () => {
    const different: string[] = [];
    const counts = { reached: 0, passed: 0, threw: 0 };
    for (const input of golden.inputs) {
      const want = input.validator.checkers.find((c) => c.name === name);
      // The exception out of the validator is its next checker's, the first with no result.
      const next = ORDER[input.validator.checkers.length] === name;
      if (want === undefined && !(next && input.validator.thrown !== null)) continue;
      seedPackage(input.id, files(input.id));
      CheckerStateData.getInstance().clearCollection();
      const state = CheckerStateData.getInstance();
      state.setObject("rootDirectory", corpusPath(input.paths.rootDirectory));
      state.setObject("xmlFileName", input.paths.xmlFileName);
      if (want === undefined) {
        assert.throws(() => make().check(), (e: unknown) => e instanceof JavaException && `${e.className()}: ${e.getMessage()}` === input.validator.thrown, input.id);
        counts.threw++;
        continue;
      }
      const r = make().check()!;
      const got = { name: r.getPackageCheckerName(), passed: r.isPackageCheckerPassed(), skipped: r.isCheckerSkipped(), stopped: r.isTestStopped(), messages: messages(r.getPackageCheckerMessages()), overall: messages(r.getOverallStatusMessage()) };
      if (JSON.stringify(got) !== JSON.stringify(want)) different.push(`${input.id}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
      counts.reached++;
      if (got.passed) counts.passed++;
    }
    assert.deepEqual(different.slice(0, 5), [], `${different.length} differences`);
    assert.deepEqual(counts, { reached, passed, threw });
  });
}
