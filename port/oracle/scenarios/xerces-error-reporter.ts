/**
 * Call scenarios for Xerces's XMLErrorReporter (step 2 part (b) of docs/design/cp-xml.md): the members the SAX
 * parse runs. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-error-reporter.ts > oracle/scenarios/xerces-error-reporter.json
 *   npm run oracle -- call oracle/scenarios/xerces-error-reporter.json oracle/golden/xerces-error-reporter.json
 *
 * The handler and the component manager are doubles that print to System.err (the scenario flag "err"), so each
 * report's method, domain, key and exception are compared. Where the branches part:
 * - each severity, one below and one above them (nothing is reported), and continue-after-fatal-error both ways;
 * - the domain's formatter: registered, replaced, and none, when the message is the domain, the key and the
 *   arguments (none, an empty array, one, several, null and a StringBuffer among them; a null domain is a
 *   NullPointerException from the Hashtable, a null key the text "null");
 * - the reporter's own locator against one passed in, and none;
 * - the handler: one set, and none, when a DefaultErrorHandler is made once and kept;
 * - reset: each answer of the manager, getFeature throwing (taken as false), getProperty throwing or giving
 *   what is not a handler (not caught), and no manager (a NullPointerException is not an XNIException);
 * - setFeature and setProperty: the name taken, another of Xerces's, a name outside Xerces's, and null.
 */
import type { Scenario, Step } from "./messages.ts";

const ER = "org.apache.xerces.impl.XMLErrorReporter";
const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const XML = "http://www.w3.org/TR/1998/REC-xml-19980210";
const NS = "http://www.w3.org/TR/1999/REC-xml-names-19990114";
const CONTINUE = "http://apache.org/xml/features/continue-after-fatal-error";
const HANDLER = "http://apache.org/xml/properties/internal/error-handler";

type Arg = string | null | { ref: string };
const reporter = (as = "r"): Step => ({ new: ER, desc: "()V", args: [], as });
const report = (domain: string | null, key: string | null, args: Arg[] | null, severity: number, r = "r"): Step => ({
  call: r,
  method: "reportError",
  desc: `(${S}${S}[${O}S)V`,
  args: [domain, key, args, severity],
});
const reportAt = (locator: string | null, domain: string | null, key: string | null, args: Arg[] | null, severity: number): Step => ({
  call: "r",
  method: "reportError",
  desc: `(Lorg/apache/xerces/xni/XMLLocator;${S}${S}[${O}S)V`,
  args: [locator === null ? null : { ref: locator }, domain, key, args, severity],
});
const setLocator = (l: string | null): Step => ({ call: "r", method: "setDocumentLocator", desc: "(Lorg/apache/xerces/xni/XMLLocator;)V", args: [l === null ? null : { ref: l }] });
const setLocale = (l: string | null): Step => ({ call: "r", method: "setLocale", desc: "(Ljava/util/Locale;)V", args: [l === null ? null : { ref: l }] });
const putFormatter = (domain: string | null, f: string | null): Step => ({
  call: "r",
  method: "putMessageFormatter",
  desc: `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`,
  args: [domain, f === null ? null : { ref: f }],
});
const getFormatter = (domain: string | null, as?: string): Step => ({ call: "r", method: "getMessageFormatter", desc: `(${S})Lorg/apache/xerces/util/MessageFormatter;`, args: [domain], ...(as === undefined ? {} : { as }) });
const setFeature = (name: string | null, v: boolean): Step => ({ call: "r", method: "setFeature", desc: `(${S}Z)V`, args: [name, v] });
const setProperty = (name: string | null, v: Arg): Step => ({ call: "r", method: "setProperty", desc: `(${S}${O})V`, args: [name, v] });
const reset = (m: string | null): Step => ({ call: "r", method: "reset", desc: "(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V", args: [m === null ? null : { ref: m }] });
const field = (f: string, as?: string): Step => ({ get: "r", field: f, ...(as === undefined ? {} : { as }) });
const handler: Step = { double: "xmlErrorHandler", as: "h" };
const locators: Step[] = [
  { double: "xmlLocator", as: "loc" },
  { double: "xmlLocatorBare", as: "bare" },
];

