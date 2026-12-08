/**
 * web/host/applet-methods.ts, the methods a page's applet element answers (docs/design/page-host.md, D6): the
 * file is what scripts/applet-methods.ts makes from ADL's jars now; every method of a ported applet class is
 * there under its TypeScript name; and the parameter and result types are the ones web/host/liveconnect.ts
 * models, but for the two array results no page calls.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appletMethods, render } from "../scripts/applet-methods.ts";
import { APPLET_METHODS } from "../web/host/applet-methods.ts";
import { parameterTypes } from "../web/host/liveconnect.ts";
import { classForName } from "../src/java/classes.ts";
import "../src/org/adl/logging/LogManagerInterfaceApplet.ts";
import "../src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";

test("applet methods: web/host/applet-methods.ts is current", () => {
  assert.equal(readFileSync(new URL("../web/host/applet-methods.ts", import.meta.url), "utf8"), render(appletMethods()));
});

test("applet methods: every method of a ported applet class is there, under its TypeScript name", () => {
  const ported = Object.keys(APPLET_METHODS).filter((c) => classForName(c) !== undefined);
  assert.deepEqual(ported, ["org.adl.logging.LogManagerInterfaceApplet", "org.adl.testsuite.rte.sco.SCORTEDriver"]);
  for (const c of ported) {
    const cls = classForName(c) as unknown as { prototype: Record<string, unknown> } & Record<string, unknown>;
    for (const m of APPLET_METHODS[c]) {
      const owner = m.static ? cls : cls.prototype;
      assert.equal(typeof owner[m.ts], "function", `${c}.${m.ts} (${m.name}${m.descriptor})`);
    }
  }
});

test("applet methods: the types are the modeled ones, but for two array results no page calls", () => {
  const modeled = new Set(["Ljava/lang/String;", "Z", "Ljava/lang/Boolean;", "Ljava/io/File;"]);
  const outside: string[] = [];
  for (const [c, rows] of Object.entries(APPLET_METHODS)) {
    for (const m of rows) {
      for (const p of parameterTypes(m.descriptor)) assert.ok(modeled.has(p), `${c}.${m.name}: parameter ${p}`);
      const r = m.descriptor.slice(m.descriptor.indexOf(")") + 1);
      if (r !== "V" && r !== "Z" && r !== "Ljava/lang/String;") outside.push(`${c.slice(c.lastIndexOf(".") + 1)}.${m.name}${m.descriptor}`);
    }
  }
  assert.deepEqual(outside, ["LMSTestApplet.getPackageArray()[Ljava/lang/Object;", "SCORTEDriver.getParameterInfo()[[Ljava/lang/String;"]);
});
