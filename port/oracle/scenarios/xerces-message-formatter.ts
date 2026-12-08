/**
 * Call scenarios for Xerces's XMLMessageFormatter (step 2 part (b) of docs/design/cp-xml.md): its
 * constructor and formatMessage, the members the slice reaches. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-message-formatter.ts > oracle/scenarios/xerces-message-formatter.json
 *   npm run oracle -- call oracle/scenarios/xerces-message-formatter.json oracle/golden/xerces-message-formatter.json
 *
 * Where the branches part:
 * - every key of XMLMessages.properties, in file order, with five String arguments (formatted) and with a
 *   null array (the bundle text as it is, quotes kept);
 * - the arguments: an empty array against a null one on a pattern with a quote pair and an element, a null
 *   element, a StringBuffer element (through toString), and too few;
 * - a key the bundle does not have (MissingResourceException, its message the key) and a null key
 *   (NullPointerException from getString, which the catch does not take);
 * - the bundle reload, decided by reference (`locale != this.fLocale`): a null Locale first (the default
 *   bundle, fLocale stays null), the same Locale twice, an equal but distinct Locale (fLocale becomes the new
 *   object), a null Locale after one (fLocale kept), and another language. Each fLocale is read back by
 *   identity with `same`, and fResourceBundle against the first bundle loaded.
 */
import { parseProperties } from "../../src/java/properties.ts";
import { carriedLatin1 } from "../../src/resources/carried.ts";
import xmlMessages from "../../src/resources/org/apache/xerces/impl/msg/XMLMessages.properties.ts";
import type { Scenario, Step } from "./messages.ts";

const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const S = "Ljava/lang/String;";
const FORMAT = `(Ljava/util/Locale;${S}[Ljava/lang/Object;)${S}`;

type Arg = string | null | { ref: string };
const fmt = (f: string, locale: string | null, key: string | null, args: Arg[] | null): Step => ({
  call: f,
  method: "formatMessage",
  desc: FORMAT,
  args: [locale === null ? null : { ref: locale }, key, args],
});
const locale = (as: string, language: string, country: string): Step => ({ new: "java.util.Locale", desc: `(${S}${S})V`, args: [language, country], as });

const bundle = parseProperties(carriedLatin1(xmlMessages));
const keys = [...bundle.keys()];
// A pattern with a quote pair and an element, so an empty array (formatted: one quote, "{0}" kept) and a null
// array (not formatted: both quotes) differ.
const quoted = keys.find((k) => bundle.get(k)!.includes("''") && bundle.get(k)!.includes("{0}"));
if (quoted === undefined) throw new Error("no XMLMessages value has both '' and {0}");
// A pattern with two elements, for too few arguments.
const twoArgs = keys.find((k) => bundle.get(k)!.includes("{0}") && bundle.get(k)!.includes("{1}") && !bundle.get(k)!.includes("{2}"));
if (twoArgs === undefined) throw new Error("no XMLMessages value has exactly {0} and {1}");

const five: Arg[] = ["a0", "a1", "a2", "a3", "a4"];
const scenarios: Scenario[] = [];

scenarios.push({
  name: "XMLMessageFormatter: every key, formatted and not",
  steps: [
    { new: MF, desc: "()V", args: [], as: "f" },
    locale("en", "en", "US"),
    ...keys.flatMap((k) => [fmt("f", "en", k, five), fmt("f", "en", k, null)]),
  ],
});

scenarios.push({
  name: "XMLMessageFormatter: the arguments",
  steps: [
    { new: MF, desc: "()V", args: [], as: "f" },
    locale("en", "en", "US"),
    fmt("f", "en", quoted, []),
    fmt("f", "en", quoted, null),
    fmt("f", "en", quoted, [null]),
    { stringBuffer: "from a buffer", as: "sb" },
    fmt("f", "en", quoted, [{ ref: "sb" }]),
    fmt("f", "en", twoArgs, ["only one"]),
    fmt("f", "en", twoArgs, ["x'{1}", "y}"]),
  ],
});

scenarios.push({
  name: "XMLMessageFormatter: missing and null keys",
  steps: [
    { new: MF, desc: "()V", args: [], as: "f" },
    locale("en", "en", "US"),
    fmt("f", "en", "NoSuchMessageKey", five),
    fmt("f", "en", "NoSuchMessageKey", null),
    fmt("f", "en", "", null),
    fmt("f", "en", null, five),
    fmt("f", "en", null, null),
    // The formatter still works after each.
    fmt("f", "en", keys[0], null),
  ],
});

scenarios.push({
  name: "XMLMessageFormatter: the bundle reload, by Locale reference",
  steps: [
    { new: MF, desc: "()V", args: [], as: "f" },
    { get: "f", field: "fLocale" },
    { get: "f", field: "fResourceBundle" },
    // A null Locale first: the default bundle; fLocale stays null.
    fmt("f", null, keys[0], null),
    { get: "f", field: "fLocale" },
    { get: "f", field: "fResourceBundle", as: "b0" },
    // Null again: null == null, no reload.
    fmt("f", null, keys[0], null),
    locale("l1", "en", "US"),
    fmt("f", "l1", keys[0], null),
    { get: "f", field: "fLocale", as: "x1" },
    { same: ["x1", "l1"] },
    { get: "f", field: "fResourceBundle", as: "b1" },
    { same: ["b1", "b0"] },
    fmt("f", "l1", keys[0], five),
    { get: "f", field: "fLocale", as: "x2" },
    { same: ["x2", "l1"] },
    // Equal but distinct: != by reference, so fLocale becomes the new object.
    locale("l2", "en", "US"),
    fmt("f", "l2", keys[0], null),
    { get: "f", field: "fLocale", as: "x3" },
    { same: ["x3", "l2"] },
    { same: ["x3", "l1"] },
    // Null after a Locale: the bundle is kept and so is fLocale.
    fmt("f", null, keys[0], null),
    { get: "f", field: "fLocale", as: "x4" },
    { same: ["x4", "l2"] },
    // Another language: the base bundle again (Xerces ships no variants).
    locale("l3", "fr", "FR"),
    fmt("f", "l3", keys[0], five),
    { get: "f", field: "fLocale", as: "x5" },
    { same: ["x5", "l3"] },
    { get: "f", field: "fResourceBundle", as: "b3" },
    { same: ["b3", "b0"] },
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
