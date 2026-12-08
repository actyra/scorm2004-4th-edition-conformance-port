# Phase 2: the Content Package test's XML (Xerces, Saxon, JDOM)

Status: decided by the builder on 2026-12-08 under the user's standing instruction ("don't wait for my ok, I
will check it all at the end"), and listed in HANDOFF.md "Decisions made without asking". Nothing in this
note has been built yet. The main design (2026-12-03, section 5.5) says Phase 2 "needs its own design: XML
Schema validation strategy (Xerces messages)". This is that design.

## 1. What the CP test asks of the XML libraries

Measured from the constant pools (`ledger/jdk-surface.json`) of the ledger units tagged `test:cp`. The
scratch reader is port/.tools/xml-surface.mjs; it is not committed.

| Library (as shipped in `lib/`) | Members ADL refers to | ADL units that refer to them |
|---|---|---|
| Xerces-J **2.1.0** (`xercesImpl.jar`, 649 classes) | 7: `DOMParser()`, `parse(InputSource)`, `getDocument`, `setFeature`, `setProperty`, `setErrorHandler`, `TextImpl.isIgnorableWhitespace` | ADLDOMParser, SchemaValidationDOMParser |
| W3C DOM (`xml-apis.jar`) | 23 | ADLDOMParser, DOMTreeUtility, ContentPackageTester, ManifestHandler, ManifestMap, RollupManifest |
| SAX | 15 (`Attributes`, `InputSource`, `SAXParseException`, `DefaultHandler`) | 9 units, the SAX checkers among them |
| JAXP (`javax.xml`) | 7 (`SAXParserFactory`, `Transformer`, `SAXResult`, `StreamSource`) | ValidatorSaxParser, SchematronValidationDOMParser |
| JDOM (`jdom.jar`) | 21 | ManifestRootElementChecker, SchematronValidationDOMParser |
| Saxon **8.8** (`saxon8.jar`, 877 classes) | 2: `TransformerFactoryImpl()`, `newTransformer(Source)` | SchematronValidationDOMParser |
| Ant zip (`ant.jar`) | 7 (`ZipFile`, `ZipEntry`) | the two UnZipHandlers |

The versions come from the jars' own constants: `org/apache/xerces/impl/Version` holds "Xerces-J 2.1.0", and
`net/sf/saxon/Version` holds "8.8".

The API is thin, but the behavior behind it is not:

- **Xerces's messages reach the log verbatim.** SchemaValidationDOMParser turns on validation, schema
  validation and namespaces, turns off continue-after-fatal-error, and sets the package's
  `external-schemaLocation`. It reports every `error`, `fatalError` and `warning` as
  `getMessage() + " line: " + L + ", col: " + C`. So a 1:1 port needs Xerces 2.1.0's message text, its
  line and column for each message, and its order of messages.
- **The schemas are the package's, not a fixed set.** The schemaLocation pairs point at files in the
  package root, so the validator has to compile whatever XSDs a package brings, extension schemas
  included.
