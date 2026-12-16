/**
 * src/java/net/URLConnection.ts where no recording can go: what the port refuses. What it does with an answer is
 * test/required-files.test.ts's.
 */
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { setHostNetwork, type JavaHttpURLConnection } from "../src/java/net/URLConnection.ts";
import { JavaException } from "../src/java/runtime.ts";
import { JavaURL } from "../src/java/URL.ts";

afterEach(() => setHostNetwork(null));
const open = (u: string): JavaHttpURLConnection => JavaURL.new$S(u).openConnection() as JavaHttpURLConnection;
const plain = (text: RegExp) => (e: unknown): boolean => e instanceof Error && !(e instanceof JavaException) && text.test(e.message);

test("with no network from the host, an address is refused with an error no Java catch takes", () => {
  const c = open("http://web.example/a.xsd");
  assert.throws(() => c.getResponseCode(), plain(/http:\/\/web\.example\/a\.xsd needs the network, which no host gives/));
});

test("opening asks the network for nothing, and each getResponseCode asks for the address without its fragment", () => {
  const asked: string[] = [];
  setHostNetwork({ responseCode: (a) => asked.push(a) });
  const cs = ["http://web.example/a.xsd#b", "https://u@web.example:8443?q", "http://web.example"].map(open);
  assert.deepEqual(asked, []);
  assert.deepEqual(cs.map((c) => c.getResponseCode()), [1, 2, 3]);
  assert.deepEqual(asked, ["http://web.example/a.xsd", "https://u@web.example:8443/?q", "http://web.example/"]);
});

test("openConnection of another protocol is refused", () => {
  assert.throws(() => JavaURL.new$S("file:/C:/a.xsd").openConnection(), plain(/the file: protocol is not supported by the port/));
});
