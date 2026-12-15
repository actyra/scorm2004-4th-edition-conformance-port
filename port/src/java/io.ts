/**
 * java.io, the parts ADL's translated classes and the Joda slice reach so far.
 *
 * File.separator is "\": the suite runs on Windows (ADL's readme names Windows only), and the oracle
 * recorded the original there (jdk-oracle case "fileSeparator"), as system.ts takes "\r\n" for the line
 * separator. A host that ran the port elsewhere would still see the Windows value, as the suite's
 * behavior was defined and recorded on Windows.
 *
 * Streams: Joda's ZoneInfoProvider reads its zone data through a class loader's getResourceAsStream and
 * wraps the stream in a DataInputStream (docs/design/joda-slice.md section 14). JavaByteInputStream is
 * the resource stream: the carried bytes, read() one at a time or into an array, -1 at the end, as the
 * JDK's jar stream returns them. JavaDataInputStream is java.io.DataInputStream (Java 8), method for
 * method, over any JavaInputStream; jdk-oracle case "dataInput" holds it to the JVM's, byte sequences
 * that end early (EOFException) and malformed modified UTF-8 (UTFDataFormatException) included.
 */
import { registerClass } from "./classes.ts";
import { JavaException, caught, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

const isSlash = (c: string): boolean => c === "\\" || c === "/";
const isLetter = (c: string): boolean => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z");

/**
 * java.io.File: File.separator, and new File(String) with getName(), as Java 8's WinNTFileSystem gives them
 * (the suite runs on Windows; see the header). The constructor normalizes the path: "/" becomes "\", runs
 * of slashes collapse (a leading "\\" of a UNC name is kept), a trailing slash goes (except after a root),
 * and slashes before a drive letter go. getName is the text after the last "\", or after the prefix ("z:",
 * "z:\", "\", "\\") when there is no "\" past it. jdk-oracle case "fileName" holds both to the JVM's.
 */
export class JavaFile {
  static readonly $javaName: string = "java.io.File";
  static readonly separator: string = "\\";
  /** File.separatorChar, a char: carried as its one-character string, as the port carries chars. */
  static readonly separatorChar: string = "\\";
  private readonly path: string;
  private readonly prefixLength: number;

  /** The replay's constructor table (a scenario checks a file ADL's code left: replay log-applet). */
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  /** The replay's method table, the same way: the methods a step may call on a File. */
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "exists()Z": "exists", "isDirectory()Z": "isDirectory", "getAbsolutePath()Ljava/lang/String;": "getAbsolutePath" };
  static new$S(pathname: string | null): JavaFile {
    return new JavaFile(pathname);
  }

  /** new File(String): null throws NullPointerException. */
  constructor(pathname: string | null) {
    if (pathname === null) throwJava("NullPointerException");
    this.path = JavaFile.normalize(pathname);
    this.prefixLength = JavaFile.prefixLengthOf(this.path);
  }

  /** getPath(): the normalized path. The suite's classes reach getName only; jdk-oracle case "filePath" holds the normalization itself. */
  getPath(): string {
    return this.path;
  }

  /** toString(): getPath(), as Java's File.toString() is. */
  toString(): string {
    return this.getPath();
  }

  /** File(String, int): a path already normalized, with its prefix length; nothing is normalized again. */
  private static ofNormalized(path: string, prefixLength: number): JavaFile {
    const f = Object.create(JavaFile.prototype) as { path: string; prefixLength: number };
    f.path = path;
    f.prefixLength = prefixLength;
    return f as unknown as JavaFile;
  }

  /**
   * new File(File parent, String child): a null child is NullPointerException; a null parent gives the
   * normalized child alone; otherwise the normalized child is resolved against the parent's path, or against
   * "\" (getDefaultParent) when that path is empty. jdk-oracle case "fileChild" holds it to the JVM's.
   */
  static new$FS(parent: JavaFile | null, child: string | null): JavaFile {
    if (child === null) throwJava("NullPointerException");
    const c = JavaFile.normalize(child);
    const path = parent === null ? c : JavaFile.resolve(parent.path === "" ? "\\" : parent.path, c);
    return JavaFile.ofNormalized(path, JavaFile.prefixLengthOf(path));
  }

  /**
   * WinNTFileSystem.resolve(String parent, String child) of Java 8u491 (javap -c -p of the class file
   * extracted from its rt.jar): the child appended with one "\" between. A child of two or more characters
   * starting "\\" drops both slashes, one starting "\" drops that one; a child that was nothing but those
   * slashes gives the parent without its trailing "\". A parent's trailing "\" is not doubled. Nothing else is
   * changed: "a" with "\" gives "a\", and a drive alone ("C:") with "b" gives "C:\b". (Later JDKs strip a
   * trailing "\" and keep "C:" drive-relative; Java 8 does neither.) jdk-oracle case "fileChild".
   */
  private static resolve(parent: string, child: string): string {
    const pn = parent.length;
    if (pn === 0) return child;
    const cn = child.length;
    if (cn === 0) return parent;
    let childStart = 0;
    let parentEnd = pn;
    if (cn > 1 && child[0] === "\\") {
      childStart = child[1] === "\\" ? 2 : 1;
      if (cn === childStart) return parent[pn - 1] === "\\" ? parent.substring(0, pn - 1) : parent;
    }
    if (parent[pn - 1] === "\\") parentEnd--;
    const sep = child[childStart] === "\\" ? "" : "\\";
    return parent.substring(0, parentEnd) + sep + child.substring(childStart);
  }

  /**
   * File.isInvalid, as Java 8u491 has it: a NUL in the path. WinNTFileSystem.isInvalid tests more (a ":" past
   * the drive, then java.nio's path parser) only when the system property jdk.io.File.enableADS is "false";
   * unset, as the Test Suite leaves it, it is true and those tests are skipped. So a name ending in a space,
   * or holding "?", is valid here and reaches the host (jdk-oracle cases "fosOpen", "fisOpen").
   */
  isInvalid(): boolean {
    return this.path.indexOf("\u0000") >= 0;
  }

  /** exists(): false for an invalid path, else whether the host's attributes name anything. */
  exists(): boolean {
    if (this.isInvalid()) return false;
    return fileSystem("File.exists").attributes(this.path) !== null;
  }

  /** isDirectory(): false for an invalid path, else whether the host names a folder. */
  isDirectory(): boolean {
    if (this.isInvalid()) return false;
    return fileSystem("File.isDirectory").attributes(this.path) === "directory";
  }

  /** isFile(): false for an invalid path, else whether the host names a file that is no folder. */
  isFile(): boolean {
    if (this.isInvalid()) return false;
    return fileSystem("File.isFile").attributes(this.path) === "file";
  }

  /** length(): 0 for an invalid path, else the size the host gives, a long (0 for a folder or when nothing is there). */
  length(): bigint {
    if (this.isInvalid()) return 0n;
    return BigInt(fileSystem("File.length").size(this.path));
  }

  /** mkdir(): false for an invalid path, else whether the host made the folder. */
  mkdir(): boolean {
    if (this.isInvalid()) return false;
    return fileSystem("File.mkdir").createDirectory(this.path);
  }

  /**
   * mkdirs(), as Java 8 has it: false if the path exists; true if mkdir() makes it; otherwise the canonical
   * path's parent is made (or found to exist) first, then the folder. An IOException from the canonical path
   * gives false.
   */
  mkdirs(): boolean {
    if (this.exists()) return false;
    if (this.mkdir()) return true;
    let canonFile: JavaFile;
    try {
      canonFile = this.getCanonicalFile();
    } catch ($e) {
      caught($e, "IOException");
      return false;
    }
    const parent = canonFile.getParentFile();
    return parent !== null && (parent.mkdirs() || parent.exists()) && canonFile.mkdir();
  }

  /**
   * getCanonicalPath(): an invalid path is IOException "Invalid file path"; otherwise the host resolves the
   * path against its working folder and canonicalizes it (WinNTFileSystem.resolve(File) and canonicalize, both
   * the machine's: user.dir, drive folders, the on-disk spelling of each name).
   */
  getCanonicalPath(): string {
    if (this.isInvalid()) throwJava("IOException", "Invalid file path");
    return fileSystem("File.getCanonicalPath").canonicalize(this.path);
  }

  /** getCanonicalFile(): a File of the canonical path, with that path's own prefix length. */
  getCanonicalFile(): JavaFile {
    const canonPath = this.getCanonicalPath();
    return JavaFile.ofNormalized(canonPath, JavaFile.prefixLengthOf(canonPath));
  }

  /**
   * getParent(): the path up to its last "\\"; at or before the prefix, the prefix itself when something
   * follows it, else null.
   */
  getParent(): string | null {
    const index = this.path.lastIndexOf("\\");
    if (index < this.prefixLength) {
      if (this.prefixLength > 0 && this.path.length > this.prefixLength) return this.path.substring(0, this.prefixLength);
      return null;
    }
    return this.path.substring(0, index);
  }

  /** getParentFile(): a File of getParent(), keeping this one's prefix length; null with no parent. */
  getParentFile(): JavaFile | null {
    const p = this.getParent();
    if (p === null) return null;
    return JavaFile.ofNormalized(p, this.prefixLength);
  }

  /** list(): null for an invalid path, else the host's names for the folder (null: not a folder it can list). */
  list(): string[] | null {
    if (this.isInvalid()) return null;
    return fileSystem("File.list").list(this.path);
  }

  /**
   * listFiles(): list()'s names, each as File(String child, File parent): the name resolved against this path
   * (an empty path gives the name itself), keeping this File's prefix length.
   */
  listFiles(): JavaFile[] | null {
    const ss = this.list();
    if (ss === null) return null;
    return ss.map((name) => JavaFile.ofNormalized(JavaFile.resolve(this.path, name), this.prefixLength));
  }

  getName(): string {
    const index = this.path.lastIndexOf("\\");
    if (index < this.prefixLength) return this.path.substring(this.prefixLength);
    return this.path.substring(index + 1);
  }

  /**
   * isAbsolute(): WinNTFileSystem.isAbsolute, a UNC path (prefix 2 starting "\\") or a drive-absolute one
   * (prefix 3): the paths getAbsolutePath returns unchanged (jdk-oracle case fileAbsolute). No ADL class calls
   * it; JFileChooser.setSelectedFile does (src/java/swing.ts).
   */
  isAbsolute(): boolean {
    return (this.prefixLength === 2 && this.path.charAt(0) === "\\") || this.prefixLength === 3;
  }

  /**
   * getAbsolutePath(): Java 8's WinNTFileSystem.resolve(File), read from rt.jar 1.8.0_491. A UNC path or a
   * drive-absolute path ("C:\\x", prefix 3) is itself. Otherwise the user path is user.dir, normalized, read
   * at each call (Java 8 does not keep it): a relative path is the user path, "\\", the path; a
   * drive-relative one ("\\x", prefix 1) is the user path's drive and the path (the user path itself when it
   * has no drive, a UNC user path); a directory-relative one ("C:x", prefix 2) on the user path's drive, by
   * a case-sensitive startsWith as in Java, is the user path, "\\", the rest. On any other drive Java asks
   * Windows for that drive's working folder (the native getDriveDirectory), which only the machine knows,
   * so the port refuses it. Evidence: jdk-oracle case fileAbsolute.
   */
  getAbsolutePath(): string {
    const path = this.path;
    const pl = this.prefixLength;
    if (pl === 2 && path.charAt(0) === "\\") return path;
    if (pl === 3) return path;
    const userDir = System.getProperty("user.dir");
    if (userDir === null) throw new Error("File.getAbsolutePath: user.dir is not set (a host sets it with setSystemProperty, as the JVM does)");
    const up = JavaFile.normalize(userDir);
    const slashify = (p: string): string => (p !== "" && p.charAt(0) !== "\\" ? "\\" + p : p);
    if (pl === 0) return up + slashify(path);
    const ud = JavaFile.prefixLengthOf(up) === 3 ? up.substring(0, 2) : null;
    if (pl === 1) return ud !== null ? ud + path : up + path;
    if (ud !== null && path.startsWith(ud)) return up + slashify(path.substring(2));
    throw new Error(`File.getAbsolutePath: "${path}" is relative to the working folder of drive ${path.charAt(0)}:, which only the machine knows (getDriveDirectory): not supported by the port`);
  }

  /** WinNTFileSystem.normalize(String). */
  private static normalize(path: string): string {
    const n = path.length;
    let prev = "";
    for (let i = 0; i < n; i++) {
      const c = path[i];
      if (c === "/") return JavaFile.normalizeFrom(path, n, prev === "\\" ? i - 1 : i);
      if (c === "\\" && prev === "\\" && i > 1) return JavaFile.normalizeFrom(path, n, i - 1);
      if (c === ":" && i > 1) return JavaFile.normalizeFrom(path, n, 0);
      prev = c;
    }
    if (prev === "\\") return JavaFile.normalizeFrom(path, n, n - 1);
    return path;
  }

  /** WinNTFileSystem.normalize(String, int, int). */
  private static normalizeFrom(path: string, len: number, offIn: number): string {
    if (len === 0) return path;
    const off = offIn < 3 ? 0 : offIn;
    let src: number;
    let sb = "";
    if (off === 0) {
      // normalizePrefix
      src = 0;
      while (src < len && isSlash(path[src])) src++;
      if (len - src >= 2 && isLetter(path[src]) && path[src + 1] === ":") {
        sb += path[src] + ":";
        src += 2;
      } else {
        src = 0;
        if (len >= 2 && isSlash(path[0]) && isSlash(path[1])) {
          src = 1;
          sb += "\\";
        }
      }
    } else {
      src = off;
      sb += path.substring(0, off);
    }
    while (src < len) {
      const c = path[src++];
      if (isSlash(c)) {
        while (src < len && isSlash(path[src])) src++;
        if (src === len) {
          const sn = sb.length;
          if ((sn === 2 && sb[1] === ":") || sn === 0 || (sn === 1 && isSlash(sb[0]))) sb += "\\";
          break;
        }
        sb += "\\";
      } else {
        sb += c;
      }
    }
    return sb;
  }

  /** WinNTFileSystem.prefixLength(String), on a normalized path. */
  private static prefixLengthOf(path: string): number {
    const n = path.length;
    if (n === 0) return 0;
    const c0 = path[0];
    const c1 = n > 1 ? path[1] : "";
    if (c0 === "\\") return c1 === "\\" ? 2 : 1;
    if (isLetter(c0) && c1 === ":") return n > 2 && path[2] === "\\" ? 3 : 2;
    return 0;
  }
}

