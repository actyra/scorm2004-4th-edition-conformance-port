// Xerces's DOM classes name each other in a circle: NodeImpl casts to ElementImpl, which extends NodeImpl's
// subclass ParentNode. In Java a class loads when it is first used; an ES module runs when it is first imported,
// and a class whose superclass's module has not run yet throws "Cannot access 'NodeImpl' before initialization".
// So a superclass's module imports its subclasses as types only, and tests for them by name (src/java/classes.ts,
// instanceTest). A wrong import shows only when the program happens to import that module first, hence this test:
// each module is imported first, in a process of its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "org", "apache", "xerces");
const modules = [...["dom", "dom3"].flatMap((d) => readdirSync(join(root, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts")).map((f) => join(root, d, f))), join(root, "util", "DOMErrorHandlerWrapper.ts")];

const importFirst = async (file: string): Promise<string | null> => {
  try {
    await run(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(file).href)})`]);
    return null;
  } catch (e) {
    return /\w*Error: .*/.exec((e as { stderr: string }).stderr)?.[0] ?? String(e);
  }
};

test("each module of Xerces's DOM can be the first one imported", async () => {
  assert.ok(modules.length >= 36, "modules found: " + modules.length);
  const bad: string[] = [];
  const queue = [...modules];
  const worker = async (): Promise<void> => {
    for (let f = queue.shift(); f !== undefined; f = queue.shift()) {
      const error = await importFirst(f);
      if (error !== null) bad.push(f.slice(root.length + 1).replaceAll("\\", "/") + ": " + error);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  assert.deepEqual(bad.sort(), []);
});
