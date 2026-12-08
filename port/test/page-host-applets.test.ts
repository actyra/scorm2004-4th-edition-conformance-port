/**
 * The page host makes an applet by its class name (web/host/jvm.ts createApplet, classForName). A class is
 * known only once its module is imported, so every applet class ADL's pages name that the port has translated
 * must be imported by web/host/jvm.ts; otherwise the page's element gets "not ported" although the class is
 * there. The pages' names come from the ledger's own reading of the markup (ledger/generate.ts
 * appletsNamedIn), and a class counts as translated when its source file exists under src/.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { classForName } from "../src/java/classes.ts";
import { pageAppletClasses } from "../ledger/generate.ts";
import "../web/host/jvm.ts";

const srcOf = (javaName: string): URL => new URL(`../src/${javaName.replaceAll(".", "/")}.ts`, import.meta.url);

test("the pages name applet classes, and the port has translated some of them", () => {
  const names = pageAppletClasses();
  assert.ok(names.includes("org.adl.logging.LogManagerInterfaceApplet"), names.join(", "));
  assert.ok(names.includes("org.adl.testsuite.rte.sco.SCORTEDriver"), names.join(", "));
  assert.ok(names.some((n) => existsSync(srcOf(n))));
});

test("every translated applet class a page names is imported by the page host", () => {
  const missing = pageAppletClasses().filter((n) => existsSync(srcOf(n)) && classForName(n) === undefined);
  assert.deepEqual(missing, [], `web/host/jvm.ts does not import: ${missing.join(", ")}`);
});