/**
 * The host's file system, a host input (translation-conventions.md section 4 "Host inputs"): what a path
 * names, and what Windows answers when a file cannot be opened, belong to the machine. The port keeps the
 * JDK's side: File's normalization and resolution, the invalid-path rule, mkdirs' steps, the exception and
 * its message, the encoder and its buffer. The host answers what Win32 calls answer: a path's attributes,
 * making a folder, a folder's names in the host's order, the canonical path (which also stands for the
 * working folder and Java 8's canonicalization cache), and opening, reading, writing and closing a file.
 */
export interface HostFileSystem {
  /**
   * Opens the file at path (as File normalized it) for writing from its start, creating it or truncating
   * it: a handle, or the reason Windows gives when it cannot ("The system cannot find the path specified",
   * "Access is denied", ...), which FileNotFoundException carries in parentheses after the path.
   */
  openForWrite(path: string): { handle: number } | { reason: string };
  /**
   * Appends bytes at the handle's position. A failure the JVM would meet in FileOutputStream.writeBytes (a
   * full disk, a lost network share) is thrown as a Java IOException with the host's message
   * (throwJava("IOException", ...)); it reaches the caller as on the JVM.
   */
  write(handle: number, bytes: Uint8Array): void;
  /** Releases the handle (one from openForWrite or openForRead); like write, may throw a Java IOException. */
  close(handle: number): void;
  /**
   * What the path names now (GetFileAttributes): "file", "directory", or null when nothing the host can see.
   * The empty path is the working folder, as WinNTFileSystem passes the current directory for it.
   */
  attributes(path: string): "file" | "directory" | null;
  /** The file's size in bytes (GetFileAttributesEx); 0 for a folder, or when nothing the host can see is there. */
  size(path: string): number;
  /** CreateDirectory: whether the folder was made (false: it exists, its parent does not, the name is bad). */
  createDirectory(path: string): boolean;
  /** The folder's entry names, in the order the host lists them; null when the path is not a folder it can list. */
  list(path: string): string[] | null;
  /**
   * File.getCanonicalPath for this path: resolved against the host's working folder and canonicalized ("." and
   * ".." gone, each existing name in its on-disk spelling); may throw a Java IOException.
   */
  canonicalize(path: string): string;
  /**
   * Opens the file at path for reading from its start: a handle, or the reason Windows gives ("The system
   * cannot find the file specified", "Access is denied" for a folder, ...).
   */
  openForRead(path: string): { handle: number } | { reason: string };
  /** Reads up to max (> 0) bytes from the handle's position: fewer at the end, none (empty) past it. */
  read(handle: number, max: number): Uint8Array;
  /** The bytes from the handle's position to the file's end (FileInputStream.available on a file). */
  remaining(handle: number): number;
  /**
   * Opens the file at path for writing at its end, creating it when it is missing (FileOutputStream with
   * append true): a handle, or the reason Windows gives, as openForWrite.
   */
  openForAppend(path: string): { handle: number } | { reason: string };
  /**
   * Creates an empty file at path only when nothing is there (CreateFile with CREATE_NEW, as
   * FileChannel.open(CREATE_NEW, WRITE) asks): "created"; "exists" when a file already has the name; or the
   * reason Windows gives otherwise ("Access is denied" for a folder of that name, "The system cannot find
   * the path specified" for a missing folder, ...).
   */
  createNew(path: string): "created" | "exists" | { reason: string };
  /** DeleteFile (File.delete on a file): whether a file was there and is gone. */
  deleteFile(path: string): boolean;
}

