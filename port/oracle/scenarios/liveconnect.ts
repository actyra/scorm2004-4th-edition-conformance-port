/**
 * Scenarios for oracle/liveconnect-oracle.js: calls on portoracle.LiveConnectProbe through the Java 8
 * plug-in's own LiveConnect (docs/design/page-host.md, D6).
 *
 *   node --experimental-strip-types oracle/scenarios/liveconnect.ts > oracle/scenarios/liveconnect.json
 *   npm run oracle -- liveconnect oracle/scenarios/liveconnect.json oracle/golden/liveconnect.json
 *
 * Every Java argument type the browser side hands over (String, Boolean, Integer, Double, null, a JSObject)
 * into each parameter type ADL's page applets have (String, boolean, File) and into Boolean, the box (which
 * web/host/liveconnect.ts models though no page applet has it), alone and among others; argument
 * counts that fit no method; a static method; the method name in other cases and a name no method has; one
 * pair of overloads, for the choice by cost. "String parameter, numbers not modeled" holds the Doubles whose
 * text needs Java 8's Double.toString (non-integral, or beyond 2^53): the replay test checks the port refuses
 * each of them rather than guessing.
 */
type Arg = { t: "null" } | { t: "String"; v: string } | { t: "Boolean"; v: boolean } | { t: "Integer"; v: number } | { t: "Double"; v: string } | { t: "JSObject"; text: string };
interface Call {
  method: string;
  args: Arg[];
}

const S = (v: string): Arg => ({ t: "String", v });
const B = (v: boolean): Arg => ({ t: "Boolean", v });
const I = (v: number): Arg => ({ t: "Integer", v });
const D = (v: string): Arg => ({ t: "Double", v });
const N: Arg = { t: "null" };
const J = (text: string): Arg => ({ t: "JSObject", text });

const strings = ["", "x", "  spaced  ", "\u00e9 \u4e2d", "null", "false", "0"].map(S);
const booleans = [B(true), B(false)];
const integers = [0, 1, -7, 85, 2147483647, -2147483648].map(I);
const modeledDoubles = ["0", "-0", "1", "-1", "85", "100", "1000000", "9999999", "10000000", "12345678", "15000000", "2147483648", "-2147483649", "123456789012345", "1e15", "4503599627370496", "4503599627370497", "9007199254740991", "9007199254740992", "-9007199254740992", "NaN", "Infinity", "-Infinity"].map(D);
const unmodeledDoubles = ["0.5", "85.5", "0.1", "0.3", "3.5", "-12.75", "4.35", "1e-4", "0.001", "9007199254740994", "1e19", "9.223372036854775807E18", "-9.223372036854775808E18", "4611686018427387904", "2e23", "1e21", "1e300", "4.9e-324"].map(D);
const objects = [J("[object Object]"), J("a,b"), J("")];

const each = (method: string, list: Arg[]): Call[] => list.map((a) => ({ method, args: [a] }));

const scenarios: { name: string; calls: Call[] }[] = [
  { name: "String parameter", calls: each("s", [...strings, ...booleans, ...integers, ...modeledDoubles, N, ...objects]) },
  { name: "String parameter, numbers not modeled", calls: each("s", unmodeledDoubles) },
  { name: "boolean parameter", calls: each("z", [...booleans, ...strings, ...integers, D("0"), D("-0"), D("1"), D("0.5"), D("-0.5"), D("NaN"), D("Infinity"), D("-Infinity"), D("1e300"), N, ...objects]) },
  { name: "Boolean parameter", calls: each("zb", [...booleans, S(""), S("x"), S("false"), I(0), I(2), D("0"), D("-0"), D("NaN"), D("0.5"), N, J("[object Object]")]) },
  { name: "File parameter", calls: each("f", [N, S("C:\\x.txt"), S(""), B(true), I(0), D("1"), J("[object Object]")]) },
  {
    name: "several parameters",
    calls: [
      { method: "sz", args: [S("a"), B(true)] },
      { method: "sz", args: [N, S("false")] },
      { method: "sz", args: [I(3), D("0")] },
      { method: "sz", args: [S("a"), N] },
      { method: "sz", args: [J("o"), B(false)] },
      { method: "zzz", args: [B(true), B(false), B(true)] },
      { method: "zzz", args: [B(false), B(false), B(false)] },
      { method: "zzz", args: [B(false), B(true), S("true")] },
      { method: "zzz", args: [B(false), B(true), S("false")] },
      { method: "zzz", args: [B(false), B(true), N] },
      { method: "ssss", args: [S("a"), I(0), N, B(true)] },
      { method: "ssss", args: [J("[object Object]"), D("-0"), S(""), D("NaN")] },
    ],
  },
  {
    name: "argument count",
    calls: [
      { method: "s", args: [] },
      { method: "s", args: [S("a"), S("b")] },
      { method: "none", args: [] },
      { method: "none", args: [S("x")] },
      { method: "none", args: [N] },
      { method: "sz", args: [S("a")] },
      { method: "zzz", args: [B(true), B(true)] },
      { method: "zzz", args: [J("o"), I(1)] },
      { method: "ssss", args: [S("a"), S("b"), S("c")] },
    ],
  },
  {
    name: "results",
    calls: [
      { method: "yes", args: [] },
      { method: "no", args: [] },
      { method: "nothing", args: [] },
      { method: "v", args: [S("x")] },
      { method: "v", args: [N] },
      { method: "st", args: [S("x")] },
      { method: "st", args: [I(3)] },
    ],
  },
  {
    name: "names",
    calls: [
      { method: "getPath", args: [] },
      { method: "getpath", args: [] },
      { method: "GETPATH", args: [] },
      { method: "GetPath", args: [] },
      { method: "S", args: [S("upper")] },
      { method: "Zzz", args: [B(true), B(true), B(true)] },
      { method: "Z", args: [N] },
      { method: "GETPATH", args: [S("x")] },
      { method: "missing", args: [] },
      { method: "missing", args: [S("x")] },
      { method: "", args: [] },
    ],
  },
  { name: "overloads", calls: each("o", [B(true), B(false), S("x"), S(""), I(0), I(1), D("0"), D("2"), D("NaN"), N, J("[object Object]")]) },
];

process.stdout.write(JSON.stringify({ scenarios }, null, 1) + "\n");
