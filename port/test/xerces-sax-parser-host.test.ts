/**
 * SAXParser's constructor (cp-xml.md section 6 entry 13b) as the page runs it, in a process of its own, since the
 * replays set system properties and the context class loader. web/host/jvm.ts gives the page a disk and no
 * java.home, so ObjectFactory looks for "null\lib\propertiesFilename", as Java does with no java.home, finds no
 * such file, and goes on to the configuration SAXParser names. With no host file system the port refuses, with an
 * Error the original's catch (Exception) does not take.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JavaException } from "../src/java/runtime.ts";
import { JavaInputSource, type JavaContentHandler } from "../src/java/sax.ts";
import { JavaStringReader } from "../src/java/StringReader.ts";
import { System } from "../src/java/system.ts";
import { SAXParser } from "../src/org/apache/xerces/parsers/SAXParser.ts";
import { StandardParserConfiguration } from "../src/org/apache/xerces/parsers/StandardParserConfiguration.ts";
import { createJvm } from "../web/host/jvm.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const CONFIG = "org.apache.xerces.xni.parser.XMLParserConfiguration";
/** The elements a new SAXParser reports for the text. */
function elements(text: string): (string | null)[] {
  const names: (string | null)[] = [];
  const none = (): void => {};
  const handler: JavaContentHandler = {
    setDocumentLocator: none, startDocument: none, endDocument: none, startPrefixMapping: none, endPrefixMapping: none,
    startElement: (_uri, _local, qName) => void names.push(qName),
    endElement: none, characters: none, ignorableWhitespace: none, processingInstruction: none,
  };
  const p = SAXParser.new$();
  assert.ok((p as unknown as { fConfiguration: unknown }).fConfiguration instanceof StandardParserConfiguration);
  p.setContentHandler(handler);
  const source = JavaInputSource.new$();
  source.setCharacterStream(JavaStringReader.new$S(text));
  source.setSystemId("http://h/a/a.xml");
  p.parse(source);
  return names;
}

test("SAXParser(): without a host file system the port refuses to look for the properties file", () => {
  assert.equal(System.getProperty(CONFIG), null);
  assert.equal(System.getProperty("java.home"), null);
  assert.throws(() => SAXParser.new$(), (e: unknown) => !(e instanceof JavaException) && /not supported by the port without a host file system/.test(String(e)));
});

test("SAXParser(): in the page's JVM the properties file is not there, and the fallback configuration parses", () => {
  // createJvm gives the page's disk and properties (web/host/jvm.ts); the disk is asked for the one file.
  const jvm = createJvm({ store: null });
  assert.equal(System.getProperty("java.home"), null);
  const opened: string[] = [];
  const open = MemoryFileSystem.prototype.openForRead;
  MemoryFileSystem.prototype.openForRead = function (path: string) {
    const r = open.call(this, path);
    opened.push(`${path}: ${"handle" in r ? "opened" : r.reason}`);
    return r;
  };
  try {
    assert.deepEqual(elements("<a><b/><c x='1'/></a>"), ["a", "b", "c"]);
  } finally {
    MemoryFileSystem.prototype.openForRead = open;
  }
  assert.deepEqual(opened, ["null\\lib\\propertiesFilename: The system cannot find the path specified"]);
  assert.deepEqual(jvm.messages, []);
});