let hostFileSystem: HostFileSystem | null = null;

/** Installs (or with null, removes) the host's file system. With none, opening a file refuses. */
export function setHostFileSystem(fs: HostFileSystem | null): void {
  hostFileSystem = fs;
}

/** The host's file system, or a refusal naming what needed it. */
export function fileSystem(what: string): HostFileSystem {
  if (hostFileSystem === null) throw new Error(`${what} is not supported by the port without a host file system (setHostFileSystem)`);
  return hostFileSystem;
}

/**
 * What FileInputStream(File) and FileOutputStream(File) do before and around the native open, as Java 8
 * does: a null File is NullPointerException; an invalid path (File.isInvalid: a NUL) FileNotFoundException
 * "Invalid file path"; the empty path " (No such file or directory)", the native open's own text; any other
 * refusal "<path> (<the host's reason>)". jdk-oracle cases "fosOpen" and "fisOpen".
 */
function openFile(file: JavaFile | null, what: string, open: (host: HostFileSystem, path: string) => { handle: number } | { reason: string }): { fs: HostFileSystem; handle: number } {
  if (file === null) throwJava("NullPointerException");
  const path = file.getPath();
  if (file.isInvalid()) throwJava("FileNotFoundException", "Invalid file path");
  if (path === "") throwJava("FileNotFoundException", " (No such file or directory)");
  const fs = fileSystem(what);
  const r = open(fs, path);
  if ("reason" in r) throwJava("FileNotFoundException", path + " (" + r.reason + ")");
  return { fs, handle: r.handle };
}

