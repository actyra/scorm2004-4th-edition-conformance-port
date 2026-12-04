/**
 * Cases for the jdk oracle (oracle/jdk-oracle.js): the JDK behaviors the port reproduces in
 * port/src/java/, each run on the real Java 8 and on the shim (test/jdk-shim.test.ts).
 *
 *   node --experimental-strip-types oracle/jdk-cases.ts > oracle/jdk-cases.json
 *
 * Patterns are every regex literal in the translated slices (collected from the decompiled sources by
 * hand and listed in REGEXES) crossed with inputs chosen to hit the dialect edges.
 */
export type JdkCase =
  | { fn: "split"; s: string | null; re: string; limit?: number }
  | { fn: "replaceAll"; s: string | null; re: string; rep: string | null }
  | { fn: "replaceFirst"; s: string | null; re: string; rep: string | null }
  | { fn: "matches"; s: string | null; re: string }
  | { fn: "hashtable"; ops: (["put", string | number, string] | ["remove", string | number])[] }
  | { fn: "properties"; text: string }
  | { fn: "parseInt"; s: string | null }
  | { fn: "parseLong"; s: string | null }
  | { fn: "parseDouble"; s: string | null }
  | { fn: "substring"; s: string; begin: number; end?: number }
  | { fn: "charAt"; s: string; i: number }
  | { fn: "trim"; s: string }
  | { fn: "vector"; ops: [string, ...(string | number)[]][] };

/** Regex literals of the SCO slice (String.split / replaceAll / Pattern.compile arguments). */
export const REGEXES = [
  "p1", "p2", "p3", "M", "[.]", ",", "Y", "T", "S", "P", "H", "D", "<>", "`", "[}]", "[{]", "&nbsp;", "&", "%20", "%",
  "#", "  ", "(\\[EOC\\])", "(\\[2l\\])", "(\\[3t\\])", "(\\[EOO\\])", "(\\[5c\\])", "(\\[6u\\])", "(\\[EODM\\])",
  "\\[6a\\]", "\\[5i\\]", "\\^", "[{]", "([A-Z]{3})|([A-Z]{1,2})-\\d{2}[a-z]{0,2}",
  "P(([0-9]+Y)?([0-9]+M)?([0-9]+D)?)?(T([0-9]+H)?([0-9]+M)?([0-9]+(\\.[0-9]{1,2})?S)?)?",
];

/** Dialect probes: the constructs whose meaning differs between Java and JavaScript. */
const PROBES = [".", "a$", "\\s+", "x*", "", "(a)(b)?", "[^a]"];

const INPUTS = [
  "", "p1", "p1p1", "xp1yp1z", "a,b,,c,,", ",a", ",,", "a.b.c.", "..", "PT1H2M3.45S", "P1Y2M3DT4H5M6S", "P", "PT",
  "P1Y", "PT1.234S", "P1YT", "1M2M", "&nbsp;&nbsp;x", "a&b&&c", "%20x%2", "100%", "#a#", "a  b    c",
  "[1c]hello[2l]loc[3t]2008-01-01T00:00:00[EOC][1c]x[2l]y[EOC]", "[1c][2l][3t]", "[4i]obj1[5c]0.5[6u]passed[EOO]",
  "[5i]id1[6a]true[EODM]", "ABC-12ab", "AB-12", "RU-04ab", "A-1", "a^b", "{x}", "`q`", "line\n", "line\r\n", "x\u0085",
  "é$\\", "tab\tsep", "a\u2028b",
];

const REPLACEMENTS = ["X", "", "$1", "\\$", "\\\\", "a$0b", "$", "\\", "$9", "${x}", "C:\\dir\\$1"];

