/**
 * Call scenarios for org.adl.validator.util.processor.ParameterHandler, for oracle/call-oracle.js (the
 * default jar list, which holds adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/parameter-handler.ts > oracle/scenarios/parameter-handler.json
 *   npm run oracle -- call oracle/scenarios/parameter-handler.json oracle/golden/parameter-handler.json
 *
 * checkParameters over launch-URL parameters of every shape its branches tell apart:
 * - null, empty and blank text; a fragment alone ("#..."); a query ("?..."), with one pair or several, with a
 *   fragment, with a pair lacking '=' or a side, with '&' at either end; plain "name=value" text, with one pair
 *   or several, with a good or bad fragment, with nothing but '&'.
 * - The characters the pattern allows (letters, digits, the marks, '%', and the '|', '(', ')' and '2' its
 *   nested classes add) and some it does not (space, '~', '/', '&' inside a pair).
 * removeParameters: no separator, '?', '#', both orders, text that is only separators, and null.
 */
import type { Scenario, Step } from "./messages.ts";

const PH = "org.adl.validator.util.processor.ParameterHandler";
const S = "Ljava/lang/String;";

const CHECK: (string | null)[] = [
  null, "", "   ", "\t",
  // A fragment alone.
  "#", "#abc", "#a b", "#%2F", "#%zz", "#x|y", "#(2)", "#a/b", "#~", "##", "#a#b",
  // A query.
  "?", "?a=b", "?a=b&c=d", "?a=b&c", "?a", "?a=b#frag", "?a=b#fr ag", "?a=b#", "?&a=b", "?a=b&", "?=b", "?a=",
  "?a==b", "?a=b=c", "?a b=c", "?a=b c", "?a=b&c=d#bad frag", "?a=b&c=d#ok", "?&", "?#x", "?a=%41", "?a=b&&c=d",
  // Plain pairs.
  "a=b", "a=b&c=d", "a=b&c", "a", "a=b#frag", "a=b#bad frag", "a=b&c=d#bad frag", "&", "&&", "a=b&&c=d",
  "a b=c", "a=b#", "x#y#z", "=", "a=b&=c", "~=1", "a=~", "a=b=c", "a==b", "a=", "=b", "a=b&c=d&e=f", "a=(2)",
  "cmi.core=1", "a=b/c", "#a=b",
  // Every mark, two fragments after a pair, a bad pair before a good one.
  "#a*b", "#a.b_c-d!e'f", "a=b#c#d", "a=~&c=d", "?a=~&c=d", "?a=b#c#d",
  // Upper case past F; several pairs with a good or empty fragment; a third part, read or not; an earlier '#'
  // left in a third part.
  "#XYZ", "a=Q", "a=b&c=d#ok", "a=b&c=d#", "a=b=~", "?a=b=~", "?a=b=c#x#y", "a=b&c=d=e#x#y",
];
const REMOVE: (string | null)[] = ["", "a", "page.htm", "page.htm?a=b", "page.htm#top", "page.htm?a=b#top", "page.htm#top?a=b", "?", "??", "#", "##", "?x", "#x", "a??b", "a##b", null];

const steps: Step[] = [
  { new: PH, desc: "()V", args: [] },
  ...CHECK.map((s): Step => ({ static: PH, method: "checkParameters", desc: `(${S})Z`, args: [s] })),
  ...REMOVE.map((s): Step => ({ static: PH, method: "removeParameters", desc: `(${S})${S}`, args: [s] })),
];

const scenarios: Scenario[] = [{ name: "checkParameters and removeParameters", steps }];

console.log(JSON.stringify(scenarios, null, 1));
