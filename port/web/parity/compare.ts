/**
 * Compares the two sides' recordings of a flow (web/parity/run.ts): every step's screenshot, the text and the
 * fields of every window and frame, the dialogs, the answers a SCO got and the files the suite wrote. Nothing is
 * rounded: both sides run in one Chrome, with one clock. One thing is left out: the order of the names a _children
 * call answers, which ADL's Children.java shuffles anew, at random, every time it is asked.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import type { Run, Step } from "./drive.ts";

export interface StepResult {
  id: string;
  title: string;
  action: string;
  original: Step | null;
  port: Step | null;
  /** Pixels that differ, of how many; -1 when the images' sizes differ or one is missing. */
  pixels: number;
  ofPixels: number;
  textSame: boolean;
  dialogsSame: boolean;
}
export interface Comparison {
  same: boolean;
  compared: string;
  differences: string[];
  steps: StepResult[];
  answers: { total: number; same: number; original: Run["answers"]; port: Run["answers"] };
  files: { path: string; original: number | null; port: number | null; same: boolean }[];
}

/** A PNG's pixels, as Chrome writes one: 8 bits a channel, RGB or RGBA, not interlaced. */
function pixels(file: string): { w: number; h: number; n: number; data: Uint8Array } {
  const b = readFileSync(file);
  const w = b.readUInt32BE(16);
  const h = b.readUInt32BE(20);
  const n = b[25] === 6 ? 4 : 3;
  if (b[24] !== 8 || (b[25] !== 2 && b[25] !== 6) || b[28] !== 0) throw new Error(`${file}: not a PNG this reads`);
  const parts: Buffer[] = [];
  for (let at = 8; at < b.length; ) {
    const len = b.readUInt32BE(at);
    if (b.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(b.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const line = w * n;
  const out = new Uint8Array(line * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const v = raw[y * (line + 1) + 1 + x];
      const left = x >= n ? out[y * line + x - n] : 0;
      const up = y > 0 ? out[(y - 1) * line + x] : 0;
      const upLeft = x >= n && y > 0 ? out[(y - 1) * line + x - n] : 0;
      let add = 0;
      if (filter === 1) add = left;
      else if (filter === 2) add = up;
      else if (filter === 3) add = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const [a, c, d] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - upLeft)];
        add = a <= c && a <= d ? left : c <= d ? up : upLeft;
      }
      out[y * line + x] = (v + add) & 255;
    }
  }
  return { w, h, n, data: out };
}

/** How many pixels of two PNG files differ, and of how many; -1 when their sizes differ. */
export function pixelDifference(a: string, b: string): [number, number] {
  const p = pixels(a);
  const q = pixels(b);
  if (p.w !== q.w || p.h !== q.h || p.n !== q.n) return [-1, p.w * p.h];
  let count = 0;
  for (let i = 0; i < p.data.length; i += p.n) {
    for (let k = 0; k < p.n; k++) {
      if (p.data[i + k] !== q.data[i + k]) {
        count++;
        break;
      }
    }
  }
  return [count, p.w * p.h];
}

/** Where two values first differ, for a person: the two texts around that place. */
function firstDifference(a: unknown, b: unknown): string {
  const [x, y] = [JSON.stringify(a), JSON.stringify(b)];
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  const from = Math.max(0, i - 30);
  return `original ...${x.slice(from, i + 60)}... port ...${y.slice(from, i + 60)}...`;
}

/** Puts the names of a _children in order wherever a text holds them: `names`, the lists the original gave, in order. */
function unshuffle(text: string, names: Set<string>): string {
  return text.replace(/[a-z_]+(?:,[a-z_]+)+/g, (list) => {
    const sorted = list.split(",").sort().join(",");
    return names.has(sorted) ? sorted : list;
  });
}

export function compare(originalDir: string, portDir: string): Comparison {
  const load = (dir: string): Run => JSON.parse(readFileSync(join(dir, "run.json"), "utf8")) as Run;
  const names = new Set(load(originalDir).answers.filter(([call]) => /_children$/.test(call[1] ?? "")).map(([, answer]) => answer.split(",").sort().join(",")));
  const inOrder = (run: Run): Run => {
    const r = JSON.parse(unshuffle(JSON.stringify(run), names)) as Run;
    for (const path of Object.keys(run.files)) {
      // The suite writes its logs in Java's UTF-16, high byte first; any other file's bytes stand as they are.
      const bytes = Buffer.from(run.files[path], "base64");
      if (bytes[0] === 0xfe && bytes[1] === 0xff) r.files[path] = Buffer.from(unshuffle(bytes.swap16().toString("utf16le"), names), "utf16le").swap16().toString("base64");
      else r.files[path] = run.files[path];
    }
    return r;
  };
  const o = inOrder(load(originalDir));
  const p = inOrder(load(portDir));
  const differences: string[] = [];
  const steps: StepResult[] = [];
  const ids = [...new Set([...o.steps, ...p.steps].map((s) => s.id))];
  for (const id of ids) {
    const a = o.steps.find((s) => s.id === id) ?? null;
    const b = p.steps.find((s) => s.id === id) ?? null;
    const any = (a ?? b)!;
    const r: StepResult = { id, title: any.title, action: any.action, original: a, port: b, pixels: -1, ofPixels: 0, textSame: false, dialogsSame: false };
    steps.push(r);
    if (a === null || b === null) {
      differences.push(`${id}: only the ${a === null ? "port" : "original"} got here`);
      continue;
    }
    r.textSame = JSON.stringify(a.windows) === JSON.stringify(b.windows);
    r.dialogsSame = JSON.stringify(a.dialogs) === JSON.stringify(b.dialogs);
    if (existsSync(join(originalDir, a.image)) && existsSync(join(portDir, b.image))) [r.pixels, r.ofPixels] = pixelDifference(join(originalDir, a.image), join(portDir, b.image));
    if (!r.textSame) differences.push(`${id}: text or fields: ${firstDifference(a.windows, b.windows)}`);
    if (!r.dialogsSame) differences.push(`${id}: dialogs: ${firstDifference(a.dialogs, b.dialogs)}`);
    if (r.pixels !== 0) differences.push(`${id}: ${r.pixels < 0 ? "images of different sizes" : `${r.pixels} of ${r.ofPixels} pixels`}`);
  }
  const total = Math.max(o.answers.length, p.answers.length);
  let same = 0;
  for (let i = 0; i < total; i++) {
    if (JSON.stringify(o.answers[i]) === JSON.stringify(p.answers[i])) same++;
    else differences.push(`SCO call ${i + 1}: ${firstDifference(o.answers[i] ?? null, p.answers[i] ?? null)}`);
  }
  const files = [...new Set([...Object.keys(o.files), ...Object.keys(p.files)])].sort().map((path) => ({
    path,
    original: path in o.files ? Buffer.from(o.files[path], "base64").length : null,
    port: path in p.files ? Buffer.from(p.files[path], "base64").length : null,
    same: o.files[path] === p.files[path],
  }));
  for (const f of files) if (!f.same) differences.push(`file ${f.path}: original ${f.original ?? "none"}, port ${f.port ?? "none"} bytes`);
  if (JSON.stringify(o.errors) !== JSON.stringify(p.errors)) differences.push(`page errors: ${firstDifference(o.errors, p.errors)}`);
  return { same: differences.length === 0, compared: `${steps.length} screens, ${total} SCO calls, ${files.length} files`, differences, steps, answers: { total, same, original: o.answers, port: p.answers }, files };
}