/** java.io.InputStream, as the port's file streams implement it. */
export interface JavaFileReadStream {
  read$B(b: Uint8Array): number;
  close(): void;
}

/**
 * java.io.FileInputStream (Java 8) over the host's file system, the part LogFileGenerator.copy uses:
 * FileInputStream(File), read(byte[]) and close(). The checks before the open are FileOutputStream's
 * (openFile; jdk-oracle case "fisOpen"). read(b) reads into b from its start: an empty array reads 0, even
 * after close (the JVM answers so: jdk-oracle case "fsOps", op readClosed), a closed stream is IOException
 * "Stream Closed", the end is -1, and otherwise the count the host read (fsOps, op read).
 */
export class JavaFileInputStream implements JavaFileReadStream {
  private readonly fs: HostFileSystem;
  private readonly handle: number;
  private closed = false;

  private constructor(fs: HostFileSystem, handle: number) {
    this.fs = fs;
    this.handle = handle;
  }

  /** new FileInputStream(String): new File(name) (null stays null), then FileInputStream(File). */
  static new$S(name: string | null): JavaFileInputStream {
    return JavaFileInputStream.new$File(name === null ? null : new JavaFile(name));
  }

  /** new FileInputStream(File). */
  static new$File(file: JavaFile | null): JavaFileInputStream {
    const { fs, handle } = openFile(file, "FileInputStream", (host, path) => host.openForRead(path));
    return new JavaFileInputStream(fs, handle);
  }

