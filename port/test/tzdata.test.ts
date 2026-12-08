/**
 * Facts about Joda 1.1's compiled zone data (the carried resources under org/joda/time/tz/data) that the
 * translation's coverage exemptions cite (docs/design/joda-slice.md section 15). Each fact decides whether
 * a branch of ZoneInfoProvider or DateTimeZoneBuilder can run with the jar's own data.
 *
 * The data is read here by a reader written for this test from the format DateTimeZoneBuilder.readFrom
 * defines (decompiled DateTimeZoneBuilder.java), not by the port's translation, so a defect in the
 * translation cannot hide a fact. Counts are asserted exactly: new data would fail here, not pass silently.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CARRIED } from "../src/resources/index.ts";
import { carriedBytes } from "../src/resources/carried.ts";

const PREFIX = "org/joda/time/tz/data/";

class Reader {
  private p = 0;
  private readonly b: Uint8Array;
  constructor(b: Uint8Array) {
    this.b = b;
  }
  ub(): number {
    assert.ok(this.p < this.b.length, "read past the end");
    return this.b[this.p++];
  }
  us(): number {
    return (this.ub() << 8) | this.ub();
  }
  byte(): number {
    return (this.ub() << 24) >> 24;
  }
  bool(): boolean {
    return this.ub() !== 0;
  }
  int(): number {
    return ((this.ub() << 24) | (this.ub() << 16) | (this.ub() << 8) | this.ub()) | 0;
  }
  /** readUTF's length and bytes; every string of the data is ASCII, which is asserted. */
  utf(): string {
    const n = this.us();
    let s = "";
    for (let i = 0; i < n; i++) {
      const c = this.ub();
      assert.ok(c > 0 && c < 0x80, "a non-ASCII byte in a string");
      s += String.fromCharCode(c);
    }
    return s;
  }
  left(): number {
    return this.b.length - this.p;
  }
}

const count = new Map<string, number>();
const tally = (k: string) => count.set(k, (count.get(k) ?? 0) + 1);

/**
 * readMillis, decoded as the decompiled DateTimeZoneBuilder.readMillis does: tag 0, a signed 6-bit count of
 * half hours; tag 1, a signed 30-bit count of minutes; tag 2, a signed 38-bit count of seconds; tag 3, a full
 * signed long.
 */
function millis(r: Reader): bigint {
  const v = r.ub();
  const tag = v >> 6;
  tally(`readMillis tag ${tag}`);
  const bytes = (n: number): bigint => {
    let w = 0n;
    for (let i = 0; i < n; i++) w = (w << 8n) | BigInt(r.ub());
    return w;
  };
  const low6 = BigInt(v & 63);
  switch (tag) {
    case 0: return BigInt.asIntN(6, low6) * 1800000n;
    case 1: return BigInt.asIntN(30, (low6 << 24n) | bytes(3)) * 60000n;
    case 2: return BigInt.asIntN(38, (low6 << 32n) | bytes(4)) * 1000n;
    default: return BigInt.asIntN(64, bytes(8));
  }
}
function ofYear(r: Reader): void {
  const mode = String.fromCharCode(r.ub());
  tally(`mode ${mode}`);
  const month = r.ub();
  assert.ok(month >= 1 && month <= 12, `month ${month}`);
  const dom = r.byte();
  const dow = r.ub();
  const advance = r.bool();
  tally(`dayOfMonth ${dom < 0 ? "negative" : dom === 0 ? "zero" : "positive"}`);
  // OfYear.setDayOfMonth sets a positive day directly, which throws IllegalArgumentException past the
  // month's length that year: only a day beyond the month's shortest length (Feb 29, Apr 31, ...) could.
  const SHORTEST = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (dom > 0) tally(`dayOfMonth positive, ${dom > SHORTEST[month - 1] ? "beyond" : "within"} the month's shortest length`);
  tally(`dayOfWeek ${dow === 0 ? "zero" : "set"}`);
  if (dow !== 0) tally(`dayOfWeek set, dayOfMonth ${dom < 0 ? "negative" : "positive"}, advance ${advance}`);
  else tally(`dayOfWeek zero, advance ${advance}`);
  millis(r);
}
function dstZone(r: Reader): void {
  millis(r);
  for (let i = 0; i < 2; i++) {
    ofYear(r);
    r.utf();
    millis(r);
  }
}
function precalculated(r: Reader): void {
  const poolSize = r.us();
  tally(poolSize < 256 ? "pool < 256" : "pool >= 256");
  for (let i = 0; i < poolSize; i++) r.utf();
  const size = r.int();
  tally(size > 0 ? "transitions > 0" : "transitions <= 0");
  let last: bigint | null = null;
  let increasing = true;
  for (let i = 0; i < size; i++) {
    const transition = millis(r);
    if (i === 0) tally(transition === -9223372036854775808n ? "first transition Long.MIN_VALUE" : "first transition after Long.MIN_VALUE");
    if (last !== null && transition <= last) increasing = false;
    last = transition;
    millis(r);
    millis(r);
    const index = poolSize < 256 ? r.ub() : r.us();
    if (index >= poolSize) tally("name index out of the pool");
  }
  tally(increasing ? "transitions strictly increasing" : "transitions not strictly increasing");
  if (r.bool()) {
    tally("tail zone");
    tally(last !== null && last > 0n ? "tail zone, last transition after the epoch" : "tail zone, last transition at or before the epoch");
    dstZone(r);
  } else tally("no tail zone");
}

