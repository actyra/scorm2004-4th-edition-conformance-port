/**
 * Call scenarios for org.adl.util.MessageConverter, for oracle/call-oracle.js (the default jar list, which
 * holds util.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/message-converter.ts > oracle/scenarios/message-converter.json
 *   npm run oracle -- call oracle/scenarios/message-converter.json oracle/golden/message-converter.json
 *
 * convertToLogMessage over the lines an XML log holds and lines it should not: each header, message, link
 * and other type; a type that names nothing; a type attribute written in the text; a link whose name is not
 * first; an empty text; a missing closing tag; a '>' inside an attribute; no known prefix, and null. The
 * returned LogMessage is recorded by its type, text and test ID, and the java.util.logging records with it.
 */
import type { Scenario, Step } from "./messages.ts";

const MC = "org.adl.util.MessageConverter";
const LM = "Lorg/adl/util/LogMessage;";
const S = "Ljava/lang/String;";

let n = 0;
function convert(line: string | null, r = "c"): Step[] {
  const m = `m${n++}`;
  return [
    { call: r, method: "convertToLogMessage", desc: `(${S})${LM}`, args: [line], as: m },
    { call: m, method: "getMessageType", desc: "()I", args: [] },
    { call: m, method: "getMessageText", desc: `()${S}`, args: [] },
    { call: m, method: "getTestID", desc: `()${S}`, args: [] },
  ];
}

const LINES: (string | null)[] = [
  '<header type="head">Test Title</header>',
  '<header type="warn">Careful</header>',
  '<header type="info">Note</header>',
  '<header type="other">Unknown</header>',
  '<message type="warn">w</message>',
  '<message type="other">&lt;HR&gt;</message>',
  '<message type="info">i</message>',
  '<message type="information">longer</message>',
  '<message type="pass">p</message>',
  '<message type="fail">f</message>',
  '<message type="terminate">t</message>',
  '<message type="info">says type="warn"</message>',
  '<message type="info"></message>',
  '<message type="info" a=">">x</message>',
  '<link type="LMS" name="RTE-1">sub.xml</link>',
  '<link type="SCO" name="SCO-2">sco.xml</link>',
  '<link name="X" type="LMS">f.xml</link>',
  '<link type="LMS" name="">empty.xml</link>',
  '<other type="TH">SCO</other>',
  '<other type="retry">again</other>',
  '<other>no type</other>',
  // An LMS type with more after it; a link text holding '">'; an other with a second attribute.
  '<link type="LMSX" name="a">f.xml</link>',
  '<link type="LMS" name="A">x">y</link>',
  '<other type="TH" id="x">t</other>',
];

const scenarios: Scenario[] = [
  {
    name: "every kind of line",
    steps: [{ new: MC, desc: `(${S})V`, args: ["C:\\logs\\"], as: "c" }, ...LINES.flatMap((l) => convert(l))],
  },
  {
    name: "lines that fail",
    steps: [
      { new: MC, desc: `(${S})V`, args: ["C:\\logs\\"], as: "c" },
      ...convert('<message type="info">no end'),
      ...convert("<header>no type, no end"),
      ...convert('<link type="LMS">no name</link>'),
      ...convert('<link>bare</link>'),
      ...convert("<other no quote</other>"),
      ...convert("<foo>bar</foo>"),
      ...convert(""),
      ...convert(null),
      ...convert('<message type="pass">after the failures</message>'),
    ],
  },
  {
    name: "a null log folder",
    steps: [{ new: MC, desc: `(${S})V`, args: [null], as: "c" }, ...convert('<link type="LMS" name="RTE-1">sub.xml</link>'), ...convert('<message type="info">i</message>')],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
