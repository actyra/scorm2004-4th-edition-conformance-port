/**
 * Machine-specific text in oracle records, replaced by placeholders so a golden file is the same on every
 * machine and the TypeScript replay (which runs with a different home and clock) can be compared to it.
 * The replay output goes through this same function; nothing else is ever rewritten.
 *
 *   ${HOME} - the test home (SCORM4ED_TS10ST_HOME), in native, forward-slash and file-URL spellings
 *   ${TS}   - LogFileGenerator's "yyyy-MM-dd_kk.mm.ssS" stamp (S is unpadded milliseconds: 1-3 digits)
 * The stamp format itself is covered by direct tests of the port's date formatting, not through here.
 */
const STAMP = /\d{4}-\d{2}-\d{2}_\d{2}\.\d{2}\.\d{3,5}/g;

export function normalizeText(s: string, home: string): string {
  const native = home.replace(/\//g, "\\");
  const forward = home.replace(/\\/g, "/");
  return s.split(native).join("${HOME}").split(forward).join("${HOME}").replace(STAMP, "${TS}");
}

export function normalizeRecord<T>(value: T, home: string): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return normalizeText(v, home);
    if (Array.isArray(v)) return v.map(walk);
    if (v !== null && typeof v === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[normalizeText(k, home)] = walk(x);
      return o;
    }
    return v;
  };
  return walk(value) as T;
}
