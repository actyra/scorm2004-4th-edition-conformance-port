/**
 * The log view (docs/design/page-host.md, "The log view"): what IE showed when a log file of the disk was
 * opened. The service worker loads it as site/port/log-view.js (scripts/build-port-bundle.ts) and calls
 * renderLog for each .xml file it serves from the disk.
 *
 * A log names its stylesheet in an xml-stylesheet instruction (href "util/LogMessageTranslater...xsl", the
 * copy LogFileGenerator.copyRequiredFiles put in the log's folder). renderLog reads that file from the disk
 * as well, runs it (./xslt.ts), and answers the HTML. It answers null, and the worker serves the file as it
 * is, when the log or the stylesheet is not valid in its encoding (decodeXml), is not well-formed (a log still being
 * written, or one the original wrote with an unescaped "&"), names no stylesheet of the disk, or uses what
 * ./xslt.ts does not support.
 */
import { type XRoot, XmlError, parseXml } from "./xml.ts";
import { Unsupported, compileStylesheet, serializeHtml, transform } from "./xslt.ts";

/** Reads a file of the disk by its site path ("disk/C/..."): its bytes, or null where there is none. */
export type ReadDisk = (sitePath: string) => Promise<Uint8Array | null>;

/**
 * The text of an XML file and the encoding it was read in, detected as XML 1.0 Appendix F does: a UTF-16 byte
 * order mark (the suite's log writers write OutputStreamWriter "UTF-16": FE FF, then big-endian units), a
 * UTF-8 one, or none, which is UTF-8. Null when the bytes are not valid in that encoding (MSXML refused a log
 * of cp1252 bytes with "An invalid character was found in text content").
 */
export function decodeXml(bytes: Uint8Array): { text: string; encoding: "UTF-8" | "UTF-16" } | null {
  let label = "utf-8";
  let start = 0;
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    label = "utf-16be";
    start = 2;
  } else if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    label = "utf-16le";
    start = 2;
  } else if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    start = 3;
  }
  try {
    const text = new TextDecoder(label, { fatal: true, ignoreBOM: true }).decode(bytes.subarray(start));
    return { text, encoding: label === "utf-8" ? "UTF-8" : "UTF-16" };
  } catch {
    return null;
  }
}

function parse(bytes: Uint8Array): XRoot | null {
  const decoded = decodeXml(bytes);
  if (decoded === null) return null;
  try {
    return parseXml(decoded.text, decoded.encoding);
  } catch (e) {
    if (e instanceof XmlError) return null;
    throw e;
  }
}

/**
 * The href of a document's xml-stylesheet instruction for XSLT (in the prolog, type text/xsl or text/xml),
 * or null. Pseudo-attributes are read as the xml-stylesheet recommendation writes them.
 */
export function stylesheetHref(doc: XRoot): string | null {
  for (const c of doc.children) {
    if (c.kind === "element") break;
    if (c.kind !== "pi" || c.target !== "xml-stylesheet") continue;
    const attrs = new Map<string, string>();
    for (const m of c.data.matchAll(/([A-Za-z_][-.\w]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs.set(m[1], m[2] ?? m[3]);
    const type = (attrs.get("type") ?? "").toLowerCase();
    if ((type === "text/xsl" || type === "text/xml") && attrs.has("href")) return attrs.get("href")!;
  }
  return null;
}

/** The site path an href in a file at sitePath names, or null when it is not a file of the disk. */
export function resolveOnDisk(sitePath: string, href: string): string | null {
  let url: URL;
  try {
    url = new URL(href, "http://disk.invalid/" + sitePath);
  } catch {
    return null;
  }
  if (url.origin !== "http://disk.invalid") return null;
  const path = url.pathname.slice(1);
  return path.startsWith("disk/") ? path : null;
}

/** The HTML IE showed for a log file of the disk, or null to serve the file as it is. */
export async function renderLog(bytes: Uint8Array, sitePath: string, read: ReadDisk): Promise<string | null> {
  const doc = parse(bytes);
  if (doc === null) return null;
  const href = stylesheetHref(doc);
  if (href === null) return null;
  const at = resolveOnDisk(sitePath, href);
  if (at === null) return null;
  const xslBytes = await read(at);
  if (xslBytes === null) return null;
  const xsl = parse(xslBytes);
  if (xsl === null) return null;
  try {
    const sheet = compileStylesheet(xsl);
    if (sheet.method !== "html") return null;
    return serializeHtml(transform(sheet, doc));
  } catch (e) {
    if (e instanceof Unsupported) return null;
    throw e;
  }
}
