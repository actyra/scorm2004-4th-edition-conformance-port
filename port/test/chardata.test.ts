/**
 * src/java/chardata.ts is generated from the JDK oracle's recorded tables (scripts/gen-chardata.ts). This
 * keeps the checked-in file identical to what the current golden produces, so the casing shim cannot
 * drift from the Java data it claims to carry.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildChardata } from "../scripts/gen-chardata.ts";

test("src/java/chardata.ts is what scripts/gen-chardata.ts makes from oracle/jdk-golden.json", () => {
  const current = readFileSync(new URL("../src/java/chardata.ts", import.meta.url), "utf8");
  assert.ok(current === buildChardata(), "src/java/chardata.ts is not current: run npm run chardata");
});
