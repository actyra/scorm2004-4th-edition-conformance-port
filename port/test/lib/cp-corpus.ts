/**
 * The manifests of the Content Package corpus, in memory: the imsmanifest.xml of the 188 LMS test packages (the zips
 * inside legacy/SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip) and of the mutations of scripts/cp-parse-corpus.ts. The
 * same bytes scripts/cp-parse-golden.ts writeCorpus puts in folders for the Java 8 recordings.
 */
import { readFileSync } from "node:fs";
import { MUTATIONS, MUTATION_BASE } from "../../scripts/cp-parse-corpus.ts";
import { readZipSync } from "../../scripts/lib/zip.ts";

const PACKAGES = new URL("../../../legacy/SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip", import.meta.url);

/**
 * Every file of an input by its path with "/", as writeCorpus lays the folders out: a package's own, or for a mutation
 * MUTATION_BASE's with the mutated manifest. One package's files are kept, for the inputs that share them.
 */
export function corpusFiles(): (id: string) => Map<string, Uint8Array> {
  const zips = new Map(readZipSync(readFileSync(PACKAGES)).map((z) => [/LMSTestPackage_([^/]+)\.zip$/.exec(z.name)?.[1], z.data]));
  const manifests = corpusManifests();
  let last: [string, Map<string, Uint8Array>] | null = null;
  return (id) => {
    const from = zips.has(id) ? id : MUTATION_BASE;
    if (last?.[0] !== from) last = [from, new Map(readZipSync(zips.get(from)!).map((e) => [e.name, e.data]))];
    return new Map([...last[1], ["imsmanifest.xml", manifests.get(id)!]]);
  };
}

/** Each input's manifest by its id, the packages first. */
export function corpusManifests(): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  for (const z of readZipSync(readFileSync(PACKAGES))) {
    const m = /LMSTestPackage_([^/]+)\.zip$/.exec(z.name);
    if (m === null) continue;
    const manifest = readZipSync(z.data).find((e) => e.name === "imsmanifest.xml");
    if (manifest === undefined) throw new Error(`${z.name} has no imsmanifest.xml`);
    out.set(m[1], Buffer.from(manifest.data));
  }
  const base = out.get(MUTATION_BASE)!.toString("latin1");
  for (const m of MUTATIONS) out.set(m.id, Buffer.from(m.apply(base)));
  return out;
}
