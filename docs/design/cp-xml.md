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

**The committed slice (#87).** `scripts/xerces-slice.ts` writes `ledger/xerces-slice.json`. It runs the RTA
engine the Joda slice uses, moved to `scripts/lib/rta.ts`; `ledger/joda-slice.json` regenerates through it byte
for byte. The analysis covers xercesImpl.jar and jdom.jar together, because the JDOM shim makes the calls into
Xerces that JDOM made. JDOM is reported apart.

| Run | Classes (interfaces) | Methods | Bytecode instructions |
|---|---|---|---|
| Whole xercesImpl.jar | 646 analysed (649 in the jar) | 6,189 | 171,040 |
| **Xerces slice (#87; #93 added 4 methods)** | **409 (72)** | **2,802** | **120,706** |
| Loaded by the original over the 188 packages, verifier off / on (#87) | 292 / 348 | | |
| JDOM, walked with it (#87) | 49 of 76 (4) | 390 | 12,114 |
| For scale: the Joda slice | 91 (6) | 751 | 13,599 |

How the slice is made, beyond the Joda rules:

- **Entry points.** These are ADL's references in `ledger/jdk-surface.json` on Xerces and JDOM classes. Also
  included are ADL's references on the JDK XML API types through which it holds Xerces objects:
  javax.xml.parsers, org.xml.sax and org.w3c.dom. There are 70 entry points, from 16 units. Saxon is not an
  entry, because the port replaces it (S1).
- **A class a String constant names runs its no-argument constructor.** This is ObjectFactory's
  `newInstance()`; see below.
- **Service lookups.** `SAXParserFactory.newInstance()`, `DocumentBuilderFactory.newInstance()` and
  `XMLReaderFactory.createXMLReader()` construct the class that the jar's `META-INF/services` entry names.
- **JDK bodies.** `ledger/jdk-xml-model.json` (`scripts/jdk-xml-model.ts`) is read from Java 8's rt.jar. It
  holds the supertypes of every JDK class that the jars or ADL name, and the calls made by the
  javax.xml.parsers factory and parser methods. Xerces's SAXParserImpl does not override
  `SAXParser.parse(InputSource, DefaultHandler)`. The JDK's body for it asks for the XMLReader, sets the four
  handlers and parses, and the analysis follows those calls as code.
- **JDOM's reflection.**
  - `SAXBuilder.createParser` calls `JAXPParserFactory.createParser` by reflection.
  - `SAXOutputter.createParser` makes the JAXP factory calls.
  - `XPath.newInstance` constructs JaxenXPath.

  Every reached method that reflects is listed in the slice's `reflection`, either with its rule or with the
  reason none is needed. A method with neither fails the build.
- **Shadowed types.** xercesImpl.jar's copies of org.w3c.dom types that rt.jar also has are not analysed,
  because the JVM loads rt.jar's. There are 3 of them. `org.w3c.dom.ls.DocumentLS` is not in rt.jar, so it is
  analysed.
- **Type-only classes.** A class that reached code names (new, checkcast, instanceof, an array of it, a member
  owner) is in the slice even when none of its code runs, because a translated cast needs the type. There are
  72 such Xerces classes.

**Checked from below** (`test/xerces-slice.test.ts`, against `oracle/xerces-loaded.json` from
`scripts/xerces-loaded.ts`, with xml.xsd pinned and all nine checkers passing all 188 packages):

- Every class the original loads from xercesImpl.jar is in the slice.
- Every class it loads from jdom.jar is in the slice except three. JDOMSource's DocumentReader, its superclass
  SAXOutputter, and JDOMLocator are reached only when Saxon calls `JDOMSource.getXMLReader()`. The test shows
  that one call reaches all three.
- With the verifier on (`oracle/xerces-loaded-verify.json`), three more classes load:
  - ObjectList and DataConversionException are named only by unreached methods of classes in the slice.
  - ShadowedSymbolTable is a field type that CoreDocumentImpl's constructor stores null into.

  None of the three loads without the verifier.
- Without the service lookups, SAXParserFactoryImpl and SAXParserImpl are lost. Seen red: with the rule
  dropped, the failure names SAXParserFactoryImpl.

The slice holds 117 Xerces classes that did not load on these valid inputs. RTA over-approximates: the
analysis cannot see that an error path or a feature branch is not taken.

**Before #87, in scratch.** The earlier counts came from a copy of the Joda script.

- With Joda's rules unchanged, the copy gave 172 classes (34 interfaces) and 34,513 instructions.
- With the constructor rule added, it gave 394 classes (67 interfaces) and 118,430 instructions.

The first of these under-counts. `DOMParser()` gets its configuration from `ObjectFactory.createObject(...,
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
  (With the fetch pinned and the verifier off, #87, 292 load; with it on, 348.)
- **13 of them are not in the scratch RTA slice**:
  - the JAXP SAX path (SAXParserFactoryImpl, SAXParserImpl, JAXPConstants, SAXParser, AbstractSAXParser and
    its two proxies, EntityResolverWrapper), which Java finds through the jar's `META-INF/services` entry;
  - ObjectList, PSVIProvider, XSNamedMap, ShadowedSymbolTable and XMLGrammarPool.

  The committed slicer (#87, above) explains each of them:
  - The services rule covers the JAXP SAX path, and PSVIProvider as an interface of AbstractSAXParser.
  - XSNamedMap and XMLGrammarPool are type-only classes.
  - ObjectList and ShadowedSymbolTable load only with the verifier on.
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
   `SAXBuilder` and ADL's JAXP `SAXParserFactory` both parse with Xerces 2.1.0. ADL's Jaxen
   expressions are fixed paths, but four of them hold identifiers from the manifest, between single quotes (step 5).

4. **Types named only in descriptors** (decided in #87). CoreDocumentImpl's `fSymbolTable` is declared as
   ShadowedSymbolTable, which is not in the slice. No code of ShadowedSymbolTable runs, and the field only
   ever holds null. The translation keeps the declared type's name, as a type-only class in the slice with
   no members. The slicer gains that rule at the first translated file that needs it (step 3), checked
   against the descriptors of the reached members.
   - Why: a 1:1 translation keeps Java's declarations, and a type-only class carries no code.
   - Typing the field as the nearest supertype in the slice (SymbolTable) was rejected, because it would
     rename a declaration.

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
- **Slice bounds:** the RTA slice is committed as a script (`scripts/xerces-slice.ts`, #87; section 2). It
  is checked from below by loaded-classes runs of the original over the 188 packages, with the verifier off
  and on.
- **Network pinned:** `http://www.w3.org/2001/xml.xsd` answered with the bytes in section 2 on both sides.
- **The parse oracle (#88).** `oracle/cp-parse.js` is driven by `scripts/cp-parse-golden.ts` and writes
  `oracle/cp-parse.golden.json`. Its corpus is the 188 packages plus 27 mutations of CM-01 (`scripts/cp-parse-corpus.ts`):
  well-formedness faults, encodings, the XML declaration, and the package in a folder whose name has `#`
  and `%`.

  It records the three ways ADL's code parses a manifest:
  - WellformednessSaxParser, as WellformednessChecker runs it;
  - SchemaValidationDOMParser, with SchemaHandler's schemaLocation list, as SchemaValidationChecker runs it;
  - ADLDOMParser.parseForWellformedness(path, true, false), as ContentPackageTester runs it.

  The first two read PackageProcessor's paths from CheckerStateData, as their checkers do: the folder
  escaped by URIHandler.escapeSpecialCharacters, which the SAX parsers decode again. ContentPackageTester
  gives ADLDOMParser its own base directory, unescaped, and so does the oracle.

  It also records the Validator as a whole.

  - **The ErrorHandler boundary.** Each recorder is a `Java.extend` subclass of ADL's own class. Its handler
    records the call and then runs ADL's method. ADL configures the parser itself, and none of ADL's
    handlers throws (their bytecode has no athrow), so the recorded sequence is the original's.
  - **What the recorders capture.**
    - System.err is captured around each step. Where ADL set no ErrorHandler, which is the case for an empty
      schemaLocation, Xerces's default handler prints `[Fatal Error] :L:C: message` there.
    - The Validator runs first for each package. A run of the Validator alone and a run of the parses alone
      give the same records, so neither half changes the other.
  - **Determinism.** Two runs must be byte-identical. The corpus path is written `{corpus}`, and a path the
    normalization misses fails the run.
  - **Text survives the JVM's charset.** The oracle prints each record as ASCII JSON, with every character
    above U+007E escaped. System.err is captured and read in the JVM's default charset, because Xerces's
    default handler wraps System.err in its own PrintWriter, which encodes with it.
  - **The JVM's default charset is pinned to Cp1252**, the default of a US-English Windows machine. ADL's
    FileHandler reads a file with no byte order mark through FileReader, so the charset decides how such a
    file is decoded, and its declared encoding is not used. WF-26 shows it: a UTF-8 manifest with
    "O with diaeresis" in an attribute name is not well-formed here, because C3 96 read as Cp1252 is
    A-tilde and U+2013, and U+2013 may not appear in a name. With UTF-8 as the default charset it parses.
  - **What the original does with the mutations.**
    - An empty manifest makes validate() throw IllegalArgumentException.
    - WF-14 to WF-16 parse as well-formed: a UTF-16 declaration over single-byte content, a UTF-16LE byte
      order mark with UTF-8 declared, and bytes that are not UTF-8. After that, ManifestRootElementChecker
      throws a NullPointerException.
  - **Size.** The Schematron checker's messages are kept as a count and a SHA-256, because step 5 records
    them. The golden is 0.7 MB.
  - **Plants.** `scripts/plants-cp-parse.mjs` plants 10 faults in the oracle and the harness. Each one
    records the golden again and must make the recording or the test fail.
  - **Checks.** `test/cp-parse.test.ts` checks that the golden holds together:
    - each handler message is its event's text with line and column;
    - every other message is a String constant of that ADL class;
    - the SAX and DOM parses report the same fatal errors;
    - the checkers carry the parses' messages.
- **The content oracle (#90).** The parse golden pins errors, not content: a scanner that delivered the
  wrong characters or attributes would still match it. `oracle/cp-content.js`, driven by
  `scripts/cp-content-golden.ts`, writes `oracle/cp-content.golden.json` over the same 215 inputs, run the
  same way (the same flags, two byte-identical runs, the xml.xsd proxy, which no parse here calls).
  - **SAX.** Every call ADL's SAX parse delivers, with the Locator's line and column at the call: a
    `Java.extend` of WellformednessSaxParser that also implements LexicalHandler and DeclHandler, records,
    and runs ADL's method. The lexical and declaration handlers are set on ADL's own SAXParser (its
    protected `mParser`), so comments, CDATA, the DTD and entity boundaries are recorded too. The path is
    PackageProcessor's, as for the parse oracle.
  - **ADL's DOM.** ADLDOMParser.parseForWellformedness(path, true, false), walked whole. ADL prunes this
    Document in place before returning it (setDocumentAttribute calls pruneTree when the document is
    well-formed): whitespace-only text, comments and extension elements go. This is the tree step 3's
    ADLDOMParser must give.
  - **Xerces's DOM.** A DOMParser set up as ADLDOMParser's configureParser sets its own when not
    validating, given ADL FileHandler's InputSource for the same path: the tree before pruning, which step
    3's DOMParser must give, and its ErrorHandler calls. That tree is, node for node, the one the SAX stream
    describes (`test/lib/sax-tree.ts` rebuilds it, partial trees of malformed inputs included), so the golden
    keeps only its SHA-256. The golden is 7.8 MB.
  - **Checks.** `test/cp-content.test.ts`: each SAX stream nests and ends at endDocument or at its fatal
    error; the Locator never moves back (it reports -1 only inside an internal entity); the errors, results
    and exceptions are the parse golden's; the Xerces DOM is the SAX tree; ADL's DOM exists exactly for the
    inputs the parse golden finds well-formed and is the Xerces DOM pruned. `scripts/plants-cp-content.mjs`
    plants 11 faults in the oracle.
- **The SAX parse's classes (#90, widened in #91).** `scripts/sax-loaded.ts` runs `oracle/sax-loaded.js`
  with `-verbose:class` over all 215 inputs of the parse corpus and writes `oracle/sax-loaded.json`: the Xerces
  classes each input's parse loads first, sorted (the set is stable, the load order is not). Only the parse
  sits between the probe's markers; no Xerces class loads outside them. Two runs:
  - **Verifier off: 115 classes**, the ones whose code runs. The first package parsed loads 104; WF-01, the
    first malformed input, 2 exceptions; WF-22's internal DTD subset 9, DTDGrammar and the internal entity
    among them. This is step 2's class set.
  - **Verifier on: 134**, the same 115 plus 19 the verifier loads only to check assignments: the byte
    readers (ASCIIReader, UTF8Reader, UCSReader, RewindableInputStream), the DTD content models, some
    exceptions. #90 measured three inputs with the verifier on and called the 134 the set to translate; it
    is not.
  - **No Xerces byte reader runs.** ADL's FileHandler always gives Xerces a Reader (a FileReader, an
    InputStreamReader over a charset it chose, or a StringReader), never a byte stream, so the encoding
    inputs (WF-14 to WF-16) load nothing the others do not.
  - JAXP's SAXParser runs on StandardParserConfiguration, a DTDConfiguration that adds the schema validator
    only when the schema feature is on, which ADL's SAX parse does not set: so the DTD validator, the DTD
    processor and the DTD datatype validators run for a manifest that has no DTD. No schema class loads.
  - `test/sax-loaded.test.ts` pins this; `scripts/sax-jdk.ts` derives part (a)'s list from it (section 6);
    `scripts/plants-sax-loaded.mjs` plants 7 faults across the probe, its harness and the list.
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
   slice script with a services rule, checked against the loaded classes (#87); then the parse-event oracle
   with the xml.xsd fetch pinned (#88; section 5). No translation. Then the licensing (#89), and the
   content oracle and the SAX parse's class set (#90; section 5).
2. The scanner, entity manager, error reporter and XMLMessages: well-formedness and its messages. The
   115 classes whose code runs in `oracle/sax-loaded.json` (verifier off), translated in four parts, each
   closed by its own checks:
   - (a) the gate (#92). The slice's xercesImpl.jar classes join the ledger as library units
     ("xerces-j-2.1.0"), as Joda's did, and `test/jdk-surface.test.ts` holds every translated Xerces member
     to the JDK members its own code references, read from the jar member by member: a class is translated
     in parts (some members in step 2, the rest in step 7), so it is never held to the whole class's list.
     A shim lands in the part whose translated members reference it, with its Java 8 evidence, as Joda's
     did. `ledger/sax-jdk-todo.json` (`npm run sax-jdk`; #91) stays as a ceiling, not a work list: it is
     the slice's per-class references, which reach past the SAX parse (the byte readers' InputStream calls,
     SAX1's DocumentHandler, URL for external entities), 101 of 176 not shimmed. (`ledger/jdk-surface.json`
     lists ADL's own references, not Xerces's; #90 named it here by mistake.)
   - before (b), which members each class contributes (#93): the slice's members come from the whole CP
     test's entry points, schema validation included, and the coverage gate would need Java 8 scenarios for
     every branch of every member translated. `scripts/sax-touched.ts` records the methods the SAX parse
     executes: `oracle/SaxParseDriver.java` (compiled for Java 8) runs the parse as `oracle/sax-loaded.js`
     does, PackageProcessor's path included, under `oracle/XercesTouched.java`, a JDI tracer on a newer JDK
     that sets a breakpoint on each Xerces method as its class is prepared and deletes it on the first hit.
     `oracle/sax-touched.json`: 476 methods in 82 classes, keyed as the slice keys them; the other 33 of the
     115 classes are interfaces with no code. (hprof could not do this: it cannot run under Nashorn, and on a
     plain driver it names methods without their signatures and drops those below its time cutoff;
     `-XX:+LogTouchedMethods` is not in 8u491.) The record found the slice unsound: AccessController runs
     the action it is given, and the slice did not hold SecuritySupport12's four `run()` methods;
     `scripts/xerces-slice.ts` now has that callback. The record says which methods ran, not which branches:
     the branches of a translated method the corpus does not take still need recorded Java 8 scenarios.
   - (b) the leaves, each driven by call scenarios recorded on Java 8: XMLChar over every code point,
     XMLMessageFormatter over every key of XMLMessages.properties and a missing one, SymbolTable,
     XMLString, XMLStringBuffer, QName, XMLErrorReporter, XMLParseException. Each takes only its members in
     `oracle/sax-touched.json` (translation-conventions.md section 2). Names first (#94: Xerces joins
     `ledger/ts-names.json`). XMLChar (#95): its static initializer, CHARS and seven predicates. Rather than
     a call per code point, the scenarios read CHARS whole (the call oracle's canon "bytes": all 65,536
     bytes, every mask) and call each predicate where its branches part, -1 and Integer.MIN_VALUE included
     (ArrayIndexOutOfBoundsException from the table read; the port reads it through `at()`). SymbolTable
     with its Entry, XMLString, XMLStringBuffer and QName (#97), after the char convention
     (translation-conventions.md section 4: a char is a number, a char[] a Uint16Array, with the shims of
     `src/java/chars.ts` checked by jdk-oracle case "chars"). Their scenarios collide every symbol in a
     one-bucket table, wrap the hash past 2^31, read each bucket's chain back, grow buffers by each append,
     and throw where Java throws; a zero-size table's `/ by zero` brought `javaIntRem`. Every ledger entry a
     translated Xerces member relies on now names that class (`test/jdk-surface.test.ts`). Before
     XMLMessageFormatter, its bundle (#99): `ledger/xerces-slice.json` lists the jar's resources the slice
     can open, a file whose path is a slice class's String constant as written or as a bundle base name
     (five message bundles; XMLMessages.properties by XMLMessageFormatter's base name). They join the
     ledger as resource units and are carried byte for byte (`scripts/carry-resources.ts`), and jdk-oracle
     case "properties" parses each whole on Java 8 and in the port, key for key. XMLMessageFormatter (#100):
     its two members and MessageFormat's shim (jdk-oracle case "messageFormat"); every XMLMessages value
     formats on Java 8 without throwing, so its FormatFailed catch is exempted as dead, as is its
     `string2 == null` block; the bundle reload compares Locales by reference (`ledger/xerces-identity.json`).
     XNIException and XMLParseException (#101): library exception classes (runtime.ts HIERARCHY and PACKAGE,
     held to the class files by `test/jdk-surface.test.ts`), split to the members the parse runs, with the
     XMLLocator and XMLResourceIdentifier interfaces they read through. The call oracle's `xmlLocator` double
     gives a distinct value per getter, so each copied field is told apart. #102 makes both classes whole
     (translation-conventions.md section 2, the members translated early): XMLParseException.toString(),
     which the parse does not run but the harness needs to record a thrown one, and the constructors taking
     an Exception, which its null-message branch reads; it keeps the original's doubled public id and the
     missing null check of the three-argument constructor. The Xerces gate tests' example gap moved to
     ListDatatypeValidator's StringTokenizer. DefaultErrorHandler (#103), which reportError falls back to when no
     handler is set: the parse sets one, so it does not run there, but the class is in the record of the whole
     CP test and the fallback is live, so it is translated, not exempted. It prints to System.err through a
     PrintWriter, so #103 brings the PrintWriter shim (jdk-oracle case "printWriter", both buffers) and an
     opt-in System.err capture in both harnesses (the scenario flag "err"); its scenarios record what each
     report prints, and the text a null exception leaves in the PrintWriter's buffer until the next flush.
     XMLErrorReporter (#107): the members the parse runs, with the MessageFormatter, XMLComponent and
     XMLComponentManager interfaces; its scenarios report through a handler double and reset from a manager
     double, which print to System.err. The messages it formats were to be compared here with the ones the
     parse golden records, but the keys and arguments come from the scanners, so that comparison is part (d)'s,
     whose errors must be the parse golden's. This is the last of the leaves;
   - (c) the entity manager's members the SAX parse runs. Until #108 this said the byte readers come with step 7,
     since none of them runs here (section 5). But a translated method is translated whole, and 100% of its
     branches are covered: a branch no corpus input takes, which calls a method the parse does not run, needs
     that method too. `scripts/xerces-open-calls.ts` lists them from the bytecode: for the entity manager 63
     methods (2,464 instructions), 35 of them Xerces's URI, the others the byte stream and external entity
     branches: createReader, with UTF8Reader, ASCIIReader, UCSReader, RewindableInputStream, EncodingMap and
     the two encoding-name tests of XMLChar. (A reader's own read() methods are called through java.io.Reader,
     so the script does not list them, and they are needed too.) Schema loading runs most of these in step 7
     (#87's record of the whole CP test), so this is work brought forward, not added; the alternative was a
     stub the coverage gate skips. For the whole parse, part (d)'s members included, the list is 338 methods,
     9,747 instructions. In order:
     - #108: URI with its MalformedURIException, XMLResourceIdentifierImpl and XMLEntityDecl, each whole. URI's
       scenarios make it from texts, components and a base, judge every ASCII character in each place one is
       judged, and keep what is particular to this version: a port too large for an int is no port, and an
       address is judged on its untrimmed text. This is not java.net.URI (`src/java/net/URI.ts`);
     - #109: UTF8Reader, ASCIIReader and UCSReader, XMLInputSource, EncodingMap and XMLChar's two encoding-name
       tests. A reader reads from a stream double on both sides that gives each bulk read a scripted count, so a
       character is split between a bulk read and the single-byte reads that finish it, or between two calls. Kept
       as the original has them: ASCIIReader refuses no byte (it tests a signed byte for being over 128) and gives
       a byte from 0x80 up as the character 0xFF80 up; UCSReader stores the byte that completes an odd count one
       place too far, so that character takes a stale byte and a full buffer is overrun; UTF8Reader writes a
       surrogate held over at n + 1. The readers' `read` overloads take the shims' names (`read$CII`,
       `read$BII`; translation-conventions.md section 3). RewindableInputStream comes with the entity manager: it is
       an inner class whose bulk read asks the manager's current entity;
     - #110: java.io.InputStreamReader(InputStream, String), which createReader makes for an encoding it has no reader
       of its own for. It is Java 8's StreamDecoder, and its stream's available() decides whether a read reads on, so
       its scenarios run through the inputStream double, which now answers available() from a script too. Only the
       81 Java names EncodingMap gives reach it, since nothing sets allow-java-encodings; oracle/jdk-charsets.json
       records what Java 8 does with each. The port decodes 65 single-byte charsets and the three UTF-16 names, throws
       UnsupportedEncodingException for CP924 as Java 8 does, and refuses the other 12 with a plain Error. The suite's
       own schemas are UTF-8, so a user's package whose schemas are in a multi-byte charset is where the refusal shows;
     - #111: the other JDK members the manager and its scanner call: StringReader(String), for an internal entity's
       text; Stack (new, push, pop), the entity stack; Hashtable.keys and clear; Locale.ENGLISH and
       String.toUpperCase(Locale), with which the manager cases an encoding name; EOFException(); and ledger entries
       for Reader.read(char[], int, int) and close, which dispatch to the readers above. StringReader is recorded
       through the call oracle, the rest as jdk-oracle cases;
     - #112: URL(String) and openStream for file: URLs. On the SAX path ADL hands Xerces the document as a Reader
       with no system ID (ValidatorSaxParser, FileHandler), so a URL is opened only for an external DTD subset or an
       external entity, resolved against the working folder. ADL sets neither load-external-dtd nor an entity
       resolver (none in the decompiled adlvalidator), and Xerces's XMLDocumentScannerImpl defaults
       fLoadExternalDTD to true, so an external subset is read; the schema-validating DOM parse of step 3 opens every
       XSD it reads through one, since ADLDOMParser names them by file:/// URLs. Java 8's URL parse is carried
       whole (jdk-oracle case "url"), its percent-decoding too ("parseDecode"), and openStream gives Java's
       BufferedInputStream over FileInputStream through the host's files, so a missing DTD is Java's
       FileNotFoundException, an IOException, which ValidatorSaxParser.performParse catches. Refused with a plain
       Error: other protocols (http: is a network fetch), a file: URL with a host or a UNC path, a path relative to
       the working folder, and a folder (Java lists it). The stream is recorded through the call oracle, whose seeds now take
       bytes as hex, so every byte value is read;
     - #113: what the entity manager needs first, and the harness it will be recorded with, so that a replay that
       differs in the manager's PR is the manager's. XMLConfigurationException (the members the slice lists), the
       XMLEntityHandler and XMLEntityResolver interfaces, ValidationManager but for the two members that take a
       ValidationState (part (d)), and XMLErrorReporter.getLocale, which createReader calls. The component manager
       double answers by name, and "xce" throws XMLConfigurationException, which the manager's reset catches around
       seven of its nine reads; an entity handler and an entity resolver double print what they are given; the
       stream double's close can throw, for closeReaders' catch; a scenario sets user.dir with "userDir" on both
       sides, and the oracle refuses to record a scenario whose records mention its own working folder;
     - #114: XMLEntityManager whole, with its nested Entity, ExternalEntity, InternalEntity, ScannedEntity and
       RewindableInputStream, the constructors of XMLEntityScanner and EntityScanner (the manager calls no other
       scanner member), and Java 8's InputStream.skip for a stream that does not override it. 15 scenarios
       (1375 steps) recorded on Java 8 reach every branch but four dead in the original: startEntity's
       `n == 4` else (the probe loop always reaches 4), expandSystemId's null test of a constructed URI, and
       its two SecurityException catches. The replay caught one decompiler error: CFR prints expandSystemId
       without the else after the test of a base id holding ':', so that both URIs are built; Vineflower, the
       bytecode and the recorded results have the else, and the translation follows them. The manager's
       known bugs are kept (the null entity's name read once it is found, endEntity with nothing current,
       new URL(null) for a source with no stream and no id). The slice gains RewindableInputStream.available,
       which InputStreamReader.ready calls back (4454 Xerces members);
     - #115: the entity scanner's other members, so EntityScanner is whole, and XMLEntityScanner declares the
       nineteen abstract methods its javap lists and implements XMLLocator. The scanner follows Vineflower
       (checked against the bytecode where the two decompilers part), as the manager's expandSystemId does.
       14 scenarios (3402 steps) recorded on Java 8 drive every member through the manager that owns it: line
       ends in external and internal entities, the 64-char load edges, a buffer that doubles (a small buffer
       read in chunks, and a 2100-char name in the default one), the end of an entity going back to the one
       below and the document's end (EOFException), a read of 0, setEncoding's arms, and the locator getters
       down the stack, with the scanner as the error reporter's locator. Some effects are seen only in what a
       later step reads: the char kept in ch[0] before a load (the buffer is recorded), the count scanData sets
       before a read of 0, and the reader setEncoding keeps, which has read ahead of the scanner (a new one
       would start further on in the stream). The scanner's known bugs are kept:
       scanData sets the entity's count in its '\n' arm only, and getLineNumber and getColumnNumber stop their
       search of the stack at index 1, so the bottom entity is never asked;
   - (d) the scanners, the namespace binder, the DTD validator and StandardParserConfiguration, closed
     against both goldens: the port's SAX parse must give the content golden's SAX record and the parse
     golden's errors for all 215 inputs. Measured in #116:
     - **What it translates.** 348 of the 476 methods the SAX parse ran are open, in 62 classes. Each is
       translated whole, so what their bytecode can call comes too (translation-conventions.md section 2):
       `npm run sax-frontier` takes that to a fixpoint, 649 methods in 83 classes at #117, with their fields and the
       interface declarations they call through. (#116 counted 629: it did not yet follow the calls of members
       already translated, nor initialize the classes they reach.) The touched record already covers all 215 inputs
       (`scripts/sax-touched.ts` writes the same corpus as the goldens). The slice's own RTA from the
       touched methods is no measure: it follows every branch, and reaches 4064 of the 4097 open members.
     - **One held arm.** The only crossing into a later step is StandardParserConfiguration.configurePipeline's
       arm for the schema validation feature, which builds XMLSchemaValidator and XSMessageFormatter: 1107
       members in 105 classes, steps 6 and 7. Only SchemaValidationDOMParser, a step 7 parse, sets the
       feature, so the arm is held for step 7 (translation-conventions.md section 2, "Held arms").
     - **The jar's services.** xercesImpl.jar has three META-INF/services entries (DocumentBuilderFactory,
       SAXParserFactory, org.xml.sax.driver), all in the slice already; none names a parser configuration,
       so ObjectFactory falls back to its default class after its system property, jaxp.properties and
       classpath lookups, which the configuration PR models as host facts.
     - **The finish line.** The content golden's SAX record is ADL's WellformednessSaxParser's calls, with
       the Locator, and the lexical and declaration handlers' calls; the parse golden's are its
       ErrorHandler's. WellformednessSaxParser is ADL's (step 4), so (d) closed with a port-side driver that
       configured JAXP's SAXParser as WellformednessSaxParser does and recorded the same calls, compared with
       both goldens for all 215 inputs; since step 4 the same test runs WellformednessSaxParser itself. The DOM records are step 3's, the schema records step 7's.
     - **The PRs**, each closed by call scenarios recorded on Java 8, at 100% coverage, with plants (method
       counts from `npm run sax-frontier` at #117). The harness has no pull request of its own: a call double
       comes with the first class pull request whose methods call through its interface, so a recorded
       scenario drives it from the start (#117; the utilities call no document, DTD, content model or SAX
       handler, by their bytecode).
       1. #116: this plan, the held-arm convention, `scripts/sax-frontier.ts`, and the parity PDF made again
          whenever the page changes;
       2. #117: `test/xerces-split.test.ts`, which holds every split Xerces class to `saxRequired()`, and what
          that adds to classes already split: XMLChar's surrogate, markup, public id and name tests, QName's
          two constructors, and XMLString's clear and equals(String); the replay records a char return;
       3. #118: the utilities (68): XMLAttributesImpl, NamespaceSupport and its Context, AugmentationsImpl and
          its containers, XMLSymbols, ValidationState, ValidationManager's two others (which makes it whole),
          ParserConfigurationSettings, and the XNI interfaces they implement (XMLAttributes, Augmentations,
          NamespaceContext, ValidationContext, EntityState), with the entityState double on both sides. The
          identity scan now covers every translated Xerces method, which added two sites, and XMLAttributesImpl's
          getIndex, getValue and setValue take their family's names, outside the JDK-overload conflicts;
       4. #119: calls on JDK owners in the fixpoint (translation-conventions.md section 2): a Xerces call on a
          JDK owner dispatches to Xerces overrides, through the JDK's superclasses, with what the JDK's body
          calls back (a Hashtable key's hashCode and equals, which DFAContentModel's CMStateSet keys need).
          It added 37 members and removed none; QName's hashCode, equals and toString and AugmentationsImpl's
          two toStrings come with it, with their replay, and QName.equals adds three identity sites;
       5. #120: the DTD datatypes and content models, 80 methods in 23 classes, each whole: DTDDVFactory and its
          implementation, the seven DTD datatype validators and their exceptions (DatatypeException's
          getMessage among them, which a call on Throwable reaches), the CM nodes (CMAny's and CMLeaf's
          toString too), CMStateSet (its hashCode, equals, isSameSet and toString too), DFAContentModel,
          MixedContentModel and SimpleContentModel. (This entry said 79 at #119; `saxRequired()` and the
          slice both give 80 for these classes at #120, and neither's inputs changed in between, so the 79
          is not reproduced.) 16 scenarios (1543 steps) recorded on Java 8. Kept as the original has them:
          MixedContentModel's wildcard arms read the child at the loop index, not at the offset, in both
          loops; ENTITY's table entry is a second validator, not the one ENTITIES wraps; CMNode caches a
          set sized by fMaxStates when first asked, so a node reused after setMaxStates throws VAL_CMSI.
          DTDDVFactory.getInstance(String) names its class by a String, so `JavaClass.forName` now finds a
          translated class whose module is loaded (translation-conventions.md section 3). The Xerces gate tests' example
          gap moved from ListDatatypeValidator's StringTokenizer, shimmed here, to DoubleDV's Double.valueOf (step 6);
       6. #121: the DTD grammar, 116 methods in 10 classes, each whole (112, and XMLContentSpec's equals and
          hashCode and XMLDTDDescription's equals and getGrammarType since #119): DTDGrammar (82) with its
          QNameHashtable (4) and ChildrenList (2, one the synthetic constructor, inlined), DTDGrammarBucket
          (8), XMLDTDDescription (6), XMLContentSpec (5), XMLSimpleType (4), XMLAttributeDecl,
          XMLNotationDecl (2 each) and XMLElementDecl (1), and the four XNI interfaces they implement
          (XMLDTDHandler, XMLDTDContentModelHandler, Grammar, XMLGrammarDescription). Twelve DTDGrammar
          methods are outside the slice (the print methods among them). 14 scenarios (2176 steps) recorded on
          Java 8. Kept as the original has them: a mixed element's content spec is its depth-1 node, so the
          #PCDATA leaf elementDecl adds is left out of it (`(#PCDATA|em|b|i)*` reads back as `(em|b|i)`);
          getElementContentModelValidator reads the stored type without the list flag's mask, which
          getElementDecl applies, so an element stored with the flag throws; attributeDecl's unused Hashtable
          throws NullPointerException for a NOTATION or ENUMERATION with no enumeration; buildSyntaxTree tests
          type 2 twice; XMLDTDDescription.equals is not symmetric. Two methods add three identity sites
          (getAttributeDeclIndex, XMLContentSpec.equals; QNameHashtable's two were classified at #119), and
          three arms of getContentSpecAsString and appendContentSpec are dead in the original (a null value
          with a null otherValue is taken by the first test), as is XMLDTDDescription.equals's grammar-type
          test (the slice has no other XMLGrammarDescription, and nothing extends XMLDTDDescription). Cast
          row C31;
       7. #122: XMLDTDProcessor (43 methods, every field but fLocale, which nothing reads or writes) and
          XMLDTDValidator (41 methods, 48 fields; getDocumentHandler, getDocumentSource and invalidStandaloneAttDef
          are outside the slice), each whole, with the XNI interfaces they implement or call (XMLDocumentHandler,
          XMLGrammarPool, XMLDocumentSource, XMLDTDSource, XMLDTDContentModelSource and the three filters), and
          three doubles on both sides (xniSink, every document, DTD and content model event printed as it
          arrives; xmlGrammarPool; xmlDocumentSource). JavaStringBuffer gains setLength and charAt (jdk-oracle
          case stringBufferOps), and the replay converts each element of an object array as the oracle does, so
          an enumeration can pass the scanner's symbols. 19 scenarios (3539 steps) recorded on Java 8 through the
          parser's pipeline (a real error reporter, symbol table, validation manager and datatype validator
          factory). Kept as the original has them: an endElement with no element open is FWK008, but after a
          validated document (reset leaves fPerformValidation set) ArrayIndexOutOfBoundsException -1;
          normalizeDefaultAttrValue keeps a single trailing space and gives an all-space default length -1; an
          "&" with no ";" in a standalone document's attribute value is StringIndexOutOfBoundsException, and an
          external entity declared in the internal subset is a NullPointerException in the recursion; endDTD
          leaves the ID and NOTATION tables null, so a declaration after it throws; validateDTDattribute passes
          its StringBuffer as a message argument; the undeclared notations come out in the Hashtables' order.
          The Processor's fPerformValidation is never written (javap), so startParameterEntity's standalone
          check is dead in the original and exempted. attributeDecl adds 20 identity sites and
          validateDTDattribute one. Cast row C32. init's printStackTrace prints toString without the frames,
          so the scenario that reaches it does not record System.err; startElement and endElement keep their
          bare names (names.test.ts OUTSIDE_CONFLICTS: the conflicts are SAX1's and SAX2's in
          org.apache.xml.serialize, not this family's);
       8. and 9. #123, one pull request (the fragment scanner is abstract in the slice, so only the document
          scanner can run it): XMLScanner (20 methods), XMLDocumentFragmentScannerImpl (25, with ElementStack's 4
          and FragmentContentDispatcher's 2), XMLDocumentScannerImpl (15) and its five dispatchers
          (ContentDispatcher 5, DTDDispatcher, PrologDispatcher, TrailingMiscDispatcher and XMLDeclDispatcher 2
          each), with the XNI interfaces XMLDocumentScanner and XMLDTDScanner. Only the slice's members are
          translated: XMLScanner, XMLDocumentFragmentScannerImpl and FragmentContentDispatcher are
          `"instantiated": false` in the slice, so they are abstract in TypeScript, their unreached members
          declared abstract (translation-conventions.md, "Abstract methods of a partly reached class").
          XMLEntityHandler's methods become startEntity$SOS and endEntity$S, the names the scanners' overloads
          need. A double on both sides stands in for entry 10's DTD scanner (xmlDTDScanner: setInputSource
          printed, scanDTDInternalSubset and scanDTDExternalSubset answering from lists, "eof" thrown as
          java.io.EOFException). 23 scenarios (5673 steps) recorded on Java 8 through the parser's pipeline (a
          real entity manager reset with external entities on, error reporter, symbol table and validation
          manager, with continue-after-fatal-error on). Kept as the original has them: an empty or past-int
          character reference and an end tag with no element open end in
          ArrayIndexOutOfBoundsException -1; scanComment tests the character after a surrogate pair with a
          second if, so a comment holding a supplementary character reports InvalidCharInComment and drops
          the next character; ElementEntityMismatch names the last element started; PrologDispatcher's case 7
          falls into case 8. Under continue-after-fatal-error a DOCTYPE in content, a "&" in the prolog and a
          "<" before a character that is not a name start loop forever in Java too, so those documents are
          scanned a step at a time. Eight arms are dead in the original and exempted, each with its reason:
          the reports of an unterminated pseudo-attribute value, attribute value, system literal and XML
          declaration (tested just after the entity scanner gave the closing character), PublicIDUnterminated
          and TrailingMiscDispatcher's -1 (the entity scanner never gives -1), scanSurrogates' second report,
          and PrologDispatcher's block after its loop; the call sites behind each were read across the jar
          (`javap -c -p`, XMLScanner.ts header). The replay writes an unpaired surrogate in captured System.err
          as "?", as the oracle's UTF-8 PrintStream does. No new cast row: every cast is checked with
          javaCheckCast;
       10. #125: XMLDTDScannerImpl (37 methods, every field but the folded constants), whole; the three-argument
           constructor, the no-argument reset and getScannerStateName are outside the slice. XMLScanner's fString,
           fStringBuffer and fStringBuffer2 are private, so the DTD scanner's are its own fields ($$XMLDTDScannerImpl;
           javap: every getfield of those names in the class names XMLDTDScannerImpl). #123's xmlDTDScanner double
           stays, with its goldens, for the document scanner's own scenarios. The xmlEntityResolver double gains a
           byId form (an answer by literal system id, an id it does not list a harness error), so every external
           entity a scenario names is answered. 36 scenarios (7762 steps) recorded on Java 8: internal subsets
           through the real XMLDocumentScannerImpl, external subsets through setInputSource, each with both, one
           or neither handler and validating or not, entities read as bytes so a text declaration's encoding is
           used, and every error in a document of its own, a declaration at a time, since markup the scanner
           reports without reading past is met again by the next pass. Kept as the original has them:
           startEntity tests the DTD handler for null before startDTD but not before startExternalSubset, so
           with no DTD handler the external subset ends in NullPointerException before fExtEntityDepth++ and is
           then scanned as if internal; a missing parameter-entity name starts "%null"; an attribute-list
           declaration with no attribute leaves fReportEntity false; scanEntityDecl expands the system id twice;
           the ignored characters of a conditional section drop the buffer's last two. Two loops are the
           original's and not recorded: a complete scan of markup it reports without reading past, and a text
           declaration at the start of an external parameter entity referred to in an entity value (the entity
           is literal, so scanLiteral gives -1 at the quote; the Java oracle was still running at 240 s). Three
           arms are dead in the original and exempted: scanEntityDecl's percent-sign arm and its loop's continue,
           each after a skipSeparator whose own skipChar(37) has just failed at the same position, and
           CloseQuoteMissingInDecl, tested just after scanLiteral gave the quote. #123's XMLScanner exemptions
           were run again with this class as caller and stay unreached. No cast row: the only casts are the
           clones of the two recognized lists;
       11. #126: XMLNamespaceBinder (30 methods, every field but the three folded constants), whole;
           getNamespaceContext, getDocumentHandler, getDocumentSource and the two accessors of
           fOnlyPassPrefixMappingEvents are outside the slice. The setter is public in the jar, so the field can
           be true and every arm testing it is live: the call scenarios set it directly. 22 scenarios (1144
           steps) recorded on Java 8, every name passed as a symbol: every event with a handler, without
           one and with only prefix-mapping events passed; the namespaces feature on, off and not
           recognized; each namespace error in an element of its own; the constructor's NamespaceContext two and three levels deep, never
           reset and reset first; no reset (NullPointerException at an xmlns attribute and at an error report);
           continue-after-fatal-error off; and two documents through the real XMLDocumentScannerImpl and
           XMLDTDScannerImpl, the binder their document handler. After each element event the scenarios read
           every attribute's prefix, local part and URI, which the sink does not print. Kept as the original
           has them: reset reaches only the levels NamespaceSupport's getParentContext gives, which stop at
           context 1, so a support never reset keeps its first declarations in context 0 and they are not
           passed on; an empty element's end sends its endPrefixMapping events but no endElement. One plant is
           equivalent and recorded with its reason: reset declaring an already-bound prefix again writes the
           URI it already has, since both getURI searches cover the whole stack. Its startElement and
           endElement take the bare name, in the XNI handler family #122 cleared for XMLDTDValidator. No new
           cast row: reset's and setProperty's casts are checked with javaCheckCast (each recorded with a
           property of another class), and the others are the clones of the two recognized lists;
       12. the factories and wrappers, in two pull requests, since the halves share no code and differ in kind:
           12a. #127: ErrorHandlerWrapper (with its anonymous XMLLocator, ErrorHandlerWrapper$1) and
                EntityResolverWrapper, whole; each one's no-argument constructor and getter are outside the
                slice. With them the org.xml.sax shims they call (src/java/sax.ts): SAXException as the
                superclass of SAXParseException, its getMessage falling back to the wrapped exception's and
                its toString adding the wrapped one's on a new line, as Java 8 has them; SAXParseException's
                six-argument constructor and getters; InputSource; the ErrorHandler and EntityResolver
                interfaces. And the saxErrorHandler and saxEntityResolver doubles, which print what they are
                handed and return, answer or throw. 12 scenarios recorded on Java 8, the shims driven directly
                as well as through the wrappers; what a wrapper throws back is kept and read. Kept as the
                original has them: ErrorHandlerWrapper$1 has no literal or base system id; a null error
                handler's NullPointerException is inside each report's try but is no SAXException, so it
                passes through; EntityResolverWrapper reads the identifier before testing it for null, so
                that test is dead (it leaves no uncovered range, so no exemption);
           12b. (#128) ObjectFactory with ObjectFactory$ConfigurationError, SecuritySupport, and
                SecuritySupport12 with its four actions, and the class-by-name lookup ObjectFactory needs
                in the port (src/java/ClassLoader.ts: a translated class whose module is loaded is found;
                ClassNotFoundException only for a name no jar of the suite or the JDK could define, by its
                first package segment; anything else is refused). Each host fact is pinned per scenario:
                the factory id's system property, java.home and the properties file in it, the context
                class loader (a contextLoader step: the scenario's loader, null, or a classLoader double),
                and a loader's META-INF/services entry (the classLoader double's resources, an inputStream
                double each, its reads and close printed). None of the suite's jars has a services entry for
                XMLParserConfiguration (xercesImpl.jar has DocumentBuilderFactory, SAXParserFactory and
                org.xml.sax.driver only), so the double is the only way to reach those arms. New shims:
                BufferedReader over a Reader and InputStreamReader's UTF-8 decoder (Java 8's
                decodeArrayLoop), both held to the JDK oracle's readLines and utf8Decode records under
                every chunking; doPrivileged(PrivilegedExceptionAction) with PrivilegedActionException;
                Thread.getContextClassLoader, the port's default the application loader, as the Java
                plug-in gives an applet's threads. 22 scenarios recorded on Java 8. Kept as the original
                has them: the properties file is the literal propertiesFilename (javap ldc at offset 100),
                not jaxp.properties, and createObject(String,String,String) never reads its second
                argument;
       13. the configurations and parsers (DefaultValidationErrorHandler's error too, since #119): BasicParserConfiguration, DTDConfiguration,
           StandardParserConfiguration (with the held arm), XMLParser, AbstractXMLDocumentParser,
           AbstractSAXParser and its proxies, SAXParser, and JAXP's SAXParserImpl, SAXParserFactoryImpl and
           DefaultValidationErrorHandler; then the SAX parse against both goldens. In three pull requests:
           13a. (#129) BasicParserConfiguration, DTDConfiguration and StandardParserConfiguration, each
                whole (17, 31 and 6 members, every one required), but for the schema arm of
                StandardParserConfiguration.configurePipeline, held for step 7 and listed in
                ledger/held-arms.json. With them the unit tags of the XMLParserConfiguration and
                XMLPullParserConfiguration interfaces, and a marker on XMLComponent for DTDConfiguration's
                instanceof tests. 33 scenarios (970 steps) recorded on Java 8, whole documents parsed
                through the parts the constructor makes, with no double between the configuration and its
                handlers. Both harnesses record a Vector that holds Xerces objects by its elements. The
                arms only a subclass overriding a create method could reach are exempted: no class in the
                slice overrides one (the jar's XML11Configuration does, and is outside the slice). Kept as
                the original has them: a first try that throws leaves fInputSource set, so the next
                parse(boolean) starts on it again; and parse(boolean) with no input source scans with a
                scanner never reset, a NullPointerException;
           13b. (#130) XMLParser (6 members), AbstractXMLDocumentParser (22), AbstractSAXParser (54) with
                AttributesProxy (10) and LocatorProxy (3), and SAXParser (5): every member the slice lists.
                XMLAttributesImpl becomes whole with them (getType(int) and getValue by name), and the PSVI
                interfaces get their unit tags. 60 scenarios (2391 steps) recorded on Java 8: whole
                documents with all five SAX handlers, a SAXException and a RuntimeException out of every
                callback, and each of the eight ways parse(InputSource) turns what it catches into what it
                throws. No arm is held: the schema-normalized values only a schema validator gives come from
                doubles of the PSVI interfaces, and the SAX1 DocumentHandler, whose setter is outside the
                slice, from setting the field. AbstractXMLDocumentParser's callbacks that AbstractSAXParser
                overrides are abstract in the port, since their empty bodies are outside the slice. Kept as
                the original has them: comment passes offset 0, not the text's own (javap: iconst_0), and
                fParseInProgress is never set, so PAR011 is reached only by setting the field;
           13c. (#131) SAXParserImpl (6 members), SAXParserFactoryImpl (3) and DefaultValidationErrorHandler
                (whole, 5), the last of step 2: scripts/sax-frontier.ts has no method left to translate and
                ledger/sax-jdk-todo.json no member left without a shim. 12 scenarios (239 steps) recorded
                on Java 8. src/java/jaxp.ts has the JDK's side: SAXParser.parse(InputSource, DefaultHandler),
                the factory's flags, and SAXParserFactory.newInstance(), which in the suite finds
                xercesImpl.jar's service entry, so the port makes SAXParserFactoryImpl by name; it refuses a
                value in the javax.xml.parsers.SAXParserFactory system property, which nothing in the suite
                sets, and does not look for the jaxp.properties the JRE does not have. DefaultHandler's
                callbacks are ported, since a parser now calls them.
                Then the SAX parse over every input: test/cp-sax-parse.test.ts makes the parser as ADL's
                ValidatorSaxParser does, on the page's JVM, and parses the 215 manifests of the corpus in
                memory. All 63796 events of cp-content.golden.json's SAX streams come out the same, with
                their arguments, lines and columns, and so do cp-parse.golden.json's SAX errors, results
                and exceptions. ADL's three classes over the parser (FileHandler, ValidatorSaxParser and
                WellformednessSaxParser) are stood in for by the test until their step translates them.
           DTDConfiguration's
           constructor calls `DTDDVFactory.getInstance()` (javap: it and NonValidatingConfiguration are the
           jar's only callers), which finds DTDDVFactoryImpl by name, so DTDConfiguration.ts must import
           DTDDVFactoryImpl.ts: DTDDVFactory.ts cannot, since the implementation extends it and the cycle
           would leave the superclass undefined when the subclass's module runs (#120).
           From #127 and #128, settled in 13b: #127's equivalent plant (SAXException(Exception) taking the
           wrapped exception's message as its own) is still equivalent against the SAX parser's scenarios,
           which make that exception; parses where the SAX ErrorHandler and EntityResolver throw are
           recorded; and ObjectFactory's production path works as it is. The page's JVM sets no java.home,
           so createObject opens "null\lib\propertiesFilename"; the page gives a file system
           (web/host/jvm.ts), where that open is a FileNotFoundException, as in the plug-in's JRE, which
           has no such file, and createObject goes on to StandardParserConfiguration
           (test/xerces-sax-parser-host.test.ts). Without a host file system the open still refuses with a
           plain Error.

       A class the fixpoint reaches mostly whole is translated whole, and its PR says so.

   The translated files carry the Xerces license (`scripts/third-party-notices.ts` stamps them), and the
   100% coverage gate applies to them: every branch is reached by a scenario recorded on Java 8, as in the
   Joda translation, which has no coverage exclusions in `src/`. A class of the 115 left for a later part is
   listed with its reason, as `scripts/joda-deferral-reasons.ts` lists Joda's.
3. The DOM built by DOMParser (AbstractDOMParser, the deferred DOM) and the W3C DOM members ADL reads; then
   ADLDOMParser and DOMTreeUtility, which are ADL units.

   **What it needs, measured (14a).** `oracle/dom-touched.json` (`scripts/dom-touched.ts`) is step 2's trace with a
   driver of its own, `oracle/DomParseDriver.java`. Over the 215 inputs it runs ADLDOMParser's non-validating parse,
   then the same parse without ADL's pruning, and on both Documents calls each of the 30 DOM and Xerces members
   that ADL's classes refer to (`ledger/jdk-surface.json`; the six classes are all the CP test's). 671 members run, in
   108 classes. The same fixpoint as step 2's (`sax-frontier -- --dom`) then asks for 533 methods in 52 classes that
   are not translated, most of them outside what the corpus runs: the evidence for those is scenarios recorded on
   Java 8. `ledger/dom-jdk-todo.json` lists the 73 JDK members without a shim, the org.w3c.dom interfaces' and
   DOMException's most of all.

   **The layers.** `scripts/dom-layers.ts` reads the references between them from the bytecode: no layer refers to a
   later one, so each is translated, and tested, without those after it. Two corrections to the first measurement,
   both found while translating: a class with no layer was passed over, and util.DOMErrorHandlerWrapper, which
   CoreDocumentImpl's constructor creates, was one (it now fails); and NodeImpl.cloneNode's `clone()` on itself was
   taken for an array's, so CoreDocumentImpl.clone, its override, was missing.

   **The draft.** `npm run draft-ts` (scripts/draft-ts.ts) writes a first TypeScript text of chosen classes from their
   decompiled Java, with javac's syntax trees and types, and checks that each method refers to what its bytecode
   refers to, as many times. The draft is not the translation: it is read against the Java, and the scenarios
   recorded on Java 8 are what shows it right.

       14a. This measurement and plan.
       14b. The draft tool and the corrections above; then the core DOM: CoreDocumentImpl, the node classes and the
            maps, with util.DOMErrorHandlerWrapper (29 classes, 325 methods), and DOMException.
       14c. DocumentImpl, DOMImplementationImpl, LCount and the events (7 classes, 35 methods), translated with the
            core: only a DocumentImpl reaches the core's mutation event code.
       14d. The deferred DOM (16 classes, 120 methods).
       14e. AbstractDOMParser and DOMParser (53 methods), with the three PSVI node classes startDocument asks about:
            then the unpruned
            tree and the errors of every input against `cp-content.golden.json`'s "raw", with the deferred DOM and
            without it.
       14f. ADLDOMParser and DOMTreeUtility, against the pruned trees ("dom" in both goldens). ADLDOMParser's
            validating parse is held for step 7.

   **What step 3 gives.** `test/cp-adl-dom.test.ts` runs ADL's own class over the 215 inputs as ContentPackageTester
   calls it, on a file: the errors, the results, the exception out of it, the pruned tree, the schema locations, the
   namespaces and the messages for the user are the original's for every one. No input has a byte order mark of UTF-8,
   LOM metadata or anything outside the SCORM profile, so `oracle/scenarios/adl-dom-parser.ts` records those, and the
   rest that the corpus does not reach, with every log record.

   **The default charset** is a host input of the port (src/java/defaultCharset.ts), UTF-8 unless a host sets it. The
   corpus test sets Cp1252, as its recordings ran; read as UTF-8, inputs of the corpus end otherwise, WF-26 among them.
   What the Content Package pages set is decided with them, in step 8.

   **An endless loop in the original.** ADLDOMParser.pruneTree removes an attribute that is not of the SCORM profile and
   looks at the same place again. When a DTD gives that attribute a default value, Xerces puts the default back at each
   removal, so the loop never ends (`oracle/adl-dom-loop.js` on Java 8: still running after 5 seconds, where the same
   manifest without the default ends at once). The port keeps it. Once the Content Package pages run this code (step 8),
   a manifest made for it can hang the tab of the person who tests it: whether a later version ends the loop is open for
   the user.

   **What never runs.** No code of the slice adds an event listener: DocumentImpl.setEventListeners, the one method
   that sets mutationEvents to true, is outside it, and the required code only stores false there or puts back what
   it read. And fDOMFilter stays null: only DOMBuilderImpl sets it, which is outside the slice.
   `test/dom-touched.test.ts` holds these facts, the layers and the driver's list.
4. The SAX checkers, then JDOM's shim and the checker that uses it. JAXP's SAX classes came with step 2. The PRs:

       15a. How a manifest is opened and parsed: FileHandler, ValidatorSaxParser, WellformednessSaxParser and
            WellformednessChecker; and UniqueIDSaxParser, which only SchematronValidationDOMParser (step 5) uses.
       15b. The schema files a package needs: SchemaHandler, RequiredFilesSaxParser and RequiredFilesChecker, and
            the host's network.
       15c. The files a manifest names: ExcessBaggageSaxParser, ResourceHrefSaxParser, ResourceHrefChecker and
            ExcessBaggageChecker.
       15d. JDOM's shim, as far as reading a file (SAXBuilder.build and the tree it makes), and
            ManifestRootElementChecker. Changes to the tree and Attribute's methods come with step 5.

   `test/cp-checkers.test.ts` runs each checker over the corpus, with the folder and file name the recording has from
   PackageProcessor, and compares its whole result with Java 8's. It has every input that reached the checker: the
   original goes no further after a checker that stops the test (19 inputs at WellformednessChecker) or an exception
   (WF-13, an empty manifest). The two corpus tests that had a stand-in for FileHandler now use FileHandler. With it,
   WF-27 showed that the path matters: PackageProcessor escapes the folder's name and performParse decodes it, so the
   tests take the escaped path the golden records.

   **The network.** RequiredFilesChecker and ResourceHrefChecker ask for each web address a package names and tell the
   tester whether it answers with 200. The port asks the host: `src/java/net/URLConnection.ts` `setHostNetwork`, one
   method, the code for an address. With no network set, the port refuses with an error no Java catch takes, so a page
   that forgets it cannot report a wrong result. What the pages set is decided in step 8: a page may not read another
   site's answer unless that site allows it, so this is not settled by the port's having the method.
   The recordings send Java's HTTP to a proxy inside the oracle's own JVM (`oracle/call-oracle.js` header, "web"), which
   answers from a table in the scenario and fails the recording for any address the table does not give. It must accept
   every connection: Java 8 goes to the address itself when its proxy cannot be reached.
   **Files beside the package.** SchemaHandler counts ".." from the drive, so for a package in a folder it reads a
   metadata file at "../m.xml" and finds a schema file at "../a.xsd" (recorded: "files beside the package's folder").
   The port keeps it. Step 8 decides what else the pages' disk holds, with the external entities.

   In the corpus no message names a web address, and the checker passes for all 192 inputs that reach it, so every
   failure and everything about the network is in `oracle/scenarios/required-files.ts`.
   **The package's folder as a pattern.** ExcessBaggageChecker takes the folder off each name with replaceAll, the folder
   being the regular expression. A folder such as "course (1)" is not taken off, and "course (1" ends in a
   PatternSyntaxException. The port keeps both. It refuses, with a plain error, a folder whose name holds what
   `src/java/regex.ts` does not translate ("++", "&&" between square brackets). Step 8 names the folder the pages use.

   In the corpus every file a manifest names is there and no file is left over, so every other result of 15c is in
   `oracle/scenarios/file-references.ts`.

   **JDOM's tree.** `src/java/jdom.ts` builds the tree from the events of the translated Xerces. `oracle/cp-jdom.js`
   records the whole tree JDOM 1.1 makes on Java 8, or the exception with its causes, for the 336 documents of
   `scripts/cp-jdom-cases.ts` and for the manifest of each of the 215 corpus inputs (`npm run cp-jdom-golden`). JDOM
   checks names and characters again after Xerces. The recording has both tables over all 65,536 characters: JDOM
   accepts every character Xerces does, so those checks are left out. The rules that do refuse a document Xerces
   accepts are in the header of `jdom.ts`. They are IllegalArgumentExceptions, which ManifestRootElementChecker does
   not catch, so they leave check().
   A build that would reuse its parser is refused with a plain error: ADL turns that off.
   **A document that never ends.** Xerces 2.1.0 loops for ever on a control character in the system ID of a DOCTYPE,
   and the translation keeps it. WellformednessChecker parses the manifest before JDOM does, so the original hangs
   there. Step 8 looks at it again, with the other endless loop (ADLDOMParser.pruneTree).
5. The Schematron checkers. The PRs:
       5a. JDOM's XPath over Jaxen 1.1.1, and the members of JDOM's Element and Attribute that the rest needs.
       5b. The Schematron engine, against recordings of Saxon 8.8.
       5c. SchematronValidationDOMParser, SchematronResultContentHandler, SubmanifestChecker and
           ApplicationProfileChecker.

   **An identifier with a quote.** SchematronValidationDOMParser writes identifiers into its XPath expressions between
   single quotes. A single quote in one ends the literal, and what follows is read as XPath: nearly always an error, which
   ADL's code catches, and sometimes an expression with another meaning ("a' or 'b'='b" selects every resource). So
   `src/java/jaxen.ts` has Jaxen's lexer and parser whole. Its evaluation has what ADL's expressions need and the
   operators, axes and functions listed there; anything else is refused by a plain error that names it.
   Such an identifier does get this far: it is no valid xs:ID, but a failed SchemaValidationChecker does not stop the
   test, and SubmanifestChecker comes before it. So a refusal is a difference from the original that a package can reach,
   with an identifier made to be XPath of a kind the port does not evaluate. The test lists them (NOT_IN_PORT).
   `oracle/cp-jaxen.js` records what JDOM gives for each case of `scripts/cp-jaxen-cases.ts` on Java 8
   (`npm run cp-jaxen-golden`).
   **A temporary folder with a space in its path.** SchematronValidationDOMParser copies a stylesheet there and names
   it with URLEncoder, which writes a space as "+". Saxon then finds no such file, and the checkers fail with "An error
   occurred while validating the Content Package against the SCORM Application Profile Requirements", whatever the
   package. Seen on Java 8; 5c decides what the port does.
6. Datatypes: `impl/dv` and the schema regular expressions.
7. Schema loading (XMLSchemaLoader, XSDHandler, the traversers) and validation (XMLSchemaValidator, the
   content models); then SchemaValidationDOMParser. Also NonValidatingConfiguration, the third configuration in
   the slice: only impl.xs.dom.DOMParser, the schema loader's own parser, names it. This step lifts the held
   arm of StandardParserConfiguration.configurePipeline (ledger/held-arms.json).
8. ContentPackageDriver and ContentPackageTester, and the CP pages (D2), on the page host.

Steps 2 and 6 to 7 are each likely several PRs.

## 7. Open, for the user's review

- **Two W3C interfaces in xercesImpl.jar.** The slice holds org.w3c.dom.ls.DOMBuilderFilter and DocumentLS,
  the DOM Level 3 Load and Save draft, which xercesImpl.jar carries. They are W3C's, not Apache's: their
  license is to be checked before either is translated. No step needs one: step 3's code names DOMBuilderFilter
  only behind AbstractDOMParser.fDOMFilter, which is always null (section 6, step 3), and DocumentLS only as an
  interface CoreDocumentImpl implements, through which nothing calls it. So neither is translated: the port declares
  DOMBuilderFilter's three methods as a TypeScript interface (src/java/dom.ts), for the arms that would call them, and
  leaves DocumentLS out.

- **Size.** Option A is the largest piece of the port. The slice holds 409 Xerces classes, 72 of them type
  only, with 120,706 instructions. Of these, 292 classes load in the original's run with the verifier off.
  If the user prefers B for Xerces (a corpus-proven validator, uncounted), steps 2, 3, 6 and 7 change.
- **Licensing, settled in #89.** The repository is public, and a translation of Xerces is a derivative work
  of it.
  - The release itself is under the Apache Software License 1.1, not 2.0. ADL's readme
    (CTS_Readme/licenseCopyright.html) points at 2.0, but the release's own LICENSE file at tag
    `Xerces-J_2_1_0` (git blob 70cb54a0) is the 1.1 text. That file is now kept byte for byte in
    `third-party/xerces-j-2.1.0/LICENSE`.
  - Clause 1 asks redistributed source to keep the notice, the conditions and the disclaimer, so each
    translated file under `port/src/org/apache/` begins with that text and a line saying it was translated.
    `scripts/third-party-notices.ts` writes these headers and `test/third-party.test.ts` requires them.
  - Clause 3's acknowledgment is in NOTICE, README and the site's NOTICE.txt.
  - The same PR covers Joda-Time 1.1 (Apache License 2.0), whose 64 translated files were already on main.
  - JDOM 1.1 has its own license, in the jar's META-INF and kept in `third-party/jdom-1.1/`. `src/java/jdom.ts` is
    written from its classes, so it begins with that text, and the acknowledgment is in the same places.
  - Jaxen 1.1.1 likewise: its license is in `third-party/jaxen-1.1.1/`, and `src/java/jaxen.ts` begins with it. It asks
    for no acknowledgment.
  - Saxon is not mentioned in ADL's readme, and Saxon is not translated here.