  /** read(): the next byte as 0..255, -1 at the end. */
  read(): number {
    const one = new Uint8Array(1);
    return this.read$B(one) === -1 ? -1 : one[0];
  }

  /** read(byte[]): the count read into b from its start, -1 at the end. */
  read$B(b: Uint8Array): number {
    if (b.length === 0) return 0;
    if (this.closed) throwJava("IOException", "Stream Closed");
    const got = this.fs.read(this.handle, b.length);
    if (got.length === 0) return -1;
    b.set(got, 0);
    return got.length;
  }

  /**
   * read(byte[], int, int), as BufferedInputStream, PushbackInputStream and StreamDecoder call it: up to len bytes at
   * off, -1 at the end. Each has checked the bounds and a count above 0, so Java's checks for those are not reached
   * here; a closed stream is IOException "Stream Closed".
   */
  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    if (this.closed) throwJava("IOException", "Stream Closed");
    const got = this.fs.read(this.handle, len);
    if (got.length === 0) return -1;
    b.set(got, off);
    return got.length;
  }

  /** available(): the bytes left in the file, as Java 8 answers for a file on Windows; called only while open. */
  available(): number {
    return this.fs.remaining(this.handle);
  }

  /** close(): releases the file once; a second close does nothing. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.fs.close(this.handle);
  }
}

/** java.io.OutputStream, as the port's streams implement it. */
export interface JavaOutputStream {
  write$BII(b: Uint8Array, off: number, len: number): void;
  flush(): void;
  close(): void;
}

/**
 * java.io.FileOutputStream (Java 8) over the host's file system. The checks before the open are the JVM's
 * (jdk-oracle case "fosOpen"): a null name throws NullPointerException; a path with a NUL character
 * throws FileNotFoundException "Invalid file path" (File.isInvalid); the empty path " (No such file or
 * directory)", the JVM's own text. Any other failure is "<path> (<the host's reason>)".
 */
export class JavaFileOutputStream implements JavaOutputStream {
  private readonly fs: HostFileSystem;
  private readonly handle: number;
  private closed = false;

  private constructor(fs: HostFileSystem, handle: number) {
    this.fs = fs;
    this.handle = handle;
  }

  /** new FileOutputStream(String): new File(name) (null stays null), then FileOutputStream(File). */
  static new$S(name: string | null): JavaFileOutputStream {
    return JavaFileOutputStream.new$File(name === null ? null : new JavaFile(name));
  }

  /** new FileOutputStream(File). */
  static new$File(file: JavaFile | null): JavaFileOutputStream {
    const { fs, handle } = openFile(file, "FileOutputStream", (host, path) => host.openForWrite(path));
    return new JavaFileOutputStream(fs, handle);
  }

  /**
   * new FileOutputStream(String, boolean append): as new$S, writing at the file's end when append is true
   * (FileHandler opens its log so; jdk-oracle case "logging").
   */
  static new$SZ(name: string | null, append: boolean): JavaFileOutputStream {
    const file = name === null ? null : new JavaFile(name);
    const { fs, handle } = openFile(file, "FileOutputStream", (host, path) => (append ? host.openForAppend(path) : host.openForWrite(path)));
    return new JavaFileOutputStream(fs, handle);
  }

  write$BII(b: Uint8Array, off: number, len: number): void {
    // Java 8's native writeBytes returns at once for a length of 0, before it looks at the descriptor, so an
    // empty write after close() does nothing (jdk cases fosClosed, op "e", and fsOps, op writeClosed). No ADL
    // caller writes 0 bytes: StreamEncoder writes only when it holds bytes, and LogFileGenerator.copy only what
    // read returned.
    if (len === 0) return;
    // After close() the descriptor is gone: Java's native writeBytes throws "Stream Closed" (jdk case
    // fosClosed). close() marks the stream closed before the host's close, so this holds after a close
    // that failed too, as on the JVM, which clears the descriptor before closing the handle.
    if (this.closed) throwJava("IOException", "Stream Closed");
    this.fs.write(this.handle, b.slice(off, off + len));
  }

  /** OutputStream.flush(): nothing; a FileOutputStream keeps no buffer. */
  flush(): void {}

