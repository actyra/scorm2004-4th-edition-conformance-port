/**
 * The InputSource ADL's FileHandler makes of a manifest, from its bytes: FileHandler is not translated yet, so
 * inputSource stands in for it in the tests that parse the Content Package corpus (test/cp-sax-parse.test.ts,
 * test/cp-dom-parse.test.ts).
 */
import { JavaInputStreamReader } from "../../src/java/InputStreamReader.ts";
import { JavaByteInputStream } from "../../src/java/io.ts";
import { JavaInputSource } from "../../src/java/sax.ts";
import { JavaStringReader } from "../../src/java/StringReader.ts";

/** A FileInputStream over the file's bytes, with available() as Java's: the bytes left, which decide a Reader's chunks. */
class FileBytes extends JavaByteInputStream {
  private left: number;
  constructor(bytes: Uint8Array) {
    super(bytes);
    this.left = bytes.length;
  }
  override read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    const n = super.read$BII(b, off, len);
    if (n > 0) this.left -= n;
    return n;
  }
  available(): number {
    return this.left;
  }
}

const BOMS: readonly [number[], string][] = [[[0xef, 0xbb, 0xbf], "UTF-8"], [[0xfe, 0xff], "UTF-16BE"], [[0xff, 0xfe], "UTF-16LE"]];
/**
 * ADL's FileHandler.setupFileSource: null for a file of one byte or none; with a byte order mark, the decoded text
 * with its lines run together (readLine, append); else a FileReader, in the recording JVM's charset (Cp1252).
 */
export function inputSource(bytes: Buffer): JavaInputSource | null {
  if (bytes.length <= 1) return null;
  const source = JavaInputSource.new$();
  const bom = BOMS.find(([mark]) => mark.every((b, i) => bytes[i] === b));
  if (bom === undefined) {
    source.setCharacterStream(JavaInputStreamReader.new$OS(new FileBytes(bytes), "Cp1252"));
  } else {
    const decoded = new TextDecoder(bom[1].toLowerCase()).decode(bytes.subarray(bom[0].length));
    source.setCharacterStream(JavaStringReader.new$S(decoded.replace(/\r\n|\r|\n/g, "")));
    source.setEncoding(bom[1]);
  }
  return source;
}
