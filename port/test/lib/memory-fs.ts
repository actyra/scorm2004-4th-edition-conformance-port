/**
 * An in-memory host file system (src/java/io.ts HostFileSystem) for the replays and test/jdk-shim.test.ts.
 *
 * It answers as Windows (NTFS) did for what the oracle recorded (jdk-oracle cases "fosOpen", "fisOpen" and
 * "fsOps", and the call scenarios' files under ${FILES}), and refuses, with an Error, any shape it was not
 * recorded for rather than guess:
 * - Paths arrive as File normalized them. A path starts at a root: a drive ("C:\..."), a UNC share
 *   ("\\server\share\..."), or a placeholder standing for a folder whose real name belongs to the machine
 *   ("${FILES}", "${T}"). Any other path is relative to the working folder, the root "${CWD}" unless given.
 *   "." and ".." are resolved by name, as Win32 does before it looks at the disk; ".." at a root stays there.
 *   Drive-relative ("C:x") and root-relative ("\x") paths are refused, as are names ending in "." or " "
 *   (Win32 trims those), names outside printable ASCII, and lower-case drive letters.
 * - Names match without regard to ASCII case and keep the case they were made with, so a path is spelled
 *   with each existing name as made (spell: the canonical path and the files map). fsOps: after mkdir "Sub",
 *   mkdirs "SUB\x\y" makes "Sub\x\y", and the canonical path of "sub\X\new.txt" is "Sub\x\new.txt".
 * - A listing is in NTFS's order: names compared code unit by code unit after upcasing a-z, so "_u" follows
 *   "c.TXT" and "10.txt" precedes "9.txt" (fsOps).
 * - Opening fails with Windows' reasons: a name Windows forbids (below): "The filename, directory name, or
 *   volume label syntax is incorrect"; a UNC server it does not know: "The network path was not found";
 *   a folder: "Access is denied"; a missing folder on the way: "The system cannot find the path specified";
 *   a missing file, for reading: "The system cannot find the file specified".
 * - Names Windows forbids (holding < > : " | ? *, a ":" counted past the drive) answer as fsOps recorded them
 *   on NTFS, wherever the name sits: nothing exists or lists there, no folder is made, and an open fails with
 *   the syntax reason above, unless a folder before that name is missing: then the open fails as any open
 *   below a missing folder does ("The system cannot find the path specified"; fsOps "q\r?s\t.txt" and
 *   "u\v?w.txt", q and u missing), for every one of the characters but a ":" in a name before the last, which
 *   fails with the syntax reason wherever it sits. The canonical path is the path as given (existing names
 *   spelled as made), except that a ":" or "|" in a name before the last fails with an IOException of that
 *   same reason, and a "?" or "*" anywhere with IOException "Invalid argument". No record holds that last
 *   exception: its message is not repeatable on the JVM (oracle/probes/wildcard-canonical-probe.js), so fsOps
 *   has no canonical op for those two characters, and File.mkdirs, the one route ADL has there, discards it.
 *   Refused: a ":" in the last name of an open, or where the name before the colon exists (an NTFS alternate
 *   data stream: fsOps wrote "w:x.txt" and made a file "w"), and a forbidden name in a path that also holds
 *   "." or "..".
 * - The empty path names nothing (fsOps: exists("") is false on Java 8); every other use of it is refused.
 * Each open handle reads or writes from where it last did, as a Windows handle does. Opening an existing file
 * for writing empties it and keeps its name as made (fsOps: "F.txt" rewritten as "f.TXT" stays "F.txt").
 */
import type { HostFileSystem } from "../../src/java/io.ts";
import { throwJava } from "../../src/java/runtime.ts";

