/**
 * java.lang.Class as the port's class objects have it (src/java/ClassLoader.ts), where the recorded calls do not ask:
 * the Xerces scenarios ask of the document classes AbstractDOMParser is told (test/xerces-dom-parser.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/dom/DeferredDocumentImpl.ts";
import "../src/org/apache/xerces/dom/PSVIDocumentImpl.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import { JavaClassLoader } from "../src/java/ClassLoader.ts";
import { registerClass } from "../src/java/classes.ts";
import { JavaClass } from "../src/java/Thread.ts";

const X = "org.apache.xerces.";
const c = (name: string) => JavaClass.forName(name);

test("isAssignableFrom: a class from itself and from what extends it, not from its superclass or another class", () => {
  const core = c(X + "dom.CoreDocumentImpl"), doc = c(X + "dom.DocumentImpl"), psvi = c(X + "dom.PSVIDocumentImpl"), table = c(X + "util.SymbolTable");
  const answers = [core, doc, psvi, table].map((a) => [core, doc, psvi, table].map((b) => a.isAssignableFrom(b)));
  assert.deepEqual(answers, [
    [true, true, true, false],
    [false, true, true, false],
    [false, false, true, false],
    [false, false, false, true],
  ]);
});

test("isAssignableFrom: org.w3c.dom.Document from the classes that implement it, and from itself", () => {
  const w3c = c("org.w3c.dom.Document");
  assert.equal(w3c, c("org.w3c.dom.Document"), "one class object, as Java has");
  for (const n of ["dom.CoreDocumentImpl", "dom.DocumentImpl", "dom.DeferredDocumentImpl", "dom.PSVIDocumentImpl"]) {
    assert.equal(w3c.isAssignableFrom(c(X + n)), true, n);
    assert.equal(c(X + n).isAssignableFrom(w3c), false, n + ", the other way");
  }
  for (const n of ["dom.ElementImpl", "util.SymbolTable"]) assert.equal(w3c.isAssignableFrom(c(X + n)), false, n);
  assert.equal(w3c.isAssignableFrom(w3c), true);
  assert.equal(w3c.getClassLoader(), JavaClassLoader.APP);
  assert.throws(() => w3c.newInstance(), /newInstance on org\.w3c\.dom\.Document is not supported/);
});

test("newInstance: the class's own no-argument constructor, not its superclass's", () => {
  class Base {
    static readonly $javaName: string = "test.Base";
    static new$(): Base {
      return new Base();
    }
  }
  class Derived extends Base {
    static override readonly $javaName: string = "test.Derived";
  }
  registerClass(Base);
  registerClass(Derived);
  assert.equal((c("test.Base").newInstance() as object).constructor, Base);
  // Java throws InstantiationException: a constructor is not inherited.
  assert.throws(() => c("test.Derived").newInstance(), /newInstance on test\.Derived is not supported by the port: the class has no no-argument factory/);
});
