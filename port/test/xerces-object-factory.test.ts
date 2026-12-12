/**
 * cp-xml.md section 6 entry 12b (#128) against the original jar: ObjectFactory (with
 * ObjectFactory$ConfigurationError), SecuritySupport and SecuritySupport12 with its four actions, with the
 * host's answers pinned per scenario (the factory id's system property, java.home and the properties file in it,
 * the context class loader, a classLoader double's services entries). Every step of
 * oracle/scenarios/xerces-object-factory.json, replayed on the translation, must equal
 * oracle/golden/xerces-object-factory.json (recorded from xercesImpl.jar and the JDK on Java 8 by oracle/call-oracle.js).
 *
 * The modules a scenario names by class, or makes by name, are imported so that their classes are registered for
 * the replay. The unit tests below hold the port's side of the class lookup and the context class loader to what
 * src/java/ClassLoader.ts and Thread.ts say they do.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/impl/dv/dtd/DTDDVFactoryImpl.ts";
import "../src/org/apache/xerces/util/ObjectFactory.ts";
import "../src/org/apache/xerces/util/SecuritySupport.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/xni/XNIException.ts";
import { JavaReaderBufferedReader } from "../src/java/BufferedReader.ts";
import { JavaClassLoader, type JavaClassLoaderObject, javaSystemResourceAsStream } from "../src/java/ClassLoader.ts";
import { JavaReader, type JavaInputStream } from "../src/java/io.ts";
import { JavaInputStreamReader } from "../src/java/InputStreamReader.ts";
import { JavaException } from "../src/java/runtime.ts";
import { ObjectFactory } from "../src/org/apache/xerces/util/ObjectFactory.ts";
import { SymbolTable } from "../src/org/apache/xerces/util/SymbolTable.ts";
import { JavaClass, JavaThread, setContextClassLoader } from "../src/java/Thread.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-object-factory.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-object-factory.json", import.meta.url));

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

test("the class lookup: ClassNotFoundException only for a name nothing defines, a plain refusal otherwise", () => {
  const isCnfe = (name: string) => (e: unknown) => e instanceof JavaException && e.isA("ClassNotFoundException") && e.getMessage() === name;
  assert.throws(() => JavaClass.forName("absent.Provider"), isCnfe("absent.Provider"));
  assert.throws(() => JavaClassLoader.APP.loadClass("nothing.Here"), isCnfe("nothing.Here"));
  // A name some jar or the JDK could define, and a name in the default package (the suite has JDOMAbout there).
  for (const name of ["java.lang.Object", "org.example.Absent", "net.example.Absent", "JDOMAbout", "Absent"]) {
    assert.throws(() => JavaClassLoader.APP.loadClass(name), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /Class lookup of/.test(e.message), name);
  }
  assert.throws(() => JavaClassLoader.APP.loadClass(null), (e: unknown) => !(e instanceof JavaException) && e instanceof Error);
  assert.throws(() => JavaClass.forName(null), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /Class\.forName\(null\)/.test(e.message));
  // A translated class with no no-argument factory is found but not made (ConfigurationError has new$SO only).
  const ce = JavaClass.forName("org.apache.xerces.util.ObjectFactory$ConfigurationError");
  assert.throws(() => ce.newInstance(), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /no no-argument factory/.test(e.message));
  // ClassLoader.getSystemResourceAsStream, which only SecuritySupport's dead null-loader arms reach.
  assert.throws(() => javaSystemResourceAsStream("x"), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /getSystemResourceAsStream/.test(e.message));
  // java.security.AccessController: found, the bootstrap loader's, and not made.
  const ac = JavaClass.forName("java.security.AccessController");
  assert.equal(ac.getClassLoader(), null);
  assert.throws(() => ac.newInstance(), (e: unknown) => !(e instanceof JavaException) && e instanceof Error);
  // One class object per class, whose loader is the application loader.
  const sym = JavaClass.forName("org.apache.xerces.util.SymbolTable");
  assert.equal(JavaClassLoader.APP.loadClass("org.apache.xerces.util.SymbolTable"), sym);
  assert.equal(sym.getClassLoader(), JavaClassLoader.APP);
});

// ObjectFactory has no static initializer: its class$ cache is null at class preparation (JLS 12.3.2), so in a
// fresh JVM, as the oracle's per-scenario class loader gives, whichever of its four sites runs first takes the
// null arm and fills the cache. The replay keeps the class across scenarios (reinitializeClasses reruns static
// initializers, and there is none), so only the first site ever reached sees null. Each site is run here with
// the cache null, as in a fresh JVM: it must fill the cache with ObjectFactory's class and use its loader.
test("ObjectFactory's class$ cache: each of its four sites fills it when it is null", () => {
  const OF = "org.apache.xerces.util.ObjectFactory";
  const own = JavaClass.forName(OF);
  const cache = ObjectFactory as unknown as { class$org$apache$xerces$util$ObjectFactory: unknown };
  const services = ObjectFactory as unknown as { findJarServiceProvider(id: string): unknown };
  const asked: string[] = [];
  const cnfe = new JavaException("ClassNotFoundException", "asked");
  const loader: JavaClassLoaderObject = {
    loadClass(name) {
      asked.push(`loadClass ${name}`);
      throw cnfe;
    },
    getResourceAsStream(name) {
      asked.push(`getResourceAsStream ${name}`);
      return null;
    },
  };
  const fresh = (): void => {
    cache.class$org$apache$xerces$util$ObjectFactory = null;
  };
  try {
    // findClassLoader, with no context loader.
    setContextClassLoader(null);
    fresh();
    assert.equal(ObjectFactory.findClassLoader(), JavaClassLoader.APP);
    assert.equal(cache.class$org$apache$xerces$util$ObjectFactory, own);
    // newInstance, the loader throwing ClassNotFoundException with doFallback: ObjectFactory's loader is asked.
    fresh();
    assert.ok(ObjectFactory.newInstance("org.apache.xerces.util.SymbolTable", loader, true) instanceof SymbolTable);
    assert.equal(cache.class$org$apache$xerces$util$ObjectFactory, own);
    // findJarServiceProvider, with no context loader: ObjectFactory's loader, which has no entry.
    fresh();
    assert.equal(services.findJarServiceProvider("an.Id"), null);
    assert.equal(cache.class$org$apache$xerces$util$ObjectFactory, own);
    // findJarServiceProvider, a context loader with no entry: then ObjectFactory's loader.
    setContextClassLoader(loader);
    fresh();
    assert.equal(services.findJarServiceProvider("an.Id"), null);
    assert.equal(cache.class$org$apache$xerces$util$ObjectFactory, own);
    assert.deepEqual(asked, ["loadClass org.apache.xerces.util.SymbolTable", "getResourceAsStream META-INF/services/an.Id"]);
  } finally {
    setContextClassLoader(JavaClassLoader.APP);
  }
});

// The BufferedReader shim (src/java/BufferedReader.ts) reads only the first line in ObjectFactory, so the golden
// cannot reach a second readLine (the "\n" after a "\r" that ended a line). Every line of the JDK oracle's
// readLines cases (oracle/jdk-cases.json, recorded from java.io.BufferedReader on Java 8 in jdk-golden.json) is
// read here through the shim, over readers that give the text in pieces of 1, 2, 3 and 8192 chars, and one that
// gives 0 chars before each piece (fill() asks again while it reads 0).
test("BufferedReader over a Reader: every readLines case of the JDK golden, however the reader splits the text", () => {
  type Case = { fn: string; text?: string };
  const cases = loadJson<Case[]>(new URL("../oracle/jdk-cases.json", import.meta.url));
  const results = loadJson<{ results: { ret?: unknown }[] }>(new URL("../oracle/jdk-golden.json", import.meta.url)).results;
  const lineCases = cases.map((c, i) => ({ c, r: results[i] })).filter(({ c }) => c.fn === "readLines");
  assert.equal(lineCases.length, 14);
  class Pieces extends JavaReader {
    private pos = 0;
    private zero = false;
    closes = 0;
    private readonly text: string;
    private readonly piece: number;
    private readonly zeros: boolean;
    constructor(text: string, piece: number, zeros: boolean) {
      super();
      this.text = text;
      this.piece = piece;
      this.zeros = zeros;
    }
    read$CII(cbuf: Uint16Array | null, off: number, len: number): number {
      if (this.zeros && !this.zero) {
        this.zero = true;
        return 0;
      }
      this.zero = false;
      if (this.pos >= this.text.length) return -1;
      const n = Math.min(len, this.piece, this.text.length - this.pos);
      for (let k = 0; k < n; k++) cbuf![off + k] = this.text.charCodeAt(this.pos + k);
      this.pos += n;
      return n;
    }
    close(): void {
      this.closes++;
    }
  }
  for (const { c, r } of lineCases) {
    for (const [piece, zeros] of [[1, false], [2, false], [3, false], [8192, false], [2, true]] as const) {
      const reader = new Pieces(c.text!, piece, zeros);
      const br = new JavaReaderBufferedReader(reader);
      const lines: (string | null)[] = [];
      for (let line = br.readLine(); ; line = br.readLine()) {
        lines.push(line);
        if (line === null) break;
      }
      assert.deepEqual(lines, r.ret, `${JSON.stringify(c.text)} in pieces of ${piece}${zeros ? " after 0" : ""}`);
      br.close();
      br.close();
      assert.equal(reader.closes, 1);
      assert.throws(() => br.readLine(), (e: unknown) => e instanceof JavaException && e.toString() === "java.io.IOException: Stream closed");
    }
  }
  assert.throws(() => new JavaReaderBufferedReader(null), (e: unknown) => e instanceof JavaException && e.toString() === "java.lang.NullPointerException");
});

// The UTF-8 decoder InputStreamReader(in, "UTF-8") gives (src/java/InputStreamReader.ts Utf8Decoder): the JDK
// oracle's utf8Decode cases (oracle/jdk-cases.json) read every sequence through Java 8's InputStreamReader over a
// ByteArrayInputStream, UTF-8 being that JVM's default charset, and jdk-golden.json holds the chars it gave. Each
// is read here through the shim, with the stream giving the bytes whole, in pieces of 1 and 3 (a sequence cut
// off at a read is left for the next), saying it has more or not (StreamDecoder's inReady), and read 1 char at
// a time (read0, a buffer of 2: the output runs out) and 8192 at a time.
test("InputStreamReader(in, \"UTF-8\"): every utf8Decode sequence of the JDK golden, however the bytes and chars are read", () => {
  type Case = { fn: string; seqs?: number[][] };
  const cases = loadJson<Case[]>(new URL("../oracle/jdk-cases.json", import.meta.url));
  const results = loadJson<{ results: { ret?: unknown }[] }>(new URL("../oracle/jdk-golden.json", import.meta.url)).results;
  class Pieces implements JavaInputStream {
    private pos = 0;
    private readonly bytes: number[];
    private readonly piece: number;
    private readonly ready: boolean;
    constructor(bytes: number[], piece: number, ready: boolean) {
      this.bytes = bytes;
      this.piece = piece;
      this.ready = ready;
    }
    read(): number {
      return this.pos < this.bytes.length ? this.bytes[this.pos++] : -1;
    }
    read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
      if (this.pos >= this.bytes.length) return -1;
      const n = Math.min(len, this.piece, this.bytes.length - this.pos);
      for (let k = 0; k < n; k++) b[off + k] = this.bytes[this.pos + k];
      this.pos += n;
      return n;
    }
    available(): number {
      return this.ready ? this.bytes.length - this.pos : 0;
    }
    close(): void {}
  }
  let seqs = 0;
  cases.forEach((c, i) => {
    if (c.fn !== "utf8Decode") return;
    const want = results[i].ret as string[];
    c.seqs!.forEach((seq, k) => {
      seqs++;
      for (const piece of [8192, 1, 3]) {
        for (const ready of [true, false]) {
          for (const len of [1, 8192]) {
            const reader = JavaInputStreamReader.new$OS(new Pieces(seq, piece, ready), "UTF-8");
            const cb = new Uint16Array(len);
            const units: string[] = [];
            for (let n = reader.read$CII(cb, 0, len); n !== -1; n = reader.read$CII(cb, 0, len)) {
              for (let j = 0; j < n; j++) units.push(cb[j].toString(16).padStart(4, "0"));
            }
            reader.close();
            assert.equal(units.join(" "), want[k], `${JSON.stringify(seq)}: bytes in pieces of ${piece}, ready ${ready}, chars ${len} at a time`);
          }
        }
      }
    });
  });
  assert.equal(seqs, 4212);
});

test("the context class loader: APP until a test pins another; unpinned, asking for it is refused", () => {
  const thread = JavaThread.currentThread();
  assert.equal(thread.getContextClassLoader(), JavaClassLoader.APP);
  try {
    setContextClassLoader(null);
    assert.equal(thread.getContextClassLoader(), null);
    setContextClassLoader(undefined);
    assert.throws(() => thread.getContextClassLoader(), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /unpinned/.test(e.message));
    // getThreadGroup stays the refusal it was (only a Joda provider that fails to load reaches it).
    assert.throws(() => thread.getThreadGroup(), (e: unknown) => !(e instanceof JavaException) && e instanceof Error && /getThreadGroup/.test(e.message));
  } finally {
    setContextClassLoader(JavaClassLoader.APP);
  }
});
