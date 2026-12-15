/**
 * The Xerces methods ADL's DOM parse, and ADL's calls on the Document, execute (docs/design/cp-xml.md section 6,
 * step 3): scripts/sax-touched.ts's trace with oracle/DomParseDriver.java, written to oracle/dom-touched.json in the
 * same form.
 *
 * Left out: CoreDocumentImpl.finalize(), which the garbage collector runs on a Document nothing refers to any more,
 * when it gets to it. It empties that Document's table of user data, so nothing can see whether it ran, and a trace
 * with it depends on the collector. It is outside the slice: no code of the suite calls it.
 *
 *   npm run dom-touched              (needs JAVA8_HOME, and JDK_HOME: a JDK with javac and jdk.jdi)
 *   npm run dom-touched -- --check   exit 1 if a fresh run differs from the committed file
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serializeSaxTouched, traceCorpus } from "./sax-touched.ts";

export const DOM_TOUCHED_PATH = fileURLToPath(new URL("../oracle/dom-touched.json", import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = traceCorpus("DomParseDriver", "dom-touched");
  const core = "org.apache.xerces.dom.CoreDocumentImpl";
  s.executed[core] = s.executed[core].filter((m) => m !== "finalize()V");
  const text = serializeSaxTouched(s);
  if (process.argv.includes("--check")) {
    if (readFileSync(DOM_TOUCHED_PATH, "utf8") !== text) {
      console.error("oracle/dom-touched.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/dom-touched.json is what the original runs");
  } else {
    writeFileSync(DOM_TOUCHED_PATH, text);
    console.log(`wrote oracle/dom-touched.json: ${Object.keys(s.executed).length} classes, ${Object.values(s.executed).reduce((a, m) => a + m.length, 0)} members executed`);
  }
}