function* cases(): Generator<JdkCase> {
  for (const re of [...new Set(REGEXES)]) {
    for (const s of INPUTS) {
      yield { fn: "split", s, re };
      yield { fn: "replaceAll", s, re, rep: "<R>" };
      yield { fn: "matches", s, re };
    }
    yield { fn: "split", s: null, re };
    yield { fn: "split", s: "a,b,c,,", re, limit: 2 };
    yield { fn: "split", s: "a,b,c,,", re, limit: -1 };
  }
  for (const re of PROBES) {
    for (const s of INPUTS) {
      yield { fn: "split", s, re };
      yield { fn: "replaceAll", s, re, rep: "<R>" };
      yield { fn: "matches", s, re };
    }
  }
  for (const rep of REPLACEMENTS) {
    yield { fn: "replaceAll", s: "abcab", re: "(a)(b)", rep };
    yield { fn: "replaceAll", s: "xyz", re: "p1", rep };
    yield { fn: "replaceAll", s: "a p1 b", re: "p1", rep };
    yield { fn: "replaceFirst", s: "a p1 b p1", re: "p1", rep };
  }
  yield { fn: "replaceAll", s: "a p1 b", re: "p1", rep: null };

  // Hashtable enumeration order: ADL's keys (data model names, applet names, error codes) and growth.
  const words = ["cmi", "adl", "nav", "APIImplementation", "logInterface", "SCO", "LMS", "Manifest"];
  yield { fn: "hashtable", ops: words.map((w) => ["put", w, w.toUpperCase()] as ["put", string, string]) };
  yield { fn: "hashtable", ops: words.slice(0, 3).map((w) => ["put", w, "v"] as ["put", string, string]) };
  const codes = [0, 101, 102, 103, 104, 111, 112, 113, 122, 123, 132, 133, 142, 143, 201, 301, 351, 391, 401, 402, 403, 404, 405, 406, 407, 408];
  yield { fn: "hashtable", ops: codes.map((c) => ["put", String(c), "e" + c] as ["put", string, string]) };
  yield { fn: "hashtable", ops: codes.map((c) => ["put", c, "e" + c] as ["put", number, string]) };
  yield {
    fn: "hashtable",
    ops: [...words.map((w) => ["put", w, "1"] as ["put", string, string]), ["remove", "adl"], ["put", "adl", "2"], ["put", "cmi", "3"]],
  };
  const many: ["put", string, string][] = [];
  for (let i = 0; i < 60; i++) many.push(["put", "key" + i * 7, "v" + i]);
  yield { fn: "hashtable", ops: many };

  // Properties parsing edges.
  for (const text of [
    "a=b\nc = d\ne:f\ng h\n  i=j\n#k=l\n!m=n\no=\\\n   p\nq\\ r=s\nt=\\u0041\\u00e9\nu=x\\ty\\nz\nv\nw=a=b:c\n",
    "k1=v1\r\nk2=v2\rk3=v3",
    "dup=1\ndup=2\n",
    "end=trailing\\",
    "sp=  lead and trail  \n",
    "esc=\\=\\:\\#\\!\\\\\n",
  ]) {
    yield { fn: "properties", text };
  }

  for (const s of [null, "", "0", "+1", "-1", "-", "+", "2147483647", "2147483648", "-2147483648", "-2147483649", " 1", "1 ", "07", "\u0661\u0662", "1e3", "0x10"]) {
    yield { fn: "parseInt", s };
  }
  for (const s of [null, "", "0", "+1", "-9223372036854775808", "9223372036854775807", "9223372036854775808", "31536000", "12345678901234567"]) {
    yield { fn: "parseLong", s };
  }
  for (const s of [null, "", " ", "1", "1.", ".5", "-0", "1e3", "1E-3", "1d", "2f", "NaN", "-Infinity", "Infinity", " 2.5 ", "0x1.8p1", "1,5", "abc", "1e", "+.5"]) {
    yield { fn: "parseDouble", s };
  }
  for (const [s, b, e] of [["hello", 0, 5], ["hello", 1, 3], ["hello", -1, 2], ["hello", 2, 9], ["hello", 3, 2], ["hello", 5, 5], ["abc", 4, undefined], ["abc", -1, undefined]] as [string, number, number | undefined][]) {
    yield e === undefined ? { fn: "substring", s, begin: b } : { fn: "substring", s, begin: b, end: e };
  }
  for (const [s, i] of [["abc", 0], ["abc", 3], ["abc", -1], ["", 0]] as [string, number][]) yield { fn: "charAt", s, i };
  for (const s of ["", "  a  ", "\u0000x\u001f", "\u00a0x\u00a0", "\t\n x \r"]) yield { fn: "trim", s };

  yield { fn: "vector", ops: [["add", "a"], ["add", "b"], ["get", 1], ["get", 2], ["elementAt", 2], ["elementAt", -1], ["get", -1]] };
  yield { fn: "vector", ops: [["add", "a"], ["insertElementAt", "x", 3], ["insertElementAt", "y", 0], ["removeElementAt", 5], ["removeAt", 7], ["set", 4, "z"], ["setElementAt", "q", 9]] };
  yield { fn: "vector", ops: [["firstElement"], ["lastElement"], ["add", "a"], ["indexOf", "a"], ["indexOf", "b"], ["contains", "a"]] };
}

export function buildCases(): JdkCase[] {
  return [...cases()];
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("jdk-cases.ts")) {
  process.stdout.write(JSON.stringify(buildCases()) + "\n");
}