  /** close(): releases the file once; a second close does nothing. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.fs.close(this.handle);
  }
}

/** UTF-16's replacement for a character it cannot encode (a lone surrogate): U+FFFD, big-endian. */
const REPLACEMENT = [0xff, 0xfd];
/** StreamEncoder's byte buffer (DEFAULT_BYTE_BUFFER_SIZE). */
const BYTE_BUFFER_SIZE = 8192;

/**
 * java.io.OutputStreamWriter with the charset "UTF-16", the only one ADL names, as Java 8's StreamEncoder
 * and UTF_16 encoder (sun.nio.cs.UnicodeEncoder) run it. jdk-oracle case "osw" holds each rule to the JVM's
 * bytes after every write, flush and close:
 * - The byte order mark (FE FF) goes out with the first write that has characters to encode, and only then.
 * - Bytes collect in an 8192-byte buffer. The buffer is written to the stream when the next character does
 *   not fit (a buffer left exactly full waits), on flush() and on close().
 * - A high surrogate that ends a write is held until the next write. If that write starts with a low
 *   surrogate the pair is encoded; otherwise the held one, and any other lone surrogate, becomes U+FFFD.
 *   close() encodes a still-held one as U+FFFD; flush() leaves it held.
 * - write() and flush() after close() throw IOException "Stream closed"; a second close() does nothing.
 */
export class JavaOutputStreamWriter {
  private readonly out: JavaOutputStream;
  private isOpen = true;
  private needsMark = true;
  private leftover: string | null = null;
  private buf: number[] = [];

  private constructor(out: JavaOutputStream) {
    this.out = out;
  }

  /** new OutputStreamWriter(OutputStream, String). */
  static new$OS(out: JavaOutputStream | null, charsetName: string | null): JavaOutputStreamWriter {
    if (out === null) throwJava("NullPointerException"); // Writer(Object lock)
    if (charsetName === null) throwJava("NullPointerException", "charsetName");
    if (charsetName !== "UTF-16") throw new Error(`OutputStreamWriter charset ${charsetName} is not supported by the port: ADL names only UTF-16`);
    return new JavaOutputStreamWriter(out);
  }

  /** Writer.write(String). */
  write$S(str: string | null): void {
    if (str === null) throwJava("NullPointerException");
    this.ensureOpen();
    if (str.length === 0) return;
    let at = 0;
    if (this.leftover !== null) at = this.flushLeftover(str, 0, false);
    const rest = str.substring(at);
    const used = this.encode(rest, false);
    if (used < rest.length) this.leftover = rest[used];
  }

  flush(): void {
    this.ensureOpen();
    if (this.buf.length > 0) this.writeBytes();
    this.out.flush();
  }

  close(): void {
    if (!this.isOpen) return;
    try {
      this.flushLeftover(null, 0, true);
      if (this.buf.length > 0) this.writeBytes();
      this.out.close();
    } catch (e) {
      // StreamEncoder.implClose resets the encoder when an IOException ends the close, and the writer stays
      // open. Over a FileOutputStream the reset is not observable: that stream marked itself closed before
      // its failed close, so the next flush fails with "Stream Closed" (jdk case fosClosed).
      if (e instanceof JavaException && e.isA("IOException")) this.needsMark = true;
      throw e;
    }
    this.isOpen = false;
  }

  private ensureOpen(): void {
    if (!this.isOpen) throwJava("IOException", "Stream closed");
  }

  private writeBytes(): void {
    const bytes = Uint8Array.from(this.buf);
    this.buf = [];
    this.out.write$BII(bytes, 0, bytes.length);
  }

  /** Puts one character's bytes, writing the buffer first when they do not fit. */
  private put(bytes: number[]): void {
    if (this.buf.length + bytes.length > BYTE_BUFFER_SIZE) this.writeBytes();
    for (const b of bytes) this.buf.push(b);
  }

  /**
   * The encoder over s: returns how many characters it took. With endOfInput false a final high surrogate
   * is not taken (it may start a pair the next write ends); with endOfInput true it becomes U+FFFD.
   */
  private encode(s: string, endOfInput: boolean): number {
    if (s.length === 0) return 0;
    if (this.needsMark) {
      this.put([0xfe, 0xff]);
      this.needsMark = false;
    }
    let i = 0;
    while (i < s.length) {
      const c = s.charCodeAt(i);
      if (c < 0xd800 || c > 0xdfff) {
        this.put([c >> 8, c & 0xff]);
        i++;
      } else if (c <= 0xdbff && i + 1 === s.length) {
        if (!endOfInput) return i;
        this.put(REPLACEMENT);
        i++;
      } else if (c <= 0xdbff) {
        const d = s.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          this.put([c >> 8, c & 0xff, d >> 8, d & 0xff]);
          i += 2;
        } else {
          this.put(REPLACEMENT);
          i++;
        }
      } else {
        this.put(REPLACEMENT);
        i++;
      }
    }
    return i;
  }