const files = [...CARRIED.keys()].filter((p) => p.startsWith(PREFIX)).map((p) => p.slice(PREFIX.length));
const zoneFiles = files.filter((f) => f !== "ZoneInfoMap");
for (const id of zoneFiles) {
  const r = new Reader(carriedBytes(CARRIED.get(PREFIX + id)!));
  const kind = r.ub();
  tally(`encoding ${String.fromCharCode(kind)}`);
  if (kind === 70) {
    r.utf();
    millis(r);
    millis(r);
  } else if (kind === 67 || kind === 80) precalculated(r);
  if (r.left() !== 0) tally("bytes left over");
}

const map: [string, string][] = [];
{
  const r = new Reader(carriedBytes(CARRIED.get(PREFIX + "ZoneInfoMap")!));
  const pool: string[] = [];
  for (let i = r.us(); i > 0; i--) pool.push(r.utf());
  for (let i = r.us(); i > 0; i--) map.push([pool[r.us()], pool[r.us()]]);
  assert.equal(r.left(), 0);
}

test("ZoneInfoMap: every zone it names has its file, every file is named, every alias names a zone", () => {
  const zones = map.filter(([a, b]) => a === b).map(([a]) => a);
  assert.equal(map.length, 545);
  assert.equal(zones.length, 406);
  assert.deepEqual([...zones].sort(), [...zoneFiles].sort());
  for (const [a, b] of map) assert.ok(zones.includes(b), `${a} -> ${b}`);
});

test("ZoneInfoMap: no two ids differ only in case, so the case-insensitive TreeMap keeps every id", () => {
  const lower = new Set(map.map(([a]) => a.toLowerCase()));
  assert.equal(lower.size, map.length);
});

test("zone files: the encodings, value forms and recurrences that occur, and those that never do", () => {
  const got = Object.fromEntries([...count].sort(([a], [b]) => (a < b ? -1 : 1)));
  assert.deepEqual(got, {
    "dayOfMonth negative": 211,
    "dayOfMonth positive": 79,
    "dayOfMonth positive, within the month's shortest length": 79,
    "dayOfWeek set": 286,
    "dayOfWeek set, dayOfMonth negative, advance false": 211,
    "dayOfWeek set, dayOfMonth positive, advance true": 75,
    "dayOfWeek zero": 4,
    "dayOfWeek zero, advance false": 4,
    "encoding C": 252,
    "encoding F": 30,
    "encoding P": 124,
    "first transition Long.MIN_VALUE": 376,
    "mode s": 63,
    "mode u": 102,
    "mode w": 125,
    "no tail zone": 231,
    "pool < 256": 376,
    "readMillis tag 0": 23833,
    "readMillis tag 1": 11504,
    "readMillis tag 2": 1546,
    "readMillis tag 3": 376,
    "tail zone": 145,
    "tail zone, last transition after the epoch": 145,
    "transitions > 0": 376,
    "transitions strictly increasing": 376,
  });
});
