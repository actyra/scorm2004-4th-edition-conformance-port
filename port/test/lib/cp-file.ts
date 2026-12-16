/** A manifest of the Content Package corpus on the host's disk, for the tests that give ADL's classes its path. */
import { JavaFile, JavaFileOutputStream, setHostFileSystem } from "../../src/java/io.ts";
import { MemoryFileSystem } from "./memory-fs.ts";

/** The folder the inputs' own folders are in; the goldens write it "{corpus}". */
export const CORPUS = "C:\\corpus";

/** The folder or file name of a golden's record, with the corpus folder in place of "{corpus}". */
export const corpusPath = (recorded: string): string => recorded.replace("{corpus}", () => CORPUS);

/** Makes a new disk holding one input's whole folder: its files by path with "/" (test/lib/cp-corpus.ts corpusFiles). */
export function seedPackage(id: string, files: ReadonlyMap<string, Uint8Array>): void {
  const folder = `${CORPUS}\\${id}`;
  const paths = [...files.keys()].map((f) => `${folder}\\${f.replace(/\//g, "\\")}`);
  setHostFileSystem(new MemoryFileSystem([folder, ...paths.map((p) => p.slice(0, p.lastIndexOf("\\")))]));
  let i = 0;
  for (const bytes of files.values()) {
    const w = JavaFileOutputStream.new$File(new JavaFile(paths[i++]));
    w.write$BII(bytes, 0, bytes.length);
    w.close();
  }
}

/** Makes a new disk holding one input's folder with its imsmanifest.xml, as scripts/cp-parse-golden.ts writeCorpus lays it out; the manifest's path. */
export function seedManifest(id: string, bytes: Uint8Array): string {
  const folder = `${CORPUS}\\${id}`;
  setHostFileSystem(new MemoryFileSystem([CORPUS, folder]));
  const path = folder + "\\imsmanifest.xml";
  const w = JavaFileOutputStream.new$File(new JavaFile(path));
  w.write$BII(bytes, 0, bytes.length);
  w.close();
  return path;
}
