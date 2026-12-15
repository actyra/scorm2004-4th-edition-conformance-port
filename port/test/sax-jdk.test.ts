/**
 * Step 2 part (a)'s list (ledger/sax-jdk-todo.json, scripts/sax-jdk.ts) is current and means what it says:
 *  - it is what its three inputs give now, so a shim added without regenerating it fails here;
 *  - no member on it is shimmed, and each is referenced by a class whose code the SAX parse runs;
 *  - its classes are the 115 of the verifier-off run, not the 134 the verifier also names.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSaxJdkTodo, SAX_JDK_TODO_PATH, serializeSaxJdkTodo, type SaxJdkTodo } from "../scripts/sax-jdk.ts";
import { loadShims } from "../scripts/jdk-surface.ts";
import { SAX_LOADED_PATH, union, type SaxLoaded } from "../scripts/sax-loaded.ts";

const text = readFileSync(SAX_JDK_TODO_PATH, "utf8");
const todo = JSON.parse(text) as SaxJdkTodo;
const off = union((JSON.parse(readFileSync(SAX_LOADED_PATH, "utf8")) as SaxLoaded).runs.find((r) => r.verifier === "off")!);

test("the list is what its inputs give", () => {
  assert.equal(text, serializeSaxJdkTodo(buildSaxJdkTodo()));
});

test("no member on the list is shimmed; each is referenced by a class whose code the parse runs", () => {
  const shims = loadShims();
  for (const [m, by] of Object.entries(todo.missing)) {
    assert.ok(!(m in shims), m);
    assert.ok(by.length > 0 && by.every((c) => off.includes(c)), m);
  }
});

test("the list counts the classes whose code runs", () => {
  // 178 and 102 since #93: SecuritySupport12's actions, now in the slice, call Thread.currentThread and
  // getContextClassLoader; only the second is not shimmed. 99 since #97: String.getChars and the two
  // new String(char[]...) constructors are shimmed (src/java/chars.ts). 97 since #100: MessageFormat.format and
  // MissingResourceException(String, String, String), XMLMessageFormatter's, are shimmed. 96 since #101:
  // RuntimeException(String), XNIException's super(message). 95 since #102: Throwable.getMessage, XMLParseException's
  // toString and XNIException(Exception). 94 since #103: System.err, DefaultErrorHandler's (DTDGrammar and XMLDTDValidator also
  // reference it, in members not translated yet). 92 since #109: InputStream.read() and Integer.toHexString,
  // UTF8Reader's (XMLEntityManager and the scanners reference them too). 91 since #110: InputStreamReader(InputStream,
  // String), XMLEntityManager.createReader's. 80 since #111: StringReader(String), Stack (new, push, pop),
  // Hashtable.keys and clear, Locale.ENGLISH, String.toUpperCase(Locale), EOFException() and Reader's read and
  // close: what XMLEntityManager and EntityScanner call, but URL(String), openStream, and InputStream reset and skip.
  // 78 since #112: URL(String) and openStream, for file: URLs.
  // 76 since #114: InputStream.reset and skip, for XMLEntityManager.
  // 74 since #118: Boolean.TRUE and Boolean.FALSE, ParserConfigurationSettings'.
  // 73 since #120: StringTokenizer(String), ListDatatypeValidator's (XMLDTDProcessor references it too).
  // 70 since #122: StringBuffer.charAt and setLength and Throwable.printStackTrace(PrintStream), XMLDTDValidator's.
  // 54 since #127: the org.xml.sax members ErrorHandlerWrapper and EntityResolverWrapper call (ErrorHandler's three
  // reports, EntityResolver.resolveEntity, InputSource's five getters, SAXException's getMessage and getException,
  // and SAXParseException's six-argument constructor and four getters).
  // 49 since #128: ClassLoader.loadClass, NoClassDefFoundError(String), Thread.getContextClassLoader,
  // doPrivileged(PrivilegedExceptionAction) and PrivilegedActionException.getException, ObjectFactory's and
  // SecuritySupport12's.
  // 8 since #130: the SAX handlers', the two configuration exceptions' and LocatorImpl's members the SAX parser
  // calls. Those left are the JAXP classes' (SAXParserImpl and SAXParserFactoryImpl).
  // 0 since #131: the JAXP classes'.
  assert.deepEqual([todo.classes, todo.referenced, Object.keys(todo.missing).length], [115, 178, 0]);
  assert.ok(!("java/text/MessageFormat.format:(Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;" in todo.missing));
  assert.ok(!("java/util/MissingResourceException.<init>:(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V" in todo.missing));
  // XMLMessageFormatter needs nothing more.
  assert.ok(Object.values(todo.missing).every((by) => !by.includes("org.apache.xerces.impl.msg.XMLMessageFormatter")));
});
