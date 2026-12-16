/**
 * java.net.URL, as XMLEntityManager.startEntity uses it: new URL(String) of an expanded system ID, then
 * openStream(). Java 8's code, decompiled from the oracle's rt.jar 1.8.0_491 (java/net/URL,
 * java/net/URLStreamHandler, sun/net/www/protocol/file/Handler and FileURLConnection, sun/net/www/ParseUtil,
 * java/io/BufferedInputStream):
 *
 * - URL(String): leading and trailing chars up to ' ' are trimmed and a "url:" prefix skipped; the protocol is
 *   the text before the first ':' that comes before any '/', lowercased, when it is a letter and then letters,
 *   digits, '.', '+' or '-'. No protocol is MalformedURLException "no protocol: <spec>"; one Java 8 has no
 *   handler for is "unknown protocol: <protocol>". A '#' starts the ref. URLStreamHandler.parseURL then takes
 *   the query after the first '?', the authority after "//" (userInfo before a single '@', the port after
 *   ':', parsed as Integer.parseInt does), and the path. Any exception it throws becomes a
 *   MalformedURLException with that exception's message. The file handler first turns every '\' into '/'.
 * - openStream() for file: the file part (path and query) is percent-decoded as ParseUtil.decode does (each run
 *   of %XX escapes as strict UTF-8: a malformed run is IllegalArgumentException "Error decoding percent encoded
 *   characters", an escape whose two chars are no int in radix 16 IllegalArgumentException with no message, and
 *   one cut short by the end of the text the StringIndexOutOfBoundsException its substring throws, which
 *   nothing turns into a MalformedURLException); '/' becomes '\' and '|' ':'; with no host (or "localhost" or
 *   "~") that names a File, and FileURLConnection opens it as new BufferedInputStream(new
 *   FileInputStream(file.toString())), so a missing file is FileInputStream's FileNotFoundException.
 *
 * - openStream() for an http: or https: URL with no host ("http:a", "http:///a") never reaches the network: the proxy
 *   lookup before it (sun.net.spi.DefaultProxySelector.select) throws IllegalArgumentException "protocol = http host =
 *   null".
 *
 * Refused with a plain Error, which no Java catch takes: an authority with an IPv6 host ("[" ...), which needs
 * Java's IPAddressUtil; the jar: and mailto: protocols, whose handlers parse on their own; openStream for any
 * other protocol or host but file: (the network); a file: URL with a host (a UNC share, then FTP), or with none whose path
 * names a share ("file:////server/share", Java's FileInputStream then reads the network); one whose path is not
 * absolute (Java opens it in the process's working folder, which only the machine knows); and a folder, for
 * which Java gives a listing of its names.
 *
 * Evidence: jdk-oracle cases "url" and "parseDecode"; oracle/scenarios/jdk-url-stream.ts, recorded on Java 8 and
 * replayed by test/jdk-url-stream.test.ts; http: with no host in oracle/scenarios/adl-dom-parser.ts.
 */
import { registerClass } from "./classes.ts";
import { javaEqualsIgnoreCase, javaGetType, javaRegionMatches, javaToLowerCase } from "./casing.ts";
import { JavaFile, JavaFileInputStream } from "./io.ts";
import type { JavaAvailableInputStream } from "./InputStreamReader.ts";
import { JavaFtpURLConnection, JavaHttpURLConnection, type JavaURLConnection } from "./net/URLConnection.ts";
import { JavaException, isJava, javaSubstring, parseJavaInt, parseJavaIntRadix, throwJava } from "./runtime.ts";

/** The protocols Java 8's rt.jar has a handler for (sun.net.www.protocol.<name>.Handler). */
const HANDLERS: ReadonlySet<string> = new Set(["file", "ftp", "http", "https", "jar", "mailto", "netdoc"]);

/** Character.isLetter(char): types 1 to 5. */
function isLetter(c: number): boolean {
  const t = javaGetType(c);
  return t >= 1 && t <= 5;
}

/** URL.isValidProtocol. */
function isValidProtocol(protocol: string): boolean {
  if (protocol.length < 1) return false;
  if (!isLetter(protocol.charCodeAt(0))) return false;
  for (let i = 1; i < protocol.length; i++) {
    const c = protocol.charCodeAt(i);
    if (isLetter(c) || javaGetType(c) === 9 || c === 0x2e || c === 0x2b || c === 0x2d) continue;
    return false;
  }
  return true;
}

