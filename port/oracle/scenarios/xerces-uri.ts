/**
 * Call scenarios for Xerces's URI, XMLResourceIdentifierImpl and XMLEntityDecl (step 2 part (c) of
 * docs/design/cp-xml.md). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-uri.ts > oracle/scenarios/xerces-uri.json
 *   npm run oracle -- call oracle/scenarios/xerces-uri.json oracle/golden/xerces-uri.json
 *
 * A URI is made from each text, then read by every getter; where the constructor throws, the exception is the
 * record and the reads have no object (both harnesses record that). Where the branches part:
 * - the whole text: null, blank, no scheme, a colon too early or after "/", "?" or "#", an authority or none;
 * - the authority: user info, port (none, empty, not digits, the edges of 65535 and of an int), the host;
 * - each place a character is judged (scheme, user info, host, path, query, fragment, an escape's two digits),
 *   with every character from U+0000 to U+007F and some past it;
 * - a relative text against a base: RFC 2396's own list (its appendix C) and the loops' edges;
 * - the setters and the component constructor, with each refusal, and the private methods' null tests;
 * - equals, component by component: both null, one null, equal and not.
 */
import type { Scenario, Step } from "./messages.ts";

const URI = "org.apache.xerces.util.URI";
const RID = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const DECL = "org.apache.xerces.impl.dtd.XMLEntityDecl";
const S = "Ljava/lang/String;";
const L = "Lorg/apache/xerces/util/URI;";
type Text = string | null;