const scenarios: Scenario[] = [
  {
    name: "XMLErrorReporter: each severity, continuing after a fatal error and not",
    err: true,
    steps: [
      reporter(),
      ...locators,
      handler,
      { new: MF, desc: "()V", args: [], as: "f" },
      putFormatter(XML, "f"),
      setProperty(HANDLER, { ref: "h" }),
      setLocator("loc"),
      ...[0, 1, 2, 3, -1].map((s) => report(XML, "ETagRequired", ["title"], s)),
      setFeature(CONTINUE, true),
      field("fContinueAfterFatalError"),
      ...[0, 1, 2, 3].map((s) => report(XML, "ETagRequired", ["title"], s)),
      setFeature(CONTINUE, false),
      report(XML, "ETagRequired", ["title"], 2),
    ],
  },
  {
    name: "XMLErrorReporter: the locator",
    err: true,
    steps: [
      reporter(),
      ...locators,
      handler,
      setProperty(HANDLER, { ref: "h" }),
      field("fLocator"),
      report("d", "k", null, 1),
      setLocator("loc"),
      field("fLocator"),
      report("d", "k", null, 1),
      reportAt("bare", "d", "k", null, 1),
      reportAt(null, "d", "k", null, 1),
      // One passed in is not kept.
      report("d", "k", null, 1),
      setLocator(null),
      report("d", "k", null, 2),
    ],
  },
  {
    name: "XMLErrorReporter: a domain with no formatter",
    err: true,
    steps: [
      reporter(),
      handler,
      setProperty(HANDLER, { ref: "h" }),
      { stringBuffer: "buffer", as: "sb" },
      report("d", "k", null, 0),
      report("d", "k", [], 0),
      report("d", "k", ["a"], 0),
      report("d", "k", ["a", "b", "c"], 0),
      report("d", "k", [null, "b", null], 0),
      report("d", "k", [{ ref: "sb" }, "&?#"], 0),
      report("d", null, ["a"], 0),
      report("", "", ["", ""], 0),
      report(null, "k", ["a"], 0),
    ],
  },
  {
    name: "XMLErrorReporter: the formatters, by domain",
    err: true,
    steps: [
      reporter(),
      handler,
      setProperty(HANDLER, { ref: "h" }),
      { new: MF, desc: "()V", args: [], as: "f" },
      { new: MF, desc: "()V", args: [], as: "f2" },
      getFormatter(XML),
      getFormatter(null),
      putFormatter(null, "f"),
      putFormatter(XML, null),
      putFormatter(XML, "f"),
      getFormatter(XML, "g1"),
      { same: ["g1", "f"] },
      getFormatter(NS),
      report(XML, "ETagRequired", ["a"], 0),
      report(NS, "ETagRequired", ["a"], 0),
      putFormatter(XML, "f2"),
      getFormatter(XML, "g2"),
      { same: ["g2", "f2"] },
      { same: ["g2", "f"] },
      putFormatter(NS, "f"),
      getFormatter(NS, "g3"),
      { same: ["g3", "f"] },
      report(XML, "ETagRequired", null, 0),
      // What the formatter throws comes through, and nothing is reported.
      report(XML, "NoSuchMessageKey", ["a"], 0),
      report(XML, null, ["a"], 0),
    ],
  },
  {
    name: "XMLErrorReporter: the formatter is given the reporter's Locale",
    err: true,
    steps: [
      reporter(),
      handler,
      setProperty(HANDLER, { ref: "h" }),
      { new: MF, desc: "()V", args: [], as: "f" },
      putFormatter(XML, "f"),
      field("fLocale"),
      report(XML, "ETagRequired", ["a"], 0),
      { get: "f", field: "fLocale" },
      { new: "java.util.Locale", desc: `(${S}${S})V`, args: ["fr", "FR"], as: "l" },
      setLocale("l"),
      field("fLocale", "rl"),
      { same: ["rl", "l"] },
      report(XML, "ETagRequired", ["a"], 0),
      { get: "f", field: "fLocale", as: "fl" },
      { same: ["fl", "l"] },
      setLocale(null),
      field("fLocale"),
    ],
  },
  {
    name: "XMLErrorReporter: no handler",
    err: true,
    steps: [
      reporter(),
      ...locators,
      handler,
      setLocator("loc"),
      field("fDefaultErrorHandler"),
      // Even a severity that reports nothing makes the default handler.
      report("d", "k", ["a"], 3),
      field("fDefaultErrorHandler", "d1"),
      report("d", "k", ["a"], 0),
      report("d", "k", ["a"], 1),
      field("fDefaultErrorHandler", "d2"),
      { same: ["d1", "d2"] },
      report("d", "k", ["a"], 2),
      // DefaultErrorHandler throws a fatal error itself, so continuing does not help.
      setFeature(CONTINUE, true),
      report("d", "k", ["a"], 2),
      // The default handler is not the handler.
      field("fErrorHandler"),
      setProperty(HANDLER, { ref: "h" }),
      report("d", "k", ["a"], 2),
      setProperty(HANDLER, null),
      report("d", "k", ["a"], 1),
    ],
  },
  {
    name: "XMLErrorReporter: reset",
    err: true,
    steps: [
      reporter(),
      handler,
      { double: "xmlErrorHandler", as: "h2" },
      { stringBuffer: "not a handler", as: "sb" },
      { double: "xmlComponentManager", feature: true, property: { ref: "h" }, as: "on" },
      { double: "xmlComponentManager", feature: false, property: { ref: "h2" }, as: "off" },
      { double: "xmlComponentManager", feature: true, property: null, as: "noHandler" },
      { double: "xmlComponentManager", property: { ref: "h" }, as: "noFeature" },
      { double: "xmlComponentManager", feature: true, as: "noProperty" },
      { double: "xmlComponentManager", as: "nothing" },
      { double: "xmlComponentManager", feature: false, property: { ref: "sb" }, as: "notHandler" },
      ...["on", "off", "noHandler", "noFeature", "noProperty", "off", "noProperty", "nothing", "on", "notHandler", "on"].flatMap((m): Step[] => [reset(m), field("fContinueAfterFatalError"), field("fErrorHandler")]),
      field("fErrorHandler", "now"),
      { same: ["now", "h"] },
      { same: ["now", "h2"] },
      // No manager: continue-after-fatal-error stays true, so the catch did not take the NullPointerException.
      reset(null),
      field("fContinueAfterFatalError"),
      field("fErrorHandler"),
    ],
  },
  {
    name: "XMLErrorReporter: features and properties by name",
    err: true,
    steps: [
      reporter(),
      handler,
      field("fContinueAfterFatalError"),
      ...["http://apache.org/xml/features/", "http://apache.org/xml/features/continue-after-fatal-errors", "http://apache.org/xml/features/Continue-after-fatal-error", "continue-after-fatal-error", "http://xml.org/sax/features/continue-after-fatal-error", HANDLER, ""].flatMap((n): Step[] => [
        setFeature(n, true),
        field("fContinueAfterFatalError"),
      ]),
      setFeature(null, true),
      setFeature(CONTINUE, true),
      field("fContinueAfterFatalError"),
      ...["http://apache.org/xml/properties/", "http://apache.org/xml/properties/internal/error-reporter", "internal/error-handler", "http://apache.org/xml/features/internal/error-handler", CONTINUE, ""].flatMap((n): Step[] => [
        // A value that is no handler: only the handler's own name would cast it.
        setProperty(n, "text"),
        setProperty(n, { ref: "h" }),
        field("fErrorHandler"),
      ]),
      setProperty(null, { ref: "h" }),
      setProperty(HANDLER, "text"),
      field("fErrorHandler"),
      setProperty(HANDLER, { ref: "h" }),
      field("fErrorHandler", "now"),
      { same: ["now", "h"] },
      setProperty(HANDLER, "text"),
      field("fErrorHandler"),
      // ADL's SAX handler has methods named as an XMLErrorHandler's, and is not one; Xerces's own handler is.
      { new: "org.adl.validator.packagechecker.parsers.SchematronResultContentHandler", desc: "()V", args: [], as: "sax" },
      setProperty(HANDLER, { ref: "sax" }),
      { new: "org.apache.xerces.util.DefaultErrorHandler", desc: "()V", args: [], as: "deh" },
      setProperty(HANDLER, { ref: "deh" }),
      field("fErrorHandler"),
      setProperty(HANDLER, null),
      field("fErrorHandler"),
    ],
  },
  {
    name: "XMLErrorReporter: the recognized names, a copy each time",
    steps: [
      reporter(),
      ...(["Features", "Properties"] as const).flatMap((what): Step[] => {
        const get = (as: string): Step => ({ call: "r", method: `getRecognized${what}`, desc: `()[${S}`, args: [], as });
        const own: Step = { get: ER, field: `RECOGNIZED_${what.toUpperCase()}`, as: `own${what}` };
        return [get(`a${what}`), { element: `a${what}`, index: 0 }, get(`b${what}`), own, { same: [`a${what}`, `b${what}`] }, { same: [`a${what}`, `own${what}`] }];
      }),
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