  /**
   * StreamEncoder.flushLeftoverChar: the held character and the next one of s (from index at) encoded
   * together; a high surrogate left at their end is held again and the step repeats with the next
   * character. Returns the index in s after the characters it took.
   */
  private flushLeftover(s: string | null, at: number, endOfInput: boolean): number {
    if (this.leftover === null && !endOfInput) return at;
    let l = this.leftover ?? "";
    let next = at;
    if (s !== null && next < s.length) {
      l += s[next];
      next++;
    }
    const used = this.encode(l, endOfInput);
    if (used < l.length) {
      this.leftover = l[used];
      if (s !== null && next < s.length) return this.flushLeftover(s, next, endOfInput);
      return next;
    }
    this.leftover = null;
    return next;
  }
}

/** java.io.InputStream, as the port's streams implement it. */
export interface JavaInputStream {
  /** The next byte, 0..255, or -1 at the end of the stream. */
  read(): number;
  /**
   * Up to len bytes into b at off; the number read, or -1 at the end of the stream (len > 0). A byte[] is an
   * Int8Array where the code reads its bytes as Java does, signed (Xerces's readers), and a Uint8Array in the
   * port's own shims.
   */
  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number;
  close(): void;
  /** skip(long), where the Java class overrides InputStream's; absent, javaInputStreamSkip runs InputStream's own. */
  skip?(n: bigint): bigint;
}

/**
 * System.arraycopy between byte[]s, as arraycopyChars (chars.ts) between char[]s: NullPointerException for a
 * null array, ArrayIndexOutOfBoundsException (Java 8 gives no message) for a range outside either array or a
 * negative length. A copy between a Uint8Array and an Int8Array keeps the bytes.
 */
export function arraycopyBytes(src: Uint8Array | Int8Array | null, srcPos: number, dst: Uint8Array | Int8Array | null, dstPos: number, length: number): void {
  if (src === null || dst === null) throwJava("NullPointerException");
  if (srcPos < 0 || dstPos < 0 || length < 0 || srcPos + length > src.length || dstPos + length > dst.length) {
    throwJava("ArrayIndexOutOfBoundsException");
  }
  // TypedArray.set converts each value as the target stores it, so -1 lands as 255 in a Uint8Array and back.
  dst.set(src.subarray(srcPos, srcPos + length), dstPos);
}

/** Java 8's InputStream.MAX_SKIP_BUFFER_SIZE. */
const MAX_SKIP_BUFFER_SIZE = 2048n;

/**
 * in.skip(n) as a virtual call: the stream's own skip when its Java class overrides InputStream's (the port's
 * streams that do refuse it), otherwise java.io.InputStream.skip(long) as Java 8 has it: nothing for n <= 0,
 * else reads into a buffer of min(2048, n) bytes, read(buf, 0, min(size, remaining)) until n are read or a read
 * gives -1, and the count read. Evidence: replay xerces-entity-manager.test.ts (RewindableInputStream.skip over
 * the inputStream double, which overrides no skip on either side, so the oracle runs Java's own).
 */
export function javaInputStreamSkip(s: JavaInputStream, n: bigint): bigint {
  if (s.skip !== undefined) return s.skip(n);
  if (n <= 0n) return 0n;
  const size = n < MAX_SKIP_BUFFER_SIZE ? n : MAX_SKIP_BUFFER_SIZE;
  const skipBuffer = new Int8Array(Number(size));
  let remaining = n;
  while (remaining > 0n) {
    const nr = s.read$BII(skipBuffer, 0, Number(size < remaining ? size : remaining));
    if (nr < 0) break;
    remaining -= BigInt(nr);
  }
  return n - remaining;
}

/**
 * in.available() as a virtual call, for a stream typed InputStream: every stream the port gives such a caller
 * models it (InputStreamReader.ts JavaAvailableInputStream); one that does not is refused, since its Java class
 * may override InputStream's 0.
 */
export function javaInputStreamAvailable(s: JavaInputStream): number {
  const available = (s as { available?: () => number }).available;
  if (available === undefined) throw new Error("InputStream.available: not modeled for this stream");
  return available.call(s);
}

/**
 * java.io.Reader, the superclass of Xerces's readers: read(char[], int, int) and close(), the two Xerces's
 * scanners call. The other read overloads would be read$C and read$CharBuffer, and read() the bare name
 * (scripts/ts-names.ts).
 */
export abstract class JavaReader {
  static readonly $javaName: string = "java.io.Reader";
  abstract read$CII(cbuf: Uint16Array | null, off: number, len: number): number;
  abstract close(): void;
}

/** A stream over bytes held in memory: a carried jar resource as getResourceAsStream gives it. */
export class JavaByteInputStream implements JavaInputStream {
  private readonly buf: Uint8Array;
  private pos = 0;

  constructor(buf: Uint8Array) {
    this.buf = buf;
  }