const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/** sun.net.www.ParseUtil.decode(String). */
export function javaParseUtilDecode(s: string): string {
  const n = s.length;
  if (n === 0 || s.indexOf("%") < 0) return s;
  let out = "";
  let c = s.charAt(0);
  let i = 0;
  while (i < n) {
    if (c !== "%") {
      out += c;
      if (++i >= n) break;
      c = s.charAt(i);
      continue;
    }
    const bytes: number[] = [];
    do {
      // ParseUtil.unescape: (byte) Integer.parseInt(s.substring(i + 1, i + 3), 16); only its NumberFormatException
      // is caught.
      const hex = javaSubstring(s, i + 1, i + 3);
      let b: number;
      try {
        b = parseJavaIntRadix(hex, 16);
      } catch (e) {
        if (isJava(e, "NumberFormatException")) throwJava("IllegalArgumentException");
        throw e;
      }
      bytes.push(b & 0xff);
    } while ((i += 3) < n && (c = s.charAt(i)) === "%");
    let text: string;
    try {
      text = UTF8.decode(new Uint8Array(bytes));
    } catch {
      throwJava("IllegalArgumentException", "Error decoding percent encoded characters");
    }
    out += text;
  }
  return out;
}

export class JavaURL {
  static readonly $javaName: string = "java.net.URL";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "openStream()Ljava/io/InputStream;": "openStream" };

  private protocol: string | null = null;
  private host: string | null = null;
  private port = -1;
  private file: string | null = null;
  private query: string | null = null;
  private authority: string | null = null;
  private path: string | null = null;
  private userInfo: string | null = null;
  private ref: string | null = null;

  private constructor() {}

  /** new URL(String): URL(null, spec, null). */
  static new$S(spec: string | null): JavaURL {
    // A null spec fails at spec.length() inside the constructor's try, whose catch makes any exception but a
    // MalformedURLException one with that exception's message, here none.
    if (spec === null) throwJava("MalformedURLException");
    const u = new JavaURL();
    try {
      u.parse(spec);
    } catch (e) {
      if (isJava(e, "MalformedURLException") || !(e instanceof JavaException)) throw e;
      throwJava("MalformedURLException", e.getMessage());
    }
    return u;
  }

  /** URL(URL, String, URLStreamHandler) with no context URL and no handler. */
  private parse(spec: string): void {
    let limit = spec.length;
    while (limit > 0 && spec.charCodeAt(limit - 1) <= 0x20) limit--;
    let start = 0;
    while (start < limit && spec.charCodeAt(start) <= 0x20) start++;
    if (javaRegionMatches(spec, true, start, "url:", 0, 4)) start += 4;
    const aRef = start < spec.length && spec.charAt(start) === "#";
    let newProtocol: string | null = null;
    for (let i = start; !aRef && i < limit; i++) {
      const c = spec.charAt(i);
      if (c === "/") break;
      if (c !== ":") continue;
      const s = javaToLowerCase(spec.substring(start, i));
      if (isValidProtocol(s)) {
        newProtocol = s;
        start = i + 1;
      }
      break;
    }
    this.protocol = newProtocol;
    if (newProtocol === null) throwJava("MalformedURLException", "no protocol: " + spec);
    if (!HANDLERS.has(newProtocol)) throwJava("MalformedURLException", "unknown protocol: " + newProtocol);
    if (newProtocol === "jar" || newProtocol === "mailto") throw new Error(`URL: the ${newProtocol}: protocol is not supported by the port`);
    const i = spec.indexOf("#", start);
    if (i >= 0) {
      this.ref = spec.substring(i + 1, limit);
      limit = i;
    }
    // The file handler's parseURL: File.separatorChar ('\') becomes '/', then URLStreamHandler.parseURL.
    this.parseURL(newProtocol === "file" ? spec.replaceAll("\\", "/") : spec, start, limit);
  }

  /**
   * URLStreamHandler.parseURL with no context: the path starts null, so its two branches that merge a relative
   * path into the context's (and the "." and ".." clean-up after them) are left out, as is the one for a spec
   * that is only a query, which needs a path from a context.
   */
  private parseURL(spec: string, start: number, limit: number): void {
    let authority: string | null = null;
    let userInfo: string | null = null;
    let host: string | null = null;
    let port = -1;
    let path: string | null = null;
    let query: string | null = null;
    if (start < limit) {
      const queryStart = spec.indexOf("?");
      if (queryStart !== -1 && queryStart < limit) {
        query = spec.substring(queryStart + 1, limit);
        limit = queryStart;
        spec = spec.substring(0, queryStart);
      }
    }
    const isUNCName = start <= limit - 4 && spec.startsWith("////", start);
    if (!isUNCName && start <= limit - 2 && spec.startsWith("//", start)) {
      start += 2;
      let i = spec.indexOf("/", start);
      if (i < 0 || i > limit) {
        i = spec.indexOf("?", start);
        if (i < 0 || i > limit) i = limit;
      }
      host = authority = spec.substring(start, i);
      let ind = authority.indexOf("@");
      if (ind !== -1) {
        if (ind !== authority.lastIndexOf("@")) {
          userInfo = null;
          host = null;
        } else {
          userInfo = authority.substring(0, ind);
          host = authority.substring(ind + 1);
        }
      }
      if (host !== null) {
        if (host.length > 0 && host.charAt(0) === "[") throw new Error(`URL: the IPv6 host in ${authority} is not supported by the port`);
        ind = host.indexOf(":");
        port = -1;
        if (ind >= 0) {
          if (host.length > ind + 1) port = parseJavaInt(host.substring(ind + 1));
          host = host.substring(0, ind);
        }
      } else {
        host = "";
      }
      if (port < -1) throwJava("IllegalArgumentException", "Invalid port number :" + port);
      start = i;
      if (authority.length > 0) path = "";
    }
    if (host === null) host = "";
    if (start < limit) {
      path = spec.charAt(start) === "/" ? spec.substring(start, limit) : (authority !== null ? "/" : "") + spec.substring(start, limit);
    }
    if (path === null) path = "";
    // URL.set(protocol, host, port, authority, userInfo, path, query, ref).
    this.host = host;
    this.port = port;
    this.file = query === null ? path : path + "?" + query;
    this.userInfo = userInfo;
    this.path = path;
    this.query = query;
    this.authority = authority;
  }

  getProtocol(): string | null {
    return this.protocol;
  }
  getAuthority(): string | null {
    return this.authority;
  }
  getUserInfo(): string | null {
    return this.userInfo;
  }
  getHost(): string | null {
    return this.host;
  }
  getPort(): number {
    return this.port;
  }
  getPath(): string | null {
    return this.path;
  }
  getQuery(): string | null {
    return this.query;
  }
  getRef(): string | null {
    return this.ref;
  }
  getFile(): string | null {
    return this.file;
  }

  /** toString(): URLStreamHandler.toExternalForm (the path is never null once the URL is made). */
  toString(): string {
    const authority = this.authority;
    let s = this.protocol + ":";
    if (authority !== null && authority.length !== 0) s += "//" + authority;
    s += this.path;
    if (this.query !== null) s += "?" + this.query;
    if (this.ref !== null) s += "#" + this.ref;
    return s;
  }

  /** openConnection(), for http:, https: and ftp: (net/URLConnection.ts): it connects to nothing yet. */
  openConnection(): JavaURLConnection {
    if (this.protocol === "http" || this.protocol === "https") return new JavaHttpURLConnection(this);
    if (this.protocol === "ftp") return new JavaFtpURLConnection();
    throw new Error(`URL.openConnection: the ${this.protocol}: protocol is not supported by the port`);
  }

  /** openStream(): openConnection().getInputStream(), for file: only (header). */
  openStream(): JavaBufferedInputStream {
    if ((this.protocol === "http" || this.protocol === "https") && (this.authority === null || this.authority === "")) {
      throwJava("IllegalArgumentException", `protocol = ${this.protocol} host = null`);
    }
    if (this.protocol !== "file") throw new Error(`URL.openStream: the ${this.protocol}: protocol is not supported by the port`);
    const host = this.host;
    let path = javaParseUtilDecode(this.file as string);
    path = path.replaceAll("/", "\\").replaceAll("|", ":");
    if (!(host === null || host === "" || javaEqualsIgnoreCase(host, "localhost") || host === "~")) {
      throw new Error(`URL.openStream: a file: URL with the host ${host} (a UNC share, then FTP) is not supported by the port`);
    }
    const file = new JavaFile(path);
    if (file.getPath().startsWith("\\\\")) throw new Error(`URL.openStream: the UNC path ${file.getPath()} (a network share) is not supported by the port`);
    if (!file.isAbsolute()) throw new Error(`URL.openStream: the file: path ${file.getPath()} is relative to the working folder, which only the machine knows: not supported by the port`);
    // FileURLConnection.connect.
    const filename = file.toString();
    if (file.isDirectory()) throw new Error(`URL.openStream: the folder ${filename}, which Java lists, is not supported by the port`);
    return new JavaBufferedInputStream(JavaFileInputStream.new$S(filename));
  }
}

