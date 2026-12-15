/**
 * Step 3 of docs/design/cp-xml.md, the whole of it: ADL's own class, as the Content Package test calls it. For every
 * manifest of the corpus (215 inputs), new ADLDOMParser().parseForWellformedness(path, true, false) over the file, as
 * ContentPackageTester.getDocument calls it, against what Java 8 recorded of the original:
 *  - oracle/cp-parse.golden.json "dom": the calls on its ErrorHandler methods, the exception out of it, and what the
 *    caller then reads (well-formed, valid to schema, a document or none);
 *  - oracle/cp-content.golden.json "dom": the Document it hands over, pruned, walked whole;
 *  - oracle/cp-dom.golden.json "adl": the schema locations and namespaces it gathered, whether it found extensions, and
 *    the messages it logged for the user.
 * No input has UTF-8's byte order mark, LOM metadata or an attribute outside the SCORM profile: those are recorded call by
 * call (test/adl-dom-parser.test.ts).
 *
 * The recordings ran with the default charset Cp1252 (defaultCharset.ts), which decides how a manifest with no byte
 * order mark is read; the last test shows the corpus does tell the charsets apart.
 */
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import { JavaFile, JavaFileOutputStream, setHostFileSystem } from "../src/java/io.ts";
import { asJava } from "../src/java/runtime.ts";
import type { JavaSAXParseException } from "../src/java/sax.ts";
import { ADLDOMParser } from "../src/org/adl/parsers/dom/ADLDOMParser.ts";
import { DetailedLogMessageCollection } from "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import { CP_CONTENT_GOLDEN_PATH, type CpContentGolden } from "../scripts/cp-content-golden.ts";
import { CP_DOM_GOLDEN_PATH, type CpAdl, type CpDomGolden } from "../scripts/cp-dom-golden.ts";
import { createJvm } from "../web/host/jvm.ts";
import { corpusManifests } from "./lib/cp-corpus.ts";
import { parting, walk } from "./lib/cp-walk.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

type Event = [string, string | null, number, number, string | null, string | null];
interface Dom {
  thrown: string | null;
  stderr: string[];
  wellformed: boolean;
  validToSchema: boolean;
  document: boolean;
  events: Event[];
}
const parses = JSON.parse(readFileSync(new URL("../oracle/cp-parse.golden.json", import.meta.url), "utf8")) as { inputs: { id: string; dom: Dom }[] };
const content = JSON.parse(readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8")) as CpContentGolden;
const gathered = JSON.parse(readFileSync(CP_DOM_GOLDEN_PATH, "utf8")) as CpDomGolden;
const manifests = corpusManifests();
const CORPUS = "C:\\corpus";

/** ADL's class with each call on its three handler methods recorded before ADL's own code runs, as oracle/cp-parse.js. */
class Recorder extends ADLDOMParser {
  readonly events: Event[] = [];
  static make(): Recorder {
    const o = new Recorder();
    o.init$();
    return o;
  }
  private record(kind: string, e: JavaSAXParseException | null): void {
    this.events.push([kind, e!.getMessage(), e!.getLineNumber(), e!.getColumnNumber(), e!.getSystemId(), e!.getPublicId()]);
  }
  override warning(e: JavaSAXParseException | null): void {
    this.record("warning", e);
    super.warning(e);
  }
  override error(e: JavaSAXParseException | null): void {
    this.record("error", e);
    super.error(e);
  }
  override fatalError(e: JavaSAXParseException | null): void {
    this.record("fatalError", e);
    super.fatalError(e);
  }
}

/** The messages logged for the user since the last call. */
function messages(): CpAdl["messages"] {
  const log = DetailedLogMessageCollection.getInstance();
  const out: CpAdl["messages"] = [];
  while (log.getSize() > 0) {
    const m = log.getMessage()!;
    out.push([m.getMessageType(), m.getMessageText()]);
  }
  return out;
}
const namespaces = (parser: ADLDOMParser): (string | null)[] => {
  const list = parser.getDeclaredNamespaces();
  return Array.from({ length: list.size() }, (_, i) => list.get(i));
};

function run(id: string): { parser: Recorder; thrown: string | null } {
  const folder = `${CORPUS}\\${id}`;
  setHostFileSystem(new MemoryFileSystem([CORPUS, folder]));
  const path = folder + "\\imsmanifest.xml";
  const bytes = manifests.get(id)!;
  const w = JavaFileOutputStream.new$File(new JavaFile(path));
  w.write$BII(bytes, 0, bytes.length);
  w.close();
  messages();
  const parser = Recorder.make();
  let thrown: string | null = null;
  try {
    parser.parseForWellformedness$SZZ(path, true, false);
  } catch (e) {
    const j = asJava(e);
    if (j === null) throw e;
    thrown = `${j.className()}: ${j.getMessage()}`;
  }
  return { parser, thrown };
}

createJvm({ store: null });
beforeEach(() => setDefaultCharset("Cp1252"));
afterEach(() => {
  setDefaultCharset("UTF-8");
  setHostFileSystem(null);
});

/** What differs from the recording, for every input. */
function differences(): string[] {
  const out: string[] = [];
  content.inputs.forEach((i, k) => {
    const { id, dom } = parses.inputs[k];
    assert.equal(id, i.id);
    const { parser, thrown } = run(id);
    const doc = parser.getDocument();
    const got: Dom = { thrown, stderr: [], wellformed: parser.getIsWellformed(), validToSchema: parser.getIsValidToSchema(), document: doc !== null, events: parser.events };
    const p = parting(Object.entries(got), Object.keys(got).map((key) => [key, dom[key as keyof Dom]]));
    if (p !== null) out.push(`${id}: ${p}`);
    if (thrown !== i.dom.thrown) out.push(`${id}: ends with ${thrown}, not ${i.dom.thrown}`);
    const t = parting(doc === null ? null : walk(doc), i.dom.tree);
    if (t !== null) out.push(`${id}: the tree differs: ${t}`);
    const g = gathered.inputs[k];
    assert.equal(g.id, id);
    const also: CpAdl = { schemaLocExists: parser.getSchemaLocExists(), schemaLocation: parser.getSchemaLocation(), extensionsFound: parser.isExtensionsFound(), namespaces: namespaces(parser), messages: messages() };
    const told = JSON.stringify(also).replaceAll("file:///C:/corpus", "{corpus}").replaceAll("C:\\\\corpus", "{corpus}");
    if (told !== JSON.stringify(g.adl)) out.push(`${id}: gathered ${told}, not ${JSON.stringify(g.adl)}`);
  });
  return out;
}

test("every input: the original's errors, results, exception, pruned tree, schema locations, namespaces and messages", () => {
  assert.deepEqual(differences().slice(0, 5), []);
});

test("the corpus has every outcome: well-formed, not, and the exception ADL lets out", () => {
  const of = (f: (d: Dom) => boolean): number => parses.inputs.filter((i) => f(i.dom)).length;
  assert.deepEqual([parses.inputs.length, of((d) => d.document), of((d) => d.events.length > 0), of((d) => d.thrown !== null)], [215, 195, 19, 1]);
});

test("the default charset decides: read as UTF-8, some inputs end otherwise", () => {
  setDefaultCharset("UTF-8");
  const ids = new Set(differences().map((d) => d.split(":")[0]));
  // WF-26: its attribute name is a name in UTF-8 only (cp-xml.md section 5).
  assert.ok(ids.has("WF-26"), [...ids].join(", "));
  assert.ok(ids.size < 10, `${ids.size} inputs differ: ${[...ids].join(", ")}`);
});