/** The characters Windows forbids in a name (a ":" counted past the drive). */
const FORBIDDEN = /[<>:"|?*]/;
/** Of those, the wildcards. */
const WILDCARDS = /[?*]/;
const SYNTAX = "The filename, directory name, or volume label syntax is incorrect";

/** One file or folder: its name as made, where it is (as first named), and a file's bytes. */
type Entry = { name: string; abs: Abs; kind: "directory" } | { name: string; abs: Abs; kind: "file"; bytes: Uint8Array };
/** A path made absolute: its root's text and the names after it, "." and ".." resolved. */
type Abs = { root: string; names: string[] };

/** NTFS's comparison for ASCII names: upcase a-z, then compare code units. */
const upcase = (s: string): string => s.replace(/[a-z]/g, (c) => c.toUpperCase());

export class MemoryFileSystem implements HostFileSystem {
  private readonly entries = new Map<string, Entry>();
  private readonly handles = new Map<number, { key: string; pos: number }>();
  private readonly cwd: string;
  private nextHandle = 1;
  private locked: string | null = null;

  /**
   * dirs: the folders that exist (each with its parents), as normalized paths; cwd: the working folder that
   * relative paths start from (it exists).
   */
  constructor(dirs: string[] = [], cwd = "${CWD}") {
    this.cwd = cwd;
    for (const d of [cwd, ...dirs]) {
      const a = this.abs(d);
      for (let i = 0; i <= a.names.length; i++) {
        const sub = { root: a.root, names: a.names.slice(0, i) };
        const key = MemoryFileSystem.key(sub);
        if (!this.entries.has(key)) this.entries.set(key, { name: i === 0 ? a.root : a.names[i - 1], abs: sub, kind: "directory" });
      }
    }
  }

  /** The folders' paths, spelled as on disk, in no particular order. */
  get dirs(): string[] {
    const out: string[] = [];
    for (const e of this.entries.values()) if (e.kind === "directory") out.push(this.spell(e.abs));
    return out;
  }

  /** The files' bytes by path, spelled as on disk (each name as its file or folder was made). */
  get files(): Map<string, Uint8Array> {
    const out = new Map<string, Uint8Array>();
    for (const e of this.entries.values()) if (e.kind === "file") out.set(this.spell(e.abs), e.bytes);
    return out;
  }

  /** The path of the file or folder at path, spelled as on disk (each name as it was made), or null when none is there. */
  spelled(path: string): string | null {
    const e = this.entries.get(MemoryFileSystem.key(this.abs(path)));
    return e === undefined ? null : this.spell(e.abs);
  }

  attributes(path: string): "file" | "directory" | null {
    if (path === "") return null;
    // No Windows name holds a control character (required-files.ts, "metadata: a name that is a line break", and a tab).
    if (/[\x01-\x1f]/.test(path)) return null;
    // ".." before a name Windows forbids: nothing is there (jdk-oracle:fsOps, the case with "s", "..").
    if (/\\\.\.\\/.test(path) && this.abs(path).names.some((n) => FORBIDDEN.test(n)) && this.forbidden(this.spell(this.abs(path))) !== null) return null;
    if (this.forbidden(path) !== null) return null;
    this.refuseUnrecorded(path, "attributes");
    const a = this.abs(path);
    if (a.names.length === 0 && this.isDriveRoot(a.root)) return "directory";
    return this.entries.get(MemoryFileSystem.key(a))?.kind ?? null;
  }

  size(path: string): number {
    if (this.attributes(path) !== "file") return 0;
    const e = this.entries.get(MemoryFileSystem.key(this.abs(path)));
    return e?.kind === "file" ? e.bytes.length : 0;
  }

  createDirectory(path: string): boolean {
    if (this.forbidden(path) !== null) return false;
    this.refuseUnrecorded(path, "createDirectory");
    const a = this.abs(path);
    if (a.names.length === 0 || this.entries.has(MemoryFileSystem.key(a))) return false;
    const parent = this.parentOf(a);
    if (parent === null || parent.kind !== "directory") return false;
    const key = MemoryFileSystem.key(a);
    this.entries.set(key, { name: a.names[a.names.length - 1], abs: a, kind: "directory" });
    return true;
  }

  list(path: string): string[] | null {
    if (this.forbidden(path) !== null) return null;
    this.refuseUnrecorded(path, "list");
    const a = this.abs(path);
    const key = MemoryFileSystem.key(a);
    const e = this.entries.get(key);
    if (e === undefined) {
      if (a.names.length === 0 && this.isDriveRoot(a.root)) throw new Error(`MemoryFileSystem: the listing of an unrecorded drive root: ${path}`);
      return null;
    }
    if (e.kind !== "directory") return null;
    const names: string[] = [];
    for (const [k, c] of this.entries) {
      if (k.startsWith(key + "\\") && k.indexOf("\\", key.length + 1) < 0) names.push(c.name);
    }
    return names.sort((x, y) => {
      const ux = upcase(x);
      const uy = upcase(y);
      return ux < uy ? -1 : ux > uy ? 1 : 0;
    });
  }

  canonicalize(path: string): string {
    if (/^[a-z]:/.test(path)) throw new Error(`MemoryFileSystem: a lower-case drive letter is not a recorded shape: ${path}`);
    const bad = this.forbidden(path);
    if (bad !== null) {
      if (bad.wildcard) throwJava("IOException", "Invalid argument");
      if (bad.beforeLast) throwJava("IOException", SYNTAX);
      return this.spell(this.abs(path));
    }
    this.refuseUnrecorded(path, "canonicalize");
    const a = this.abs(path);
    const out = this.spell(a);
    return a.names.length === 0 && this.isDriveRoot(a.root) ? out + "\\" : out;
  }

  /** The path spelled as on disk: each existing name as it was made, the rest as given. */
  private spell(a: Abs): string {
    let out = a.root;
    for (let i = 0; i < a.names.length; i++) {
      const e = this.entries.get(MemoryFileSystem.key({ root: a.root, names: a.names.slice(0, i + 1) }));
      out += "\\" + (e === undefined ? a.names[i] : e.name);
    }
    return out;
  }

  openForWrite(path: string): { handle: number } | { reason: string } {
    const refused = this.openRefusal(path);
    if (refused !== null) return { reason: refused };
    const a = this.abs(path);
    const key = MemoryFileSystem.key(a);
    const e = this.entries.get(key);
    if (e?.kind === "directory" || a.names.length === 0) return { reason: "Access is denied" };
    const parent = this.parentOf(a);
    if (parent === null) return { reason: "The system cannot find the path specified" };
    if (parent.kind !== "directory") throw new Error(`MemoryFileSystem: a file used as a folder is not a recorded shape: ${path}`);
    this.entries.set(key, { name: e?.name ?? a.names[a.names.length - 1], abs: a, kind: "file", bytes: new Uint8Array(0) });
    return { handle: this.newHandle(key) };
  }

  openForAppend(path: string): { handle: number } | { reason: string } {
    const a = this.abs(path);
    const before = this.entries.get(MemoryFileSystem.key(a));
    const kept = before?.kind === "file" ? before.bytes : null;
    const r = this.openForWrite(path);
    if ("reason" in r || kept === null) return r;
    const e = this.entries.get(MemoryFileSystem.key(a));
    if (e?.kind === "file") e.bytes = kept;
    this.handles.get(r.handle)!.pos = kept.length;
    return r;
  }

  createNew(path: string): "created" | "exists" | { reason: string } {
    const refused = this.openRefusal(path);
    if (refused !== null) return { reason: refused };
    const a = this.abs(path);
    // CREATE_NEW over a folder is ERROR_ACCESS_DENIED on Windows, not ERROR_FILE_EXISTS (jdk-oracle case
    // "logging": a folder at a FileHandler's lock path).
    if (a.names.length === 0 || this.entries.get(MemoryFileSystem.key(a))?.kind === "directory") return { reason: "Access is denied" };
    if (this.entries.has(MemoryFileSystem.key(a))) return "exists";
    const r = this.openForWrite(path);
    if ("reason" in r) return r;
    this.close(r.handle);
    return "created";
  }

  deleteFile(path: string): boolean {
    if (this.forbidden(path) !== null) return false;
    const key = MemoryFileSystem.key(this.abs(path));
    if (this.entries.get(key)?.kind !== "file") return false;
    for (const h of this.handles.values()) if (h.key === key) throw new Error(`MemoryFileSystem: deleting an open file is not a recorded shape: ${path}`);
    this.entries.delete(key);
    return true;
  }

  openForRead(path: string): { handle: number } | { reason: string } {
    const refused = this.openRefusal(path);
    if (refused !== null) return { reason: refused };
    const a = this.abs(path);
    const key = MemoryFileSystem.key(a);
    const e = this.entries.get(key);
    if (e?.kind === "directory" || a.names.length === 0) return { reason: "Access is denied" };
    const parent = this.parentOf(a);
    if (parent === null) return { reason: "The system cannot find the path specified" };
    if (parent.kind !== "directory") throw new Error(`MemoryFileSystem: a file used as a folder is not a recorded shape: ${path}`);
    if (e === undefined) return { reason: "The system cannot find the file specified" };
    if (key === this.locked) return { reason: "The process cannot access the file because it is being used by another process" };
    return { handle: this.newHandle(key) };
  }

  /** The file another program holds open, sharing no reading (oracle/call-oracle.js "locked"), or null for none. */
  lockReads(path: string | null): void {
    this.locked = path === null ? null : MemoryFileSystem.key(this.abs(path));
    if (this.locked !== null && this.entries.get(this.locked)?.kind !== "file") throw new Error(`MemoryFileSystem: no file to lock at ${path}`);
  }

  read(handle: number, max: number): Uint8Array {
    const h = this.handles.get(handle);
    if (h === undefined) throw new Error(`MemoryFileSystem: read on a closed handle ${handle}`);
    const e = this.entries.get(h.key);
    if (e?.kind !== "file") throw new Error(`MemoryFileSystem: handle ${handle} names no file`);
    const got = e.bytes.slice(h.pos, h.pos + max);
    h.pos += got.length;
    return got;
  }

  remaining(handle: number): number {
    const h = this.handles.get(handle);
    if (h === undefined) throw new Error(`MemoryFileSystem: remaining on a closed handle ${handle}`);
    const e = this.entries.get(h.key);
    if (e?.kind !== "file") throw new Error(`MemoryFileSystem: handle ${handle} names no file`);
    return e.bytes.length - h.pos;
  }

  write(handle: number, bytes: Uint8Array): void {
    const h = this.handles.get(handle);
    if (h === undefined) throw new Error(`MemoryFileSystem: write on a closed handle ${handle}`);
    const e = this.entries.get(h.key);
    if (e?.kind !== "file") throw new Error(`MemoryFileSystem: handle ${handle} names no file`);
    const next = new Uint8Array(Math.max(e.bytes.length, h.pos + bytes.length));
    next.set(e.bytes, 0);
    next.set(bytes, h.pos);
    e.bytes = next;
    h.pos += bytes.length;
  }

  close(handle: number): void {
    if (!this.handles.delete(handle)) throw new Error(`MemoryFileSystem: close of an unknown handle ${handle}`);
  }

  private newHandle(key: string): number {
    const handle = this.nextHandle++;
    this.handles.set(handle, { key, pos: 0 });
    return handle;
  }

  /** The reasons Windows gives before it looks for the file: a name it forbids, an unknown UNC server. */
  private openRefusal(path: string): string | null {
    const bad = this.forbidden(path);
    if (bad !== null) {
      if (bad.lastColon) throw new Error(`MemoryFileSystem: an NTFS alternate data stream is not modeled: ${JSON.stringify(path)}`);
      if (!bad.colonBeforeLast && this.missingBeforeForbidden(path)) return "The system cannot find the path specified";
      return SYNTAX;
    }
    if (path.startsWith("\\\\") && !this.knowsServer(path)) return "The network path was not found";
    return null;
  }

  /**
   * null when no name in the path holds a character Windows forbids (the header); otherwise whether one is a
   * wildcard, whether a ":" or "|" sits in a name before the last, whether a ":" does, and whether the last
   * name holds a ":".
   * Refuses the shapes fsOps did not record: "." or ".." in the path, and a ":" in the last name where the
   * name before the colon exists.
   */
  private forbidden(path: string): { wildcard: boolean; beforeLast: boolean; colonBeforeLast: boolean; lastColon: boolean } | null {
    const body = /^[A-Za-z]:/.test(path) ? path.substring(2) : path;
    if (!FORBIDDEN.test(body)) return null;
    const names = body.split("\\");
    if (names.includes(".") || names.includes("..")) throw new Error(`MemoryFileSystem: a forbidden name with "." or ".." is not a recorded shape: ${JSON.stringify(path)}`);
    const last = names[names.length - 1];
    const lastColon = last.includes(":");
    if (lastColon) {
      const stem = last.substring(0, last.indexOf(":"));
      const base = path.substring(0, path.length - last.length) + stem;
      if (stem === "" || this.forbidden(base) !== null || this.entries.has(MemoryFileSystem.key(this.abs(base)))) {
        throw new Error(`MemoryFileSystem: a ":" in the last name where the name before it exists (an NTFS alternate data stream) is not a recorded shape: ${JSON.stringify(path)}`);
      }
    }
    const before = names.slice(0, -1);
    return { wildcard: WILDCARDS.test(body), beforeLast: before.some((n) => /[:|]/.test(n)), colonBeforeLast: before.some((n) => n.includes(":")), lastColon };
  }

  /**
   * Whether a folder before the first name holding a character Windows forbids is missing (the header). A file
   * standing there as a folder was not recorded.
   */
  private missingBeforeForbidden(path: string): boolean {
    const a = this.abs(path);
    const first = a.names.findIndex((n) => FORBIDDEN.test(n));
    for (let i = 1; i <= first; i++) {
      const e = this.entries.get(MemoryFileSystem.key({ root: a.root, names: a.names.slice(0, i) }));
      if (e === undefined) return true;
      if (e.kind !== "directory") throw new Error(`MemoryFileSystem: a file used as a folder is not a recorded shape: ${path}`);
    }
    return false;
  }

  /** Unknown servers outside an open: the oracle recorded no answer for them. */
  private refuseUnrecorded(path: string, what: string): void {
    if (path === "" || this.openRefusal(path) !== null) throw new Error(`MemoryFileSystem: ${what} of ${JSON.stringify(path)} is not a recorded shape`);
  }

  private knowsServer(path: string): boolean {
    const server = upcase(path.slice(2).split("\\")[0]);
    return [...this.entries.values()].some((e) => upcase(e.abs.root).startsWith("\\\\" + server + "\\"));
  }

  private isDriveRoot(root: string): boolean {
    return /^[A-Z]:$/.test(root);
  }

  /** The parent folder's entry (a drive root stands as one), or null when it does not exist. */
  private parentOf(a: Abs): Entry | null {
    const p = { root: a.root, names: a.names.slice(0, -1) };
    if (p.names.length === 0 && this.isDriveRoot(p.root)) return { name: p.root, abs: p, kind: "directory" };
    return this.entries.get(MemoryFileSystem.key(p)) ?? null;
  }

  /** The path made absolute (see the header), or an Error for a shape that was not recorded. */
  private abs(path: string): Abs {
    if (/[^\x20-\x7e]/.test(path)) throw new Error(`MemoryFileSystem: a name outside printable ASCII is not a recorded shape: ${JSON.stringify(path)}`);
    let root: string;
    let rest: string;
    const drive = /^([A-Za-z]:)(\\|$)/.exec(path);
    const unc = /^\\\\[^\\]+\\[^\\]+/.exec(path);
    const placeholder = /^\$\{[A-Z_]+\}/.exec(path);
    if (drive !== null) {
      if (drive[2] === "") throw new Error(`MemoryFileSystem: a drive-relative path is not a recorded shape: ${path}`);
      root = drive[1];
      rest = path.substring(3);
    } else if (unc !== null) {
      root = unc[0];
      rest = path.substring(root.length + 1);
    } else if (placeholder !== null) {
      root = placeholder[0];
      if (path.length > root.length && path[root.length] !== "\\") throw new Error(`MemoryFileSystem: a placeholder must stand alone: ${path}`);
      rest = path.substring(root.length + 1);
    } else if (path.startsWith("\\") || /^[A-Za-z]:/.test(path)) {
      throw new Error(`MemoryFileSystem: a drive- or root-relative path is not a recorded shape: ${path}`);
    } else {
      const c = this.abs(this.cwd);
      return MemoryFileSystem.resolveNames(c.root, [...c.names, ...path.split("\\")], path);
    }
    return MemoryFileSystem.resolveNames(root, rest === "" ? [] : rest.split("\\"), path);
  }

  private static resolveNames(root: string, parts: string[], path: string): Abs {
    const names: string[] = [];
    // Win32 drops the spaces and dots at the end of a path's last name; a last name of spaces alone is its folder
    // (oracle/scenarios/required-files.ts, "metadata: a blank name" and "metadata: text after an element within").
    const last = parts.length - 1;
    if (last >= 0 && /^ +$|[^. ][. ]+$/.test(parts[last])) parts = [...parts.slice(0, last), parts[last].replace(/[. ]+$/, "")];
    for (const n of parts) {
      if (n === "" || n === ".") continue;
      if (n === "..") names.pop();
      else if (/[. ]$/.test(n)) throw new Error(`MemoryFileSystem: a name ending in "." or " " is not a recorded shape: ${path}`);
      else names.push(n);
    }
    return { root, names };
  }

  private static key(a: Abs): string {
    return upcase(MemoryFileSystem.text(a));
  }

  private static text(a: Abs): string {
    return a.root + a.names.map((n) => "\\" + n).join("");
  }
}
