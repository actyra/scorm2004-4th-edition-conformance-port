/**
 * cp-xml.md section 6 entry 14f against the original jars: ADL's own DOM parser (ADLDOMParser) and
 * DOMTreeUtility. Every step of oracle/scenarios/adl-dom-parser.json, replayed on the translation, must
 * equal oracle/golden/adl-dom-parser.json (recorded from adlvalidator.jar on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JavaFile, JavaFileOutputStream, setHostFileSystem } from "../src/java/io.ts";
import { Logger } from "../src/java/logging.ts";
import { JavaException } from "../src/java/runtime.ts";
import { ADLDOMParser } from "../src/org/adl/parsers/dom/ADLDOMParser.ts";
import { DOMParser } from "../src/org/apache/xerces/parsers/DOMParser.ts";
import { createJvm } from "../web/host/jvm.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/adl-dom-parser.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/adl-dom-parser.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} steps equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
/** f over a file system holding one file with the text. */
function withManifest(text: string, f: (path: string) => void): void {
  createJvm({ store: null });
  setHostFileSystem(new MemoryFileSystem(["C:\\m"]));
  try {
    const path = "C:\\m\\imsmanifest.xml";
    const w = JavaFileOutputStream.new$File(new JavaFile(path));
    const bytes = new TextEncoder().encode(text);
    w.write$BII(bytes, 0, bytes.length);
    w.close();
    f(path);
  } finally {
    setHostFileSystem(null);
  }
}

// On Java 8 this still ran after 5 seconds, and ended at once without the default (oracle/adl-dom-loop.js); a call that never returns cannot be recorded, so here the port's is stopped from its log.
test("an extension attribute with a default value: pruneTree takes it out again and again, as the original", () => {
  withManifest(`<!DOCTYPE m [<!ATTLIST m x:a CDATA "1">]><m xmlns="${IMSCP}" xmlns:x="urn:x"/>`, (path) => {
    const original = Logger.prototype.finest;
    let removals = 0;
    let records = 0;
    Logger.prototype.finest = (msg) => {
      if (msg.startsWith("Extension attribute, removing: [urn:x] a ") && ++removals === 1000) throw new Error("1000 removals");
      if (++records === 50000) throw new Error(`${records} records, ${removals} removals`);
    };
    try {
      assert.throws(() => ADLDOMParser.new$().parseForWellformedness$SZZ(path, true, false), /^Error: 1000 removals$/);
    } finally {
      Logger.prototype.finest = original;
    }
  });
});

test("parseForValidation's validating parse waits for step 7, and so do its handlers", () => {
  withManifest(`<m xmlns="${IMSCP}"/>`, (path) => {
    const validate = (): void => {
      const p = ADLDOMParser.new$();
      p.setSchemaLocation("urn:a a.xsd");
      p.parseForValidation(path);
    };
    assert.throws(validate, /^Error: held for step 7 .*StandardParserConfiguration\.configurePipeline/);
    // No exception can come out of the validating parse yet, so one is thrown in its place.
    const parse = DOMParser.prototype.parse;
    try {
      for (const cls of ["SAXException", "IOException"]) {
        let calls = 0;
        DOMParser.prototype.parse = function (this: DOMParser, ...args: Parameters<typeof parse>): void {
          if (++calls === 2) throw new JavaException(cls);
          parse.apply(this, args);
        } as typeof parse;
        assert.throws(validate, /^Error: held for step 7 \(cp-xml\.md section 6\): ADLDOMParser\.parseForValidation's SAXException and IOException handlers around the validating parse need XMLSchemaValidator$/);
        assert.equal(calls, 2);
      }
      // The first parse's handlers take a SAXException, an IOException and a NullPointerException, and no other.
      DOMParser.prototype.parse = (() => {
        throw new JavaException("IllegalStateException");
      }) as typeof parse;
      assert.throws(validate, (e) => e instanceof JavaException && e.isA("IllegalStateException"));
    } finally {
      DOMParser.prototype.parse = parse;
    }
  });
});