/**
 * java.io.BufferedInputStream over a FileInputStream, as FileURLConnection makes it: an 8192-byte buffer. It is
 * never marked (no translated caller marks it), so markpos stays -1 and fill() always starts the buffer over.
 * Two of Java's arms are left out because a file under it cannot reach them: read(byte[], int, int) reads on
 * only while the file's available() is above 0, so a later read1 always gives bytes and its "n == 0 ? nread :
 * n" is always nread; and available() caps n + avail at Integer.MAX_VALUE, which a file's bytes never reach.
 */
export class JavaBufferedInputStream implements JavaAvailableInputStream {
  static readonly $javaName: string = "java.io.BufferedInputStream";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "read()I": "read", "read([BII)I": "read$BII", "available()I": "available", "close()V": "close" };

  private buf: Int8Array | null = new Int8Array(8192);
  private in: JavaFileInputStream | null;
  private count = 0;
  private pos = 0;

  constructor(input: JavaFileInputStream) {
    this.in = input;
  }

  /**
   * skip(long): BufferedInputStream overrides InputStream's, and the port does not model it. No translated path reaches it:
   * XMLEntityManager's RewindableInputStream passes skip on to its stream only when it holds no read-ahead byte,
   * and its one caller, startEntity, skips 3 bytes just after reading ahead 4 (javaInputStreamSkip).
   */
  skip(_n: bigint): bigint {
    throw new Error("BufferedInputStream.skip is not modeled: no translated path reaches it");
  }

  private getInIfOpen(): JavaFileInputStream {
    if (this.in === null) throwJava("IOException", "Stream closed");
    return this.in;
  }

  private getBufIfOpen(): Int8Array {
    if (this.buf === null) throwJava("IOException", "Stream closed");
    return this.buf;
  }

  private fill(): void {
    const buffer = this.getBufIfOpen();
    this.pos = 0;
    this.count = 0;
    const n = this.getInIfOpen().read$BII(buffer, 0, buffer.length);
    if (n > 0) this.count = n;
  }

  read(): number {
    if (this.pos >= this.count) {
      this.fill();
      if (this.pos >= this.count) return -1;
    }
    return this.getBufIfOpen()[this.pos++] & 0xff;
  }

  private read1(b: Uint8Array | Int8Array, off: number, len: number): number {
    let avail = this.count - this.pos;
    if (avail <= 0) {
      // A request as large as the buffer goes to the stream itself, past the buffer.
      if (len >= this.getBufIfOpen().length) return this.getInIfOpen().read$BII(b, off, len);
      this.fill();
      avail = this.count - this.pos;
      if (avail <= 0) return -1;
    }
    const cnt = avail < len ? avail : len;
    b.set(this.getBufIfOpen().subarray(this.pos, this.pos + cnt), off);
    this.pos += cnt;
    return cnt;
  }

  read$BII(b: Uint8Array | Int8Array | null, off: number, len: number): number {
    this.getBufIfOpen();
    if (b === null) throwJava("NullPointerException");
    if ((off | len | (off + len) | (b.length - (off + len))) < 0) throwJava("IndexOutOfBoundsException");
    if (len === 0) return 0;
    let n = 0;
    for (;;) {
      const nread = this.read1(b, off + n, len - n);
      if (nread <= 0) return nread;
      n += nread;
      if (n >= len) return n;
      if ((this.in as JavaFileInputStream).available() <= 0) return n;
    }
  }

  available(): number {
    const n = this.count - this.pos;
    return n + this.getInIfOpen().available();
  }

  close(): void {
    if (this.buf === null) return;
    this.buf = null;
    const input = this.in;
    this.in = null;
    (input as JavaFileInputStream).close();
  }
}

registerClass(JavaURL);
registerClass(JavaBufferedInputStream);
