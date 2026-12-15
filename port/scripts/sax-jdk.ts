/**
 * Step 2 part (a)'s list (docs/design/cp-xml.md section 6): the JDK and library members that the Xerces
 * classes whose code ADL's SAX parse runs (oracle/sax-loaded.json, verifier off) reference, which
 * ledger/jdk-shims.json does not cover yet. Each class's references are the slice's (ledger/xerces-slice.json,
 * jdkRefs: the references of the members the slice reaches), so the list bounds part (a) from above.
 * Writes ledger/sax-jdk-todo.json: each member with the classes that reference it.
 *
 *   npm run sax-jdk              write the list
 *   npm run sax-jdk -- --check   exit 1 if the committed list is not what the inputs give
 *
 * A shim added to ledger/jdk-shims.json takes its member off the list at the next run.
 *
 * Step 3's list is the same for the Xerces classes that ADL's DOM parse and its calls on the Document need
 * (scripts/sax-frontier.ts, domRequired): ledger/dom-jdk-todo.json, written and checked with it. The org.w3c.dom
 * interfaces are the JDK's, so their members are on it too.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { loadShims } from "./jdk-surface.ts";
import { domRequired } from "./sax-frontier.ts";
import { SAX_LOADED_PATH, union, type SaxLoaded } from "./sax-loaded.ts";
import type { XercesSlice } from "./xerces-slice.ts";

export const SAX_JDK_TODO_PATH = fileURLToPath(new URL("../ledger/sax-jdk-todo.json", import.meta.url));
export const DOM_JDK_TODO_PATH = fileURLToPath(new URL("../ledger/dom-jdk-todo.json", import.meta.url));
const SLICE_PATH = fileURLToPath(new URL("../ledger/xerces-slice.json", import.meta.url));

export interface SaxJdkTodo {
  format: 1;
  generator: string;
  /** How many classes' references were read, and how many distinct members they reference. */
  classes: number;
  referenced: number;
  /** Member reference ("java/io/Reader.close:()V") to the classes that make it, for each not yet shimmed. */
  missing: Record<string, string[]>;
}

export function buildSaxJdkTodo(): SaxJdkTodo {
  const loaded = JSON.parse(readFileSync(SAX_LOADED_PATH, "utf8")) as SaxLoaded;
  const run = loaded.runs.find((r) => r.verifier === "off");
  if (!run) throw new Error("oracle/sax-loaded.json has no verifier-off run");
  return buildTodo(union(run), "oracle/sax-loaded.json");
}

/** Step 3's: the classes of domRequired(). */
export const buildDomJdkTodo = (): SaxJdkTodo => buildTodo([...domRequired().members.keys()].sort(), "oracle/dom-touched.json");

function buildTodo(classes: string[], source: string): SaxJdkTodo {
  const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as XercesSlice;
  const shims = loadShims();
  const by = new Map<string, string[]>();
  for (const c of classes) {
    const k = slice.classes[c];
    if (!k) throw new Error(`${c} is not in the slice`);
    for (const r of k.jdkRefs) by.set(r, [...(by.get(r) ?? []), c]);
  }
  const missing: Record<string, string[]> = {};
  for (const r of [...by.keys()].sort()) if (!(r in shims)) missing[r] = by.get(r)!.sort();
  return { format: 1, generator: `scripts/sax-jdk.ts (${source}, ledger/xerces-slice.json, ledger/jdk-shims.json)`, classes: classes.length, referenced: by.size, missing };
}

export function serializeSaxJdkTodo(t: SaxJdkTodo): string {
  return JSON.stringify(t, null, 1) + "\n";
}

if (process.argv[1]?.endsWith("sax-jdk.ts")) {
  for (const [path, todo] of [[SAX_JDK_TODO_PATH, buildSaxJdkTodo()], [DOM_JDK_TODO_PATH, buildDomJdkTodo()]] as const) {
    const text = serializeSaxJdkTodo(todo);
    const name = `ledger/${basename(path)}`;
    if (process.argv.includes("--check")) {
      if (readFileSync(path, "utf8") !== text) {
        console.error(`${name} is not what the inputs give: npm run sax-jdk`);
        process.exit(1);
      }
      console.log(`${name} is current`);
    } else {
      writeFileSync(path, text);
      console.log(`wrote ${name}: ${todo.classes} classes reference ${todo.referenced} members, ${Object.keys(todo.missing).length} not shimmed`);
    }
  }
}
