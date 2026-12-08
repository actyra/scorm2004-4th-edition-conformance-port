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
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadShims } from "./jdk-surface.ts";
import { SAX_LOADED_PATH, union, type SaxLoaded } from "./sax-loaded.ts";
import type { XercesSlice } from "./xerces-slice.ts";

export const SAX_JDK_TODO_PATH = fileURLToPath(new URL("../ledger/sax-jdk-todo.json", import.meta.url));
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
  const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as XercesSlice;
  const shims = loadShims();
  const run = loaded.runs.find((r) => r.verifier === "off");
  if (!run) throw new Error("oracle/sax-loaded.json has no verifier-off run");
  const classes = union(run);
  const by = new Map<string, string[]>();
  for (const c of classes) {
    const k = slice.classes[c];
    if (!k) throw new Error(`${c} is not in the slice`);
    for (const r of k.jdkRefs) by.set(r, [...(by.get(r) ?? []), c]);
  }
  const missing: Record<string, string[]> = {};
  for (const r of [...by.keys()].sort()) if (!(r in shims)) missing[r] = by.get(r)!.sort();
  return { format: 1, generator: "scripts/sax-jdk.ts (oracle/sax-loaded.json, ledger/xerces-slice.json, ledger/jdk-shims.json)", classes: classes.length, referenced: by.size, missing };
}

export function serializeSaxJdkTodo(t: SaxJdkTodo): string {
  return JSON.stringify(t, null, 1) + "\n";
}

if (process.argv[1]?.endsWith("sax-jdk.ts")) {
  const text = serializeSaxJdkTodo(buildSaxJdkTodo());
  if (process.argv.includes("--check")) {
    if (readFileSync(SAX_JDK_TODO_PATH, "utf8") !== text) {
      console.error("ledger/sax-jdk-todo.json is not what the inputs give: npm run sax-jdk");
      process.exit(1);
    }
    console.log("ledger/sax-jdk-todo.json is current");
  } else {
    writeFileSync(SAX_JDK_TODO_PATH, text);
    const t = JSON.parse(text) as SaxJdkTodo;
    console.log(`wrote ledger/sax-jdk-todo.json: ${t.classes} classes reference ${t.referenced} members, ${Object.keys(t.missing).length} not shimmed`);
  }
}