  read(): number {
    return this.pos < this.buf.length ? this.buf[this.pos++] : -1;
  }

  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    if (this.pos >= this.buf.length) return -1;
    const n = Math.min(len, this.buf.length - this.pos);
    b.set(this.buf.subarray(this.pos, this.pos + n), off);
    this.pos += n;
    return n;
  }

  /** Closing a jar entry's stream releases it; the bytes stay unread. Nothing reads after a close. */
  close(): void {}

  /**
   * skip(long): A jar entry's stream overrides InputStream's, and the port does not model it. No translated path reaches it:
   * XMLEntityManager's RewindableInputStream passes skip on to its stream only when it holds no read-ahead byte,
   * and its one caller, startEntity, skips 3 bytes just after reading ahead 4 (javaInputStreamSkip).
   */
  skip(_n: bigint): bigint {
    throw new Error("A jar entry's stream.skip is not modeled: no translated path reaches it");
  }
}

/** java.io.DataInputStream (Java 8): big-endian reads over a stream, and modified UTF-8 strings. */
export class JavaDataInputStream {
  private readonly in: JavaInputStream;

  private constructor(input: JavaInputStream) {
    this.in = input;
  }

  /** new DataInputStream(in). */
  static new$O(input: JavaInputStream): JavaDataInputStream {
    return new JavaDataInputStream(input);
  }

  /** readFully(b, off, len): reads until len bytes arrive, EOFException if the stream ends first. */
  private readFully(b: Uint8Array, off: number, len: number): void {
    let n = 0;
    while (n < len) {
      const count = this.in.read$BII(b, off + n, len - n);
      if (count < 0) throwJava("EOFException");
      n += count;
    }
  }

  readBoolean(): boolean {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return ch !== 0;
  }

  readByte(): number {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return (ch << 24) >> 24;
  }

  readUnsignedByte(): number {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return ch;
  }

  readUnsignedShort(): number {
    const ch1 = this.in.read();
    const ch2 = this.in.read();
    if ((ch1 | ch2) < 0) throwJava("EOFException");
    return (ch1 << 8) + ch2;
  }

  readInt(): number {
    const ch1 = this.in.read();
    const ch2 = this.in.read();
    const ch3 = this.in.read();
    const ch4 = this.in.read();
    if ((ch1 | ch2 | ch3 | ch4) < 0) throwJava("EOFException");
    return ((ch1 << 24) + (ch2 << 16) + (ch3 << 8) + ch4) | 0;
  }

  readLong(): bigint {
    const b = new Uint8Array(8);
    this.readFully(b, 0, 8);
    let v = 0n;
    for (let i = 0; i < 8; i++) v = (v << 8n) | BigInt(b[i]);
    return BigInt.asIntN(64, v);
  }

  /** DataInputStream.readUTF(DataInput) of Java 8: a two-byte length, then modified UTF-8. */
  readUTF(): string {
    return this.readUTFBody(this.readUnsignedShort());
  }

  /**
   * utflen bytes of modified UTF-8, decoded: readUTF's body after its two-byte length, and the body of a
   * serialization stream's TC_LONGSTRING after its eight-byte length (ObjectInputStream.readLongUTF).
   */
  readUTFBody(utflen: number): string {
    const bytearr = new Uint8Array(utflen);
    this.readFully(bytearr, 0, utflen);
    let out = "";
    let count = 0;
    while (count < utflen) {
      const c = bytearr[count];
      if (c > 127) break;
      count++;
      out += String.fromCharCode(c);
    }
    while (count < utflen) {
      const c = bytearr[count];
      switch (c >> 4) {
        case 0: case 1: case 2: case 3: case 4: case 5: case 6: case 7:
          count++;
          out += String.fromCharCode(c);
          break;
        case 12: case 13: {
          count += 2;
          if (count > utflen) throwJava("UTFDataFormatException", "malformed input: partial character at end");
          const char2 = bytearr[count - 1];
          if ((char2 & 0xc0) !== 0x80) throwJava("UTFDataFormatException", "malformed input around byte " + count);
          out += String.fromCharCode(((c & 0x1f) << 6) | (char2 & 0x3f));
          break;
        }
        case 14: {
          count += 3;
          if (count > utflen) throwJava("UTFDataFormatException", "malformed input: partial character at end");
          const char2 = bytearr[count - 2];
          const char3 = bytearr[count - 1];
          if ((char2 & 0xc0) !== 0x80 || (char3 & 0xc0) !== 0x80) throwJava("UTFDataFormatException", "malformed input around byte " + (count - 1));
          out += String.fromCharCode(((c & 0x0f) << 12) | ((char2 & 0x3f) << 6) | (char3 & 0x3f));
          break;
        }
        default:
          throwJava("UTFDataFormatException", "malformed input around byte " + count);
      }
    }
    return out;
  }

  close(): void {
    this.in.close();
  }
}

/**
 * java.io.Writer, as a type only: Joda's DateTimeFormatterBuilder$Fraction.printTo(StringBuffer, Writer,
 * long, Chronology) and DateTimeFormatterBuilder.printUnknownString(Writer, int) take one, and call write(int)
 * (`write$I`) and write(String) (`write$S`) on it. The slice reaches them only with a null Writer (the
 * printTo(Writer, ...) overloads that would pass a real one are not reached), so no Writer is ever made and a
 * call on the null reference is the NullPointerException Java throws.
 */
export interface JavaWriter {
  write$I(c: number): void;
  write$S(s: string | null): void;
}

registerClass(JavaFile);
