/**
 * Machine-specific text in oracle records, replaced by placeholders so a golden file is the same on every
 * machine and the TypeScript replay (which runs with a different home) can be compared to it.
 * The replay output goes through this same function; nothing else is ever rewritten.
 *
 *   ${HOME} - the test home (SCORM4ED_TS10ST_HOME), in native, forward-slash and file-URL spellings
 *
 * Time is not rewritten. Until 0.44.0 LogFileGenerator's "yyyy-MM-dd_kk.mm.ssS" stamp was replaced by
 * ${TS} (no committed golden held one). The oracle's clock is now a pinned host input (oracle/agent/
 * ClockAgent.java), so a stamp is the same on every recording and the replay must produce it exactly.
 */
export function normalizeText(s: string, home: string): string {
  const native = home.replace(/\//g, "\\");
  const forward = home.replace(/\\/g, "/");
  return s.split(native).join("${HOME}").split(forward).join("${HOME}");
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