- **Saxon runs fixed input.** SchematronValidationDOMParser compiles one of four Schematron rule files
  (resources in adlvalidator.jar: ContentAggregationSchematron.xml, 68 rules and 1,255 asserts or reports;
  ResourceSchematron.xml, 12 and 194; IDRefCheckSchematron.xml, 1 and 4; SubmanifestSchematron.xml, 1 and
  4) through ADL's copies of the ISO skeleton (`iso_svrl.xsl`, `iso_schematron_skeleton.xsl`). It then runs
  the result over the manifest, and the SVRL output reaches SchematronResultContentHandler (translated in
  #52). The rules are `queryBinding="xslt2"`. Every function the rules call:
  - XPath: count, normalize-space, string-length, local-name, node and element tests, not, true, false,
    contains, starts-with, ends-with, string, concat, number, if/then/else;
  - extension calls back into ADL's own Java: `URIHandler:processWhitespace` (89), `isValidExtension` (8),
    `isURL` (2); `parser:isIdentifierUnique` (6), `checkHref` (2), `isIDUnique`,
    `isSCObjectiveIDValid`, `isSQReferencedObjectiveValid`; `ParameterHandler:checkParameters`,
    `checkHrefParameters`. These are ledger units and are translated anyway.

## 2. How much of Xerces the CP test can reach

`scripts/joda-slice.ts` (RTA over bytecode) was copied to scratch (port/.tools/xerces-slice.ts, from
port/.tools/make-xerces-slice.mjs) and pointed at xercesImpl.jar, with the org/apache/xerces references in
`ledger/jdk-surface.json` as entry points.

| Run | Classes (interfaces) | Methods | Bytecode instructions |
|---|---|---|---|
| Whole jar | 649 | 6,189 | 171,040 |
| Joda's rules unchanged | 172 (34) | 814 | 34,513 |
| **Plus Xerces's reflective construction** | **394 (67)** | **2,713** | **118,430** |
| **Loaded by the original over the 188 packages** (#84) | **347** | | |
| For scale: the Joda slice | 91 (6) | 751 | 13,599 |

The first run under-counts. `DOMParser()` gets its configuration from `ObjectFactory.createObject(...,
"org.apache.xerces.parsers.StandardParserConfiguration")` by `newInstance()`. Joda's rules mark a class named
by a string as instantiated but do not run its constructor, which is where the scanner, the entity manager,
the DTD validator and the schema validator are made. With "the no-argument constructor of a class a string
names runs" added, the scanner (XMLDocumentScannerImpl and its dispatchers, XMLEntityManager,
XMLEntityScanner), XMLMessageFormatter and the deferred DOM come in. RTA over-approximates, so the true size
is between the two runs.

**Measured from below (#84).** `oracle/cp-probe.js` runs ADL's own `org.adl.validator.Validator` the way
ContentPackageTester calls it (profile "contentaggregation", all nine checkers) over the 188 unmodified LMS
test packages, unpacked by `scripts/extract-lms-packages.ts`. It runs on Java 8 with `-verbose:class`, the
CP applet's archive list as the class path in its order, and that loader as the thread's context loader, as
the plug-in sets it. (The archive list also names xalan.jar and MetadataTest.jar, which the suite does not
ship.) Results:

- **347 Xerces classes load**, all from xercesImpl.jar. So option A's size is about 350 to 400 classes.
- **13 of them are not in the RTA slice**: the JAXP SAX path (SAXParserFactoryImpl, SAXParserImpl,
  JAXPConstants, SAXParser, AbstractSAXParser and its two proxies, EntityResolverWrapper), which Java finds
  through the jar's `META-INF/services` entry, and ObjectList, PSVIProvider, XSNamedMap,
  ShadowedSymbolTable and XMLGrammarPool. The committed slicer needs a services rule; the other five are to
  be explained by it before it is trusted. 60 classes of the RTA slice did not load on these valid inputs.
- **`SAXParserFactory.newInstance()` answers Xerces 2.1.0's `org.apache.xerces.jaxp.SAXParserFactoryImpl`
  from xercesImpl.jar**, not the JDK's internal parser. Confirmed, no longer assumed.
- **Only two parses validate**: SchemaValidationDOMParser, and ADLDOMParser when asked to validate. The
  well-formedness, required-files, resource-href, excess-baggage and unique-ID checkers parse through JAXP
  SAX, namespace-aware and not validating. ManifestRootElementChecker and the Schematron checkers parse
  through JDOM's SAXBuilder with its defaults, which do not validate.

**The original's schema verdict depends on w3.org.** Every one of the 188 packages' `imscp_v1p1.xsd` imports
`http://www.w3.org/2001/xml.xsd`, and Xerces fetches it on every validating parse. In the batch run the
first 28 packages (API through CM-13) passed SCHEMA_VALIDATION and the other 160 failed with the same four
Xerces messages, the first of them:

    src-import.0: Failed to read imported schema document 'http://www.w3.org/2001/xml.xsd'. line: 9, col: 116

CM-14, run again on its own, passed. So the failures are w3.org refusing repeated fetches, not the packages.
These four messages are the first Xerces 2.1.0 messages on record. The file w3.org serves today (8,836
bytes, SHA-256 `61960fb3131e38022caad5360e2f33a3382578ab3c80cd58bd74320ede61b20c`) has `Last-Modified:
Wed, 21 Jan 2009`, before the suite's April 2009 release, so it is the file the original read in use.

Decision: the fetch is pinned on both sides. The oracle answers that URL with those bytes (a local proxy;
ADL's code cannot be given a resolver). The port answers it from a copy bundled with the site, the same
bytes. The port does not reproduce w3.org's throttling, which depends on traffic and not on the package. A
network failure path (the four messages) stays reachable in the port only if a scenario asks for it.

The largest reached classes, by instructions: XSSimpleTypeDecl (4,290), XMLChar (2,901), the schema regular
expressions (RegexParser, RegularExpression, Token, RangeToken: about 9,700 together), URI (1,490),
AbstractDateTimeDV (1,259), XMLSchemaValidator, XSDHandler and the traversers.

## 3. Options considered

**A. Translate the reachable slice of Xerces-J 2.1.0** class for class, as the Joda slice was translated and
as the JDK shims are written from Java 8's code. Counted apart from ADL's ledger, like Joda.
- For: the only way to get Xerces's text, positions and message order for whatever schemas a package
  brings, and to prove it on every input class, not only on a corpus. It is also the precedent: the user
  chose "port, not shim" for Joda.
- Against: size. Between 2.5 and 9 times the Joda slice.

**B. Write a new XML Schema validator** that aims at Xerces's messages, proven on a corpus.
- For: smaller.
- Against: it is a different program. It matches Xerces only where the corpus looked, and the first package
  using a feature the corpus lacked would differ with nothing to flag it. The anti-goal ("fixing ADL's bugs
  or improving behavior") covers Xerces 2.1.0's own faults too, which a new validator would not have.

**C. Use an existing JavaScript or WebAssembly validator** (libxml2's xmllint built for WebAssembly) and map
its messages to Xerces's. Rejected: different verdicts as well as messages in XML Schema corners, and a
mapping table cannot make up positions or messages libxml2 does not produce.

**D. Run the original jar in a JVM in the browser** (a WebAssembly JVM). Rejected: not a port, it adds a
large third-party runtime, and it would make the CP test the one part of the suite that does not run on
the port's own code.

**For Saxon:** translating Saxon 8.8 (877 classes) to run four fixed files is out of proportion. Two smaller
options:
- **S1. A Schematron engine for these four files.** It implements what the compiled ISO skeleton does (for
  each pattern, the first matching rule fires on each node in document order, then its asserts and reports
  in order), with exactly the XPath 2.0 subset the rules use, and calls the translated ADL extension
  functions.
- **S2. Translate each rule by hand into TypeScript**, as the page scripts were.

S1 is smaller (about 1,450 asserts and reports would otherwise each be written by hand) and keeps the rule
files as data. A test pins the set of XPath constructs the rules use, so a construct the engine lacks cannot
slip in.

## 4. Decision

1. **Xerces: option A.** The slice of Xerces-J 2.1.0 is translated from its bytecode and decompiled source
   under `port/src/org/apache/xerces/`, with `@port` tags in a slice ledger of its own (as
   `ledger/joda-slice.json`). It is reported on its own line and not counted in ADL's 100%.
2. **Saxon: option S1**, a Schematron engine for ADL's four rule files. Saxon is not ported. The engine is a
   shim of Saxon's behavior on this input (the main design's non-goal: "the shim reproduces the used
   behavior"), and it is uncounted.
3. **JDOM, Jaxen and Ant zip:** shims of the members ADL uses, over the translated Xerces. JDOM's
   `SAXBuilder` and ADL's JAXP `SAXParserFactory` both parse with Xerces 2.1.0. One fixed Jaxen expression
   is used, `imscp:manifest/imscp:manifest`.

Why A, despite its size: the CP test's output for a package with schema errors is mostly Xerces's
messages. A port that reproduces ADL's code 1:1 but not those messages would not reproduce the CP test, and
the faithfulness rule (verdicts and every log message, quirks included) has no exception for third-party
text.

## 5. How it is proven

- **Oracle:** Java 8 (jre1.8.0_491, the existing oracle JVM) with ADL's lib/ jars, run through the same kind
  of replay harness as the earlier phases.
- **Recorded per input:** each ErrorHandler call (kind, message, line, column) in order; the DOM ADL's code
  reads; the SVRL events reaching SchematronResultContentHandler; the final ValidatorMessages.
- **Corpus:**
  - the manifests and schemas of the 188 LMS test packages;
  - the suite's `xml/xsd` controlling documents;
  - mutations generated from those (deterministic: a removed required element, a wrong type, a bad
    enumeration, out of order, undeclared or duplicate IDs, bad schemaLocation pairs, extension schemas,
    not well-formed input, encodings);
  - for the engine, inputs aimed at each assert.
- **Plants**, as before, in each translated subsystem and in the engine.
- **Slice bounds:** the RTA slice committed as a script (`scripts/xerces-slice.ts`, the Joda script
  generalized, with the reflective-constructor rule), checked from below by a loaded-classes run of the
  original over the corpus.
- **Network pinned:** `http://www.w3.org/2001/xml.xsd` answered with the bytes in section 2 on both sides.
- **The Schematron engine (S1)** is also checked on three things a corpus of valid and mutated manifests
  would not reach:
  - Saxon 8.8's dynamic errors. ADL turns any TransformerException into one generic message, so one XPath
    2.0 type error replaces the whole result;
  - the conversion of extension-call arguments. `processWhitespace(@x)` and the others, given an empty or
    a many-item sequence, behave as Saxon 8.8 converts them, not as XPath 1.0 would;
  - rule precedence within a pattern, as ADL's shipped `iso_schematron_skeleton.xsl` compiles it, not as
    the ISO text describes it.

## 6. Order of work (one PR each, merged once CI passes)

Reordered in #84 so the checkers that do not validate (section 2) run first, and the largest piece,
schema validation, comes last.

1. The probe of the original (#84: `oracle/cp-probe.js`, `scripts/extract-lms-packages.ts`); then the
   slice script with a services rule, checked against the loaded classes, and the parse-event oracle with
   the xml.xsd fetch pinned. No translation.
2. The scanner, entity manager, error reporter and XMLMessages: well-formedness and its messages.
3. The DOM built by DOMParser (AbstractDOMParser, the deferred DOM) and the W3C DOM members ADL reads; then
   ADLDOMParser and DOMTreeUtility, which are ADL units.
4. JAXP SAX and JDOM shims; then the SAX checkers.
5. The Schematron engine; then SchematronValidationDOMParser and the checkers that use it.
6. Datatypes: `impl/dv` and the schema regular expressions.
7. Schema loading (XMLSchemaLoader, XSDHandler, the traversers) and validation (XMLSchemaValidator, the
   content models); then SchemaValidationDOMParser.
8. ContentPackageDriver and ContentPackageTester, and the CP pages (D2), on the page host.

Steps 2 and 6 to 7 are each likely several PRs.

## 7. Open, for the user's review

- **Size.** Option A is the largest piece of the port: about 350 to 400 Xerces classes (347 load in the
  original's run). If the user prefers B for Xerces (a corpus-proven validator, uncounted), steps 2, 3, 6
  and 7 change.
- **Licensing.** The repository is public. A translation of Xerces is a derivative work of it, so it must
  carry the Apache notice: "This product includes software developed by the Apache Software Foundation". The
  2002 release's own LICENSE file is not in the jar. ADL's readme (CTS_Readme/licenseCopyright.html) credits
  Apache and points at the Apache License 2.0. Which license the 2.1.0 release text carries (Apache 1.1 or
  2.0) is to be checked against the release itself before the first translated file is committed; both
  allow this with the notice kept. Saxon is not mentioned in that readme, and Saxon is not translated here.
