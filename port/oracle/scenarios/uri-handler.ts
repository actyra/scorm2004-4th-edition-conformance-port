/**
 * Call scenarios for org.adl.validator.util.processor.URIHandler, for oracle/call-oracle.js (the default jar
 * list, which holds adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/uri-handler.ts > oracle/scenarios/uri-handler.json
 *   npm run oracle -- call oracle/scenarios/uri-handler.json oracle/golden/uri-handler.json
 *
 * - decode: escapes of each shape (upper and lower case, a sign, not hex, cut short at the end, an escape
 *   that decodes to "%", UTF-8 bytes), raw surrogates (a pair and lone halves) passed through, an unknown
 *   and an empty encoding, UTF-16BE, null arguments.
 * - encode: ASCII, chars above 127 (one, two and three hex digits, a surrogate pair, a lone half), an unknown
 *   encoding, null arguments.
 * - escapeDirectories on one handler, with wasRootExceeded after each: slashes and backslashes, empty names,
 *   a trailing slash, "." kept, ".." folding a name, at the start, past the root, and a null path.
 * - isValidExtension, isURL, containsSpecialCharacters, escapeSpecialCharacters and processWhitespace over
 *   the inputs their branches tell apart, null among them; processWhitespace with the controls and spaces
 *   Java's trim and JavaScript's differ on.
 * Only UTF-16, UTF-16BE and names Java does not know are given as encodings: the port carries no others.
 */
import type { Scenario, Step } from "./messages.ts";

const UH = "org.adl.validator.util.processor.URIHandler";
const S = "Ljava/lang/String;";
const st = (method: string, desc: string, args: unknown[]): Step => ({ static: UH, method, desc, args });
const two = (method: string) => (a: string | null, b: string | null): Step => st(method, `(${S}${S})${S}`, [a, b]);
const one = (method: string, ret: string) => (a: string | null): Step => st(method, `(${S})${ret}`, [a]);
const decode = two("decode");
const encode = two("encode");

const scenarios: Scenario[] = [
  {
    name: "decode",
    steps: [
      ...["abc", "a%20b", "%41%42", "%e9", "%E9", "%c3%a9", "a%", "a%4", "%", "%zz", "%g0", "%-1", "%+1", "%2541", "%%41", "%d8", "%d8%3d", "%0", "100%", "", "%7e%7E", "a+b", "%20%20"].map((s) => decode(s, "UTF-16")),
      ...["a\ud83db", "\ude00%41", "x😀y", "%d8\ude00", "\ud83d"].map((s) => decode(s, "UTF-16")),
      decode("a\ud83db", "UTF-16BE"),
      decode("a%41", "UTF-16BE"),
      decode("a%41", "utf-16"),
      decode("a%41", ""),
      decode("a%41", "nope"),
      decode("a%zz", "nope"),
      decode(null, "UTF-16"),
      decode("a", null),
    ],
  },
  {
    name: "encode",
    steps: [
      ...["abc", "\u007f", "\u0080", "é", "ÿ", "aĀb", "࿿", "ሴ€", "x😀y", "\ud83d", "\ude00", "", "a b%"].map((s) => encode(s, "UTF-16")),
      encode("é", "UTF-16BE"),
      encode("é", "nope"),
      encode("é", ""),
      encode(null, "UTF-16"),
      encode("a", null),
    ],
  },
  {
    name: "escapeDirectories",
    steps: [
      { new: UH, desc: "()V", args: [], as: "h" },
      { call: "h", method: "wasRootExceeded", desc: "()I", args: [] },
      ...["a/b/c", "a\\b\\c", "/a/b", "a//b", "a/b/", "a/./b", "a/../b", "a/b/../c", "a/b/../..", "a/..", "..", "../a", "../../a", "a/../../b", "x/y/../../..", "a/../b/..", "\\\\server\\share\\..\\f", "", "/", "a/b/../c/", "..\\a"].flatMap((p): Step[] => [
        { call: "h", method: "escapeDirectories", desc: `(${S})${S}`, args: [p] },
        { call: "h", method: "wasRootExceeded", desc: "()I", args: [] },
      ]),
      { call: "h", method: "escapeDirectories", desc: `(${S})${S}`, args: [null] },
      { call: "h", method: "wasRootExceeded", desc: "()I", args: [] },
    ],
  },
  {
    name: "the checks",
    steps: [
      ...["a.htm", "/", "a.htm/", "a.", "dir\\a.htm", "dir/a", "a", "", ".htm", "a.b.c", "dir.x/file", "//", "\\", "a.b."].map(one("isValidExtension", "Z")),
      one("isValidExtension", "Z")(null),
      ...["http:", "http", "https:x", "https:", "https", "ftp:", "ftp", "ftps:", "HTTP:x", "", "file:", "http:/a"].map(one("isURL", "Z")),
      one("isURL", "Z")(null),
      ...["abc", "{", "}", "^", "%", "&", "`", "#", "", "a b", "~!@$*()"].map(one("containsSpecialCharacters", "Z")),
      one("containsSpecialCharacters", "Z")(null),
      ...["{%", "a{b}c^d%e&f`g#h", "%7B", "", "plain", "^^", "##"].map(one("escapeSpecialCharacters", S)),
      one("escapeSpecialCharacters", S)(null),
      ...["a%20b", "  a  b  ", "a%20%20%20b", "a   b", "\u0001a\u0001", " a ", "﻿a﻿", "", "%20", "a\tb", " \t\n"].map(one("processWhitespace", S)),
      one("processWhitespace", S)(null),
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