const make = (text: Text, as: string): Step => ({ new: URI, desc: `(${S})V`, args: [text], as });
const resolve = (base: string | null, text: Text, as: string): Step => ({ new: URI, desc: `(${L}${S})V`, args: [base === null ? null : { ref: base }, text], as });
const parts5 = (a: Text[], as: string): Step => ({ new: URI, desc: `(${S.repeat(5)})V`, args: a, as });
const parts7 = (a: (Text | number)[], as: string): Step => ({ new: URI, desc: `(${S.repeat(3)}I${S.repeat(3)})V`, args: a, as });
const call = (o: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => ({ call: o, method, desc, args, ...(as === undefined ? {} : { as }) });
const str = (o: string): Step => call(o, "toString", `()${S}`);
const GETTERS: [string, string][] = [
  ["getScheme", `()${S}`],
  ["getUserinfo", `()${S}`],
  ["getHost", `()${S}`],
  ["getPort", "()I"],
  ["getPath", `()${S}`],
  ["getQueryString", `()${S}`],
  ["getFragment", `()${S}`],
  ["isGenericURI", "()Z"],
  ["getSchemeSpecificPart", `()${S}`],
  ["toString", `()${S}`],
];
const read = (o: string): Step[] => GETTERS.map(([m, d]) => call(o, m, d));
const stat = (method: string, desc: string, args: unknown[]): Step => ({ static: URI, method, desc, args });
const setField = (o: string, field: string, value: unknown): Step => ({ set: o, field, value });

/** Each text made, and read whole. */
const whole = (texts: Text[]): Step[] => texts.flatMap((t, i) => [make(t, `u${i}`), ...read(`u${i}`)]);
/** Each text made, and its toString(). */
const brief = (texts: Text[]): Step[] => texts.flatMap((t, i) => [make(t, `u${i}`), str(`u${i}`)]);
/** Each relative text against the base, read whole or by toString(). */
const against = (base: string, texts: Text[], all = false): Step[] => [
  make(base, "base"),
  ...texts.flatMap((t, i) => [resolve("base", t, `r${i}`), ...(all ? read(`r${i}`) : [str(`r${i}`)])]),
];

/** Every ASCII character, and some past it. */
const CHARS: string[] = [...Array.from({ length: 128 }, (_, i) => String.fromCharCode(i)), "\u0080", "\u00a0", "\u00e9", "\u0130", "\u0660", "\u2028", "\ud83d", "\uffff"];

const scenarios: Scenario[] = [
  {
    name: "URI: the whole text",
    steps: whole([
      "http://www.w3.org/2001/xml.xsd", "file:///C:/pkg/imsmanifest.xml", "file:/C:/pkg/imsmanifest.xml", "file:C:/pkg", "C:/pkg/imsmanifest.xml", "imsmanifest.xml",
      null, "", "  ", "#", "#f", "#f:g", "?q", "/", "//", "//h/p", "a", "a:b", "ab:c", "ab:", ":a", "::", "a/b:c", "a?b:c", "a#b:c", "ab/c:d", "ab?c:d", "ab#c:d",
      "ab:/", "ab:/c", "ab://", "ab:///", "ab:///p", "ab://?q", "ab://#f", "ab:?", "ab:?q", "ab:#", "ab:#f", "ab:p?q#f", "ab:p?#", "ab:p?q?r#f#g", "ab:p#f?q",
      "http://h", "http://h?q", "http://h#f", "http://h/p?q#f", "HTTP://Host/Path", " http://h/p ", "\thttp://h/p\n", "urn:isbn:0451450523", "mailto:a@b",
    ]),
  },
  {
    name: "URI: the authority",
    steps: whole([
      "ab://u@h/p", "ab://u:p@h:80/p", "ab://@h/p", "ab://u@/p", "ab://u@:80/p", "ab://a@b@c/p", "ab://u%41@h/p", "ab://u%4@h/p", "ab://u%@h/p", "ab://u%4G@h/p", "ab://u%G4@h/p", "ab://u;:&=+$,@h/p", "ab://u[@h/p",
      "ab://h:/p", "ab://h:0/p", "ab://h:80/p", "ab://h:65535/p", "ab://h:65536/p", "ab://h:2147483647/p", "ab://h:2147483648/p", "ab://h:99999999999/p", "ab://h:007/p", "ab://h:8a/p", "ab://h:-1/p", "ab://h:80:90/p", "ab://:80/p", "ab://:/p", "ab://h:80", "ab://h: /p",
    ]),
  },
  {
    name: "URI: the host",
    steps: [
      ...brief([
        "ab://1.2.3.4", "ab://1.2.3.4.", "ab://1.2.3", "ab://1.2.3.4.5", "ab://1", "ab://1.", "ab://1..2.3", "ab://1.2..3", "ab://1.2.3.a", "ab://a.2.3.4", "ab://1.2.3a.4", "ab://1.2.3.4a", "ab://a.1b", "ab://1a.b", "ab://999.999.999.999",
        "ab://.a", "ab://-a", "ab://a-", "ab://a-b.c-d", "ab://a..b", "ab://a.-b", "ab://a-.b", "ab://a.b.", "ab://a.", "ab://a..", "ab://a_b", "ab:// a", "ab:// 1", "ab://a ", "ab:// 1.2.3.4", "ab://  /p", "ab://[::1]/",
      ]),
      ...[null, "", " ", ".", "-", "a", "1", " 1", "  1.2", "1.2.3.4", " 1.2.3.4", "1.2.3.", "1.2.3.4.", "a.1", "a.b.1", ".1", "a.1.", "a".repeat(255), "a".repeat(256), " " + "a".repeat(255) + " ", "a.b", "a.b.", "a-", "a.%"].map((h) =>
        stat("isWellFormedAddress", `(${S})Z`, [h]),
      ),
    ],
  },
  { name: "URI: every character in a path", steps: brief(CHARS.map((c) => `ab:/x${c}y`)) },
  { name: "URI: every character in a query", steps: brief(CHARS.map((c) => `ab:/x?x${c}y`)) },
  { name: "URI: every character in a fragment", steps: brief(CHARS.map((c) => `ab:/x#x${c}y`)) },
  { name: "URI: every character in a host", steps: brief(CHARS.map((c) => `ab://x${c}y/z`)) },
  { name: "URI: every character in a user info", steps: brief(CHARS.map((c) => `ab://x${c}y@h/z`)) },
  { name: "URI: every character in a scheme", steps: brief([...CHARS.map((c) => `x${c}y:z`), ...CHARS.map((c) => `${c}xy:z`)]) },
  { name: "URI: every character as an escape's digit", steps: brief([...CHARS.map((c) => `ab:%${c}0`), ...CHARS.map((c) => `ab:%0${c}`)]) },
  {
    name: "URI: escapes",
    steps: brief(["", "?", "?q", "#", "#f", "?q#f"].flatMap((where) => ["%", "%4", "%41", "%4G", "%G4", "%%", "%41%", "%41%4", "a%zz", "%e9%E9"].map((e) => `ab:p${where}${e}`))),
  },
  {
    name: "URI: relative texts (RFC 2396 appendix C)",
    steps: against("http://a/b/c/d;p?q", [
      "g:h", "g", "./g", "g/", "/g", "//g", "?y", "g?y", "#s", "g#s", "g?y#s", ";x", "g;x", "g;x?y#s", ".", "./", "..", "../", "../g", "../..", "../../", "../../g",
      "", "../../../g", "../../../../g", "/./g", "/../g", "g.", ".g", "g..", "..g", "./../g", "./g/.", "g/./h", "g/../h", "g;x=1/./y", "g;x=1/../y", "g?y/./x", "g?y/../x", "g#s/./x", "g#s/../x", "http:g", "ab:g",
    ]),
  },
  {
    name: "URI: relative texts, read whole",
    steps: [
      ...against("http://u:p@a:80/b/c?q#f", [null, "", " ", "#s", "?y", "?y#s", "//h", "//", "///", "//h/x?y", "x", "/x", "cd:x", "ab:", "  x  ", "x y", "//h_h", "://", ":x", "a:x", "x/y:z", "?x:y", "#x:y"], true),
      // A null base is no base.
      resolve(null, "ab:c", "n1"),
      str("n1"),
      resolve(null, null, "n2"),
      resolve(null, " ", "n3"),
      // A base with no query: a fragment alone takes the base's, which is null.
      make("ab://h/p", "noQuery"),
      resolve("noQuery", "#s", "n4"),
      ...read("n4"),
      // A base with no path: the component constructor's.
      parts5(["ab", "h", null, null, null], "noPath"),
      resolve("noPath", "x", "n5"),
      ...read("n5"),
      resolve("noPath", "#s", "n6"),
      ...read("n6"),
      // A base whose path has no "/", and one with no host.
      make("ab:c", "opaque"),
      resolve("opaque", "x/../y", "n7"),
      ...read("n7"),
      resolve("opaque", "", "n8"),
      ...read("n8"),
    ],
  },
  {
    name: "URI: the dots of a path",
    steps: [
      ...against("ab://h/p/q/r", [
        "././x", "x/./././y", "./.", "x/.", "x/..", "x/../..", "x/../../..", "x/../../../..", "x/y/../../z", "x/../y/../z", "../x/../y", "../../../x/../y", "../../../../x", "../../../x/..", "x//../y", "x/.../y", "..x/../y", "x../../y", "x/..y/z", "./..", "../.", "x/./../y", "x/.././y",
      ]),
      ...["ab:/../x", "ab:/../../x", "ab:/a/../x", "ab:a", "ab:a/b", "ab:../b", "ab:/a"].flatMap((b, i) => [
        make(b, `b${i}`),
        ...["../y", "../../y", "z/../y", "y/..", "..", ".", "../a/../y", "./../../y"].flatMap((t, j) => [resolve(`b${i}`, t, `b${i}r${j}`), str(`b${i}r${j}`)]),
      ]),
    ],
  },
  {
    name: "URI: made from its components",
    steps: [
      ...(
        [
          ["ab", "h", "/p", "q", "f"], ["ab", "h", "/p", null, null], ["file", "", "/C:/pkg/", null, null], ["file", "", "C:/pkg/", null, null], ["file", "", "/C:/a b/", null, null], ["file", "", "/C:/a%20b/", null, null], ["file", "", "/C:/a%2b", null, null], ["file", "", "/C:/a\\b/", null, null],
          [null, "h", "/p", null, null], ["", "h", "/p", null, null], [" ", "h", "/p", null, null], ["a b", "h", "/p", null, null], ["1", "h", "/p", null, null], ["AB", "h", "/p", null, null], ["ab", null, "/p", null, null], ["ab", null, "/p", "q", null], ["ab", null, "/p", null, "f"], ["ab", "h_h", "/p", null, null],
          ["ab", "h", null, null, null], ["ab", "h", null, "q", null], ["ab", "h", null, null, "f"], ["ab", "h", "", "", ""], ["ab", "h", "/p?x", null, null], ["ab", "h", "/p?x", "q", null], ["ab", "h", "/p#x", null, null], ["ab", "h", "/p#x", null, "f"], ["ab", "h", "/p?x#y", null, "f"], ["ab", "h", "/p#x", "q", null],
          ["ab", "h", "/p", "a b", null], ["ab", "h", "/p", "%4", null], ["ab", "h", "/p", "%41", null], ["ab", "h", "/p", null, "a b"], ["ab", "h", "/p", null, "%G4"], ["ab", "h", "/p", null, "%4G"], ["ab", "h", "/p", null, "x%41y"], ["ab", " ", "/p", "q", "f"],
        ] as Text[][]
      ).flatMap((a, i) => [parts5(a, `p${i}`), ...read(`p${i}`)]),
      ...(
        [
          ["ab", "u", "h", 80, "/p", "q", "f"], ["ab", "u", null, -1, "/p", null, null], ["ab", null, null, 80, "/p", null, null], ["ab", "u", null, 80, "/p", null, null], ["ab", null, null, -1, "/p", null, null], ["ab", "u", "", 80, "/p", null, null], ["ab", "u", "h", -1, "/p", null, null],
          ["ab", "u", "h", -2, "/p", null, null], ["ab", "u", "h", 65536, "/p", null, null], ["ab", "u", "h", 65535, "/p", null, null], ["ab", "u", "h", 0, "/p", null, null], ["ab", "u u", "h", 0, "/p", null, null],
          // Two refused at once: the first one set is the one reported.
          ["1", "u u", "h_h", 65536, "/ ", " ", " "], ["ab", "u u", "h_h", 65536, "/ ", " ", " "], ["ab", "u u", "h", 65536, "/ ", " ", " "], ["ab", "u u", "h", 1, "/ ", " ", " "], ["ab", "u", "h", 1, "/ ", " ", " "], ["ab", "u", "h", 1, "/", " ", "%"], ["ab", "u", "h", 1, "/", "q", "%"],
        ] as (Text | number)[][]
      ).flatMap((a, i) => [parts7(a, `q${i}`), ...read(`q${i}`)]),
    ],
  },
  {
    name: "URI: the setters",
    steps: [
      make("ab://u@h:80/p?q#f", "u"),
      ...[null, "", " ", "x y", "CD", "c+d-e.f", "1", "a_b"].flatMap((v) => [call("u", "setScheme", `(${S})V`, [v]), str("u")]),
      ...[null, "", "v", "v:w", "%41", "%4", "%", "%g1", "%1g", "a b", "a/b"].flatMap((v) => [call("u", "setUserinfo", `(${S})V`, [v]), str("u")]),
      ...[-2, -1, 0, 1, 65535, 65536, -2147483648, 2147483647].flatMap((v) => [call("u", "setPort", "(I)V", [v]), str("u")]),
      ...[null, "", "x", "x%41", "x%4", "x y", "%", "%%"].flatMap((v) => [call("u", "setQueryString", `(${S})V`, [v]), str("u"), call("u", "setFragment", `(${S})V`, [v]), str("u")]),
      ...["", "/x", "/x?y", "/x#y", "/x?y#z", "/x y", "/x?y z", "/x#y z", null].flatMap((v) => [call("u", "setPath", `(${S})V`, [v]), ...read("u")]),
      // No path: a query and a fragment are refused.
      ...["x", null].flatMap((v) => [call("u", "setQueryString", `(${S})V`, [v]), call("u", "setFragment", `(${S})V`, [v]), str("u")]),
      // The host last: an empty one, or none, takes the user info and the port with it.
      make("ab://u@h:80/p?q#f", "v"),
      ...["h2", "h_2", " ", "", null].flatMap((v) => [call("v", "setHost", `(${S})V`, [v]), ...read("v"), call("v", "setPort", "(I)V", [81]), call("v", "setUserinfo", `(${S})V`, ["w"]), str("v")]),
      call("v", "setQueryString", `(${S})V`, ["x"]),
      call("v", "setFragment", `(${S})V`, ["x"]),
      call("v", "setUserinfo", `(${S})V`, [null]),
      call("v", "setPort", "(I)V", [-1]),
      ...read("v"),
    ],
  },
  {
    name: "URI: its private methods, where no caller passes what they refuse",
    steps: [
      make("ab://h/p", "u"),
      call("u", "initializePath", `(${S})V`, [null]),
      call("u", "initializePath", `(${S})V`, [""]),
      ...read("u"),
      ...[null, "", ":x", "/x", "?x", "#x", "xy", "x/y", "x?y", "x#y", "x:y", "x:y/z"].flatMap((v) => [call("u", "initializeScheme", `(${S})V`, [v]), call("u", "getScheme", `()${S}`)]),
      ...[null, "", "@", ":", "x:", "@x", "x@"].flatMap((v) => [call("u", "initializeAuthority", `(${S})V`, [v]), str("u")]),
      call("u", "initialize", `(${L})V`, [null]),
      make("cd:e", "w"),
      call("u", "initialize", `(${L})V`, [{ ref: "w" }]),
      ...read("u"),
      ...[null, "", "x", "%", "%4", "%41", "%4G", "%G4", "x%41y", "a b", "/?#"].map((v) => stat("isURIString", `(${S})Z`, [v])),
      ...[null, "", " ", "a", "1", "a1", "a+", "a-", "a.", "a_", " a", "a ", "+a"].map((v) => stat("isConformantSchemeName", `(${S})Z`, [v])),
      ...["isDigit", "isHex", "isAlpha", "isAlphanum", "isReservedCharacter", "isUnreservedCharacter"].flatMap((m) => CHARS.map((c) => stat(m, "(C)Z", [c.charCodeAt(0)]))),
      { get: URI, field: "DEBUG" },
    ],
  },
  {
    name: "URI: equals",
    steps: [
      make("ab://u@h:80/p?q#f", "a"),
      make("AB://u@h:80/p?q#f", "b"),
      ...["a", "b"].flatMap((x) => [call("a", "equals", "(Ljava/lang/Object;)Z", [{ ref: x }])]),
      call("a", "equals", "(Ljava/lang/Object;)Z", [null]),
      call("a", "equals", "(Ljava/lang/Object;)Z", ["ab://u@h:80/p?q#f"]),
      ...["m_scheme", "m_userinfo", "m_host", "m_path", "m_queryString", "m_fragment"].flatMap((f) => {
        const eq = call("a", "equals", "(Ljava/lang/Object;)Z", [{ ref: "b" }]);
        return [
          setField("a", f, null),
          eq,
          setField("b", f, null),
          eq,
          setField("a", f, "x"),
          eq,
          setField("b", f, "y"),
          eq,
          setField("b", f, "x"),
          eq,
        ];
      }),
      setField("a", "m_port", 81),
      call("a", "equals", "(Ljava/lang/Object;)Z", [{ ref: "b" }]),
    ],
  },
  {
    name: "URI: getSchemeSpecificPart and toString, each component null",
    steps: [
      make("ab:c", "u"),
      setField("u", "m_path", null),
      ...["m_scheme", "m_userinfo", "m_host", "m_port", "m_path", "m_queryString", "m_fragment"].flatMap((f) => {
        const none = f === "m_port" ? -1 : null;
        return [setField("u", f, f === "m_port" ? 7 : "x"), call("u", "getSchemeSpecificPart", `()${S}`), str("u"), ...(f === "m_scheme" ? [] : [setField("u", f, none)]), str("u")];
      }),
      setField("u", "m_scheme", null),
      str("u"),
    ],
  },
  {
    name: "XMLResourceIdentifierImpl",
    steps: (() => {
      const rid = (method: string, args: unknown[] = []): Step => call("r", method, `(${S.repeat(args.length)})V`, args);
      const all = ["getPublicId", "getLiteralSystemId", "getBaseSystemId", "getExpandedSystemId"].map((m) => call("r", m, `()${S}`));
      const look = [...all, call("r", "hashCode", "()I"), str("r")];
      return [
        { new: RID, desc: "()V", args: [], as: "r" },
        ...look,
        rid("setValues", ["public", "literal", "base", "expanded"]),
        ...look,
        rid("setLiteralSystemId", ["l2"]),
        rid("setBaseSystemId", ["b2"]),
        rid("setExpandedSystemId", ["e2"]),
        ...look,
        ...[0, 1, 2, 3].flatMap((i) => [rid("setValues", [0, 1, 2, 3].map((k) => (k === i ? "only" : null))), ...look]),
        // Each hash near the top of an int, so their sum wraps.
        rid("setValues", ["polygenelubricants", "zzzzzz", "zzzzzz", "zzzzzz"]),
        ...look,
        rid("clear"),
        ...look,
        { new: RID, desc: `(${S.repeat(4)})V`, args: ["p", "l", "b", "e"], as: "r" },
        ...look,
        { new: RID, desc: `(${S.repeat(4)})V`, args: [null, null, null, null], as: "r" },
        ...look,
      ] as Step[];
    })(),
  },
  {
    name: "XMLEntityDecl",
    steps: (() => {
      const set = (args: unknown[]): Step => call("d", "setValues", `(${S.repeat(6)}ZZ)V`, args);
      const look = ["name", "publicId", "systemId", "baseSystemId", "notation", "value", "isPE", "inExternal"].map((field): Step => ({ get: "d", field }));
      return [
        { new: DECL, desc: "()V", args: [], as: "d" },
        ...look,
        set(["n", "p", "s", "b", "t", "v", true, false]),
        ...look,
        set(["n2", null, null, null, null, null, false, true]),
        ...look,
        set([null, "p", "s", "b", "t", "v", true, true]),
        ...look,
      ] as Step[];
    })(),
  },
];

// One step a line, and ASCII, every other character escaped: the files in the repository are ASCII.
const lines = scenarios.map((s) => `{"name": ${JSON.stringify(s.name)}, "steps": [\n${s.steps.map((x) => " " + JSON.stringify(x)).join(",\n")}\n]}`);
const json = `[\n${lines.join(",\n")}\n]`.replace(/[^\n\x20-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
process.stdout.write(json + "\n");
