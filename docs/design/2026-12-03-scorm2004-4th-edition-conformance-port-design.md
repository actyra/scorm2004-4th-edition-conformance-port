# Design: SCORM 2004 4th Edition Conformance Test Suite, TypeScript port

Date: 2026-12-03 · Status: approved direction (goal set by the user 2026-12-03); updated after the builder review ·
Repo: `actyra/scorm2004-4th-edition-conformance-port` (private)

## 1. Intent

Translate the ADL **SCORM 2004 4th Edition Test Suite Version 1.0 (Self Test)** into TypeScript, class for
class, so the suite keeps working after ADL's sunset with no Java, no Internet Explorer and no applet plug-in.
The goal is a **100% port**: every class ADL wrote, translated, with the original's verdicts and log messages,
and a machine-checked ledger that proves nothing was skipped. It follows the method of the sibling repo
`actyra/scorm12-conformance-port` (golden records from the original classes, a live comparison, a preserved
original) and goes further on one point: coverage is counted, not asserted.

Why (from the user and the 1.2 README): ADL has been sunset, the suite has no maintainer or official download,
and this is an archival project; a faithful translation is the main deliverable. A course checker and MCP
server, as in 1.2, sit on top once the translation is verified.

## 2. Goals, non-goals, anti-goals

**Goals**
- Translate all of ADL's code, as inventoried by `port/ledger/ledger.json` (generated from `legacy/`):
  - the classes in the eight ADL jars (`SCOTest`, `cmidatamodel`, `util`, `testsuiteutil`, `debug`, `LMSTest`,
    `ContentPackageTest`, `adlvalidator`): **200 unique classes, 2,687 members** (217 jar entries; 17 are
    byte-identical copies across jars). Cross-checked against `javap -p -s`: identical counts.
  - ADL's JavaScript (Test Suite pages and scripts, and the scripts inside the 188 LMS test packages,
    deduplicated): **74 files, 513 members** (functions, top-level script blocks, inline handlers).
  - ADL's XSL log stylesheets: **2 files, 14 templates**.
  - the jars' resources (message bundles, Schematron rules, ISO Schematron XSL, `LMSTestCases.obj`):
    **15 resources**, carried as data.
  - Total: **291 units, 3,229 members**.
- **"100%" means every ledger member is accounted for (translated / host / inlined / carried) AND exercised
  against the original by the equivalence checks**, with coverage measured on both sides.
- Reproduce verdicts, return values, error codes, exceptions and every log message, quirks included.
- Prove equivalence with re-runnable checks against ADL's own classes.
- Order: **SCO Run-Time Environment test first** (user's decision), then Content Package, then LMS RTE.
- After the SCO translation is verified: a no-install course checker web page and an MCP server, as in 1.2.

**Non-goals**
- Porting third-party libraries (Xerces, Saxon 8, JDOM, Jaxen, Ant, xml-apis) or Netscape's `java40.jar`.
  Where their *behavior* affects a verdict or message, the shim reproduces the used behavior; that code is
  not counted in the ledger. Joda-Time is the exception (user's decision, 2026-12-05): the members ADL's
  code can reach are translated, as a separately counted slice (docs/design/joda-slice.md).
- The Sample Run-Time Environment (SRTE), a separate ADL product.
- Re-hosting the specification PDFs.

**Anti-goals** (failure even if it "works")
- Fixing ADL's bugs or "improving" behavior. A known-wrong original verdict is reproduced and documented.
- Any coverage or equivalence claim that cannot be re-run from the repo.
- Runtime dependencies in the port.

## 3. Constraints and facts

- Source: `SCORM.2004.4ED.TS.v1.0.ST.exe` (InstallShield 12 wrapping an MSI). Unpacked without installing by
  `setup.exe /a /s /v"/qn TARGETDIR=<dir>"` (verified 2026-12-03: exit 0, 148 files). Jars are in
  `PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/lib/`, signed (`META-INF/ADL2008.*`), classfile
  major 46 (Java 1.2 target).
- Oracle runtime: Java 8 `jjs` at `C:\Program Files\Java\jre1.8.0_491\bin`, as in the 1.2 oracle. JDK 25
  supplies `javap`/`jdeps`. No decompiler installed yet.
- SCO test page contract (`TestSuite/scoRTE/SCORTEInstructions.htm`): applet class
  `org/adl/testsuite/rte/sco/SCORTEDriver.class`, exposed to the page as `API_1484_11`. Page calls
  `setIsBrowserNetscape`, `setTestIDInfo`, `startTest`, `endTest`, `abortSCOTest`, `checkDurationType`,
  `checkTimeSpanType`, `doWriteLogEntry`, `doFileOutput`, `doFileInput`; applet calls back `launchSCO`,
  `terminateTest`. The applet `archive` lists `xalan.jar`, which the installer does not ship.
- Logging is XML (`org.adl.logging`, `config/adllog.properties`), rendered by
  `TestSuite/xsl/LogMessageTranslater{Detailed,Summary}.xsl`.
- Node 22 (match 1.2: `--experimental-strip-types`, `node --test`), TypeScript, no runtime deps.

## 4. Approaches considered

- **A. Class-for-class translation with a generated ledger** - one TS file per Java class at a mirrored
  package path, members in source order, ledger checked in tests. **Chosen by the user.** Makes "100%" a
  number anyone can check; costs more files and Java-shaped code.
- B. Grouped by concern, as in the 1.2 port. More readable, consistent with the sibling, but coverage is only
  claimed in file headers; proving completeness means auditing 217 classes by hand.
- C. Automated Java-to-TS transpiler plus fix-up. Dropped: on decompiled Java 1.2 code the output still needs
  a full manual pass, so it saves little and weakens the statement-by-statement audit trail.

## 5. Design

### 5.1 Repository layout (mirrors 1.2, adjusted for A)

| Path | Contents |
|---|---|
| `legacy/` | Unmodified originals: the Test Suite installer, the eight ADL jars as extracted, ADL's readme/license pages (`TestSuite/CTS_Readme/`), `SHA256SUMS`, `README.md` with the extraction command |
| `port/src/org/adl/...` | One `.ts` per Java class, path mirrors the package (`org/adl/datamodels/DMRequest.ts`). Inner classes live in the outer class's file as named exports (`SCORTEDriver$PrivilegedFileInput` -> `SCORTEDriver_PrivilegedFileInput`) |
| `port/src/java/` | Java-semantics shim (start from 1.2's `java/runtime.ts`), plus the used subset of Joda-Time and any other third-party behavior a verdict depends on |
| `port/src/host/` | Interfaces that replace applet/browser plumbing (JSObject calls, privileged file I/O, timers, log sink) |
| `port/ledger/` | `ledger.json` (generated), generator script, coverage test |
| `port/oracle/` | Scenario definitions, `jjs` scripts that drive ADL's classes, golden JSON |
| `port/oracle/live/` | Live comparison against the original in Edge IE mode |
| `port/test/` | Golden-record tests, ledger test, host/protocol tests |
| `port/web/`, `port/mcp/` | Course checker and MCP server (after SCO verification) |
| `decompiled/` | Decompiler output used as the reading source, regenerable by script; not hand-edited |
| `docs/` | Plain-language guides (MD + HTML), incl. running the original in Edge IE mode |
| `re/live/` | Copied from 1.2: Edge IE mode / Java plug-in setup and revert scripts |
| `NOTICE`, `LICENSE` | MIT for project code; ADL license text copied verbatim from the original readme |

### 5.2 The ledger (implemented in Phase 0)

- **Generator** (`port/ledger/generate.ts`, `npm run ledger`): parses the class files directly (no JDK
  needed), the JavaScript with `acorn`, and the XSL templates, from `legacy/`; writes `ledger.json`. Units:
  `java-class` (members keyed `<name><descriptor>` / `<name>:<descriptor>`), `js-file` (`function:<name>`,
  `toplevel#<block>`, `handler:<tag>.<attr>@<line>`), `xsl-file` (`template:...`), `resource` (`content`).
  Deterministic; a test asserts byte-identical regeneration.
- **Tags** in `port/src` (see `ledger/check.ts`): `@port <unit>` (file translates the unit),
  `@port <unit>#<member>`, `@port-host <unit>#<member> -> <host member>`, `@port-inlined <unit>#<member> ->
  <where>`, `@port-resource <unit> -> <path>`. No other statuses; nothing is "skipped".
- **Rules** (`npm test`): R1 tags name real entries; R2 nothing accounted for twice; R3 host/inlined/resource
  name a target; R4 a started unit is complete; R5 every unit of a test listed in `ledger/completed.json` is
  complete. Each rule is proven by a planted-mistake test. `npm run ledger:report` prints coverage per kind
  and per test.
- **Closure per test**: Java units are assigned to tests by reference closure from each test's packages,
  using constant-pool class references, class names in String constants (`Class.forName`), and class names
  listed in properties bundles loaded by name (`PackageCheckerInvoker`). Pages are assigned by folder and
  `<script src>` includes; resources by the classes that name them. Units no test reaches (constant holders
  whose values `javac` inlined, stand-alone utilities, the suite shell, log viewer and XSL) report as
  `test:shared`; they still count toward 100%.

### 5.3 Translation conventions

- Statement-by-statement from decompiled source, member order preserved, original identifiers kept.
- Java semantics only through the shim: integer overflow, `String`/`StringTokenizer`/`Vector`/`Hashtable`
  behavior, number parsing, exceptions as `JavaException` with the Java class name, static state that is
  shared across instances where the original shares it.
- Each file header lists reproduced quirks, as 1.2 does.
- Messages: `messages.properties` / `loggingMessages.properties` / `Instructions.properties` are kept as data,
  loaded verbatim (not retyped into code).
- Decompiler: CFR as the reading source, a second decompiler (Vineflower) where CFR output is unclear;
  `javap -c` is the tie-breaker. Decompiled source is generated by script into `decompiled/` (builder's
  call on exact tool versions; record them).

### 5.4 Equivalence checks (SCO phase)

1. **Golden records**: `jjs` scripts load the ADL jars (plus third-party jars) and drive `SCORTEDriver` with a
   stub `JSObject` and in-memory file I/O, recording every return value, exception, error code and log
   entry per scenario. The port replays the same scenarios; any difference fails.
2. **Validator cases**: exhaustive tables for every `datatypes/*Validator` and `DMTimeUtility` through the
   original and the port.
3. **Live run**: the original suite in Edge IE mode with the Java 8 plug-in and a test SCO making many API
   calls; the port must match every call and log message (procedure and scripts from 1.2's `re/live/` and
   `docs/running-the-original-suite-in-edge-ie-mode.md`).
4. **Planted differences**: the comparison tools must catch deliberately introduced mismatches.
5. **Regeneration**: rerunning the oracle from `legacy/` produces byte-identical golden files.

The Java profile question 1.2 handled (`"1.4"` vs `"8"` parsing rules) applies here too: the oracle runs on
Java 8; the profile the suite shipped for is to be read from `CTS_Readme/installInstructions.html`.

### 5.5 Phases

| Phase | Scope | Done when |
|---|---|---|
| 0 | Repo skeleton, `legacy/` + `SHA256SUMS`, decompile script, ledger generator + check, shim copied from 1.2, CI | Ledger lists all 217 classes; check runs red with everything untranslated |
| 1 | SCO RTE translation (slice in 5.2) | Slice 100% in ledger; golden, validator, live, planted-difference checks pass |
| 1b | Course checker web page + MCP server for 2004 SCOs | Same verification bar as 1.2's checker |
| 2 | Content Package test (`ContentPackageTest`, `adlvalidator`) | Needs its own design: XML Schema validation strategy (Xerces messages). Written: docs/design/cp-xml.md (2026-12-08) |
| 3 | LMS RTE test (`LMSTest`, 188 test packages, applet replacement) | Needs its own design |
| - | Ledger at 217/217 | The "100% port" claim can be made |

## 6. Decided by the user

- Port target: 100% translation of the original ADL code; SCO RTE test first.
- Approach A (class-for-class with ledger).
- Separate repo named `scorm2004-4th-edition-conformance-port`.
- Running the installer in administrative (extract-only) mode: approved.
- License terms of the original: not a concern (archival project, ADL sunset).
- Joda-Time 1.1 (2026-12-05): port it, rather than shim DateTimeValidator's 12 references with a pinned
  time zone or leave the SCO data model blocked. Scope and method: docs/design/joda-slice.md.

## 7. Calls made in this design (check these)

- Third-party libraries and `java40.jar` are outside the 100% count; their used behavior goes in the shim.
- Inner classes share their outer class's file.
- Ledger statuses limited to `translated` / `host` / `inlined`.
- Properties files kept as data, not retyped.
- CFR primary, Vineflower secondary, `javap -c` as tie-breaker.
- Web checker and MCP come after the SCO translation is verified, not alongside it.
- Phases 2 and 3 get their own designs later.

## 8. Left to the builder

Decompiler versions, scenario lists, shim internals, host interface shapes, file-by-file translation order
within a phase, CI details.

## 9. Builder review: questions and resolutions

The builder review (2026-12-03) raised five questions. The user's goal ("100% port ... and complete 1 to 1
functionality proof just like the SCORM 1.2 port") answers four; these are recorded as calls derived from it:

1. **Which original is the reference.** The installed, full-permission original (that is how the suite works
   when installed as ADL intended; the jars' SHA-1 signatures are rejected by the current Java 8 runtime, so
   a sandboxed applet would fail inside `PrivilegedLogSetup`). The `jjs` oracle runs with full permissions,
   matching that. Making the live Edge IE-mode run full-permission (setting `SCORM4ED_TS10ST_HOME`, a
   `java.policy` grant or a full install) changes the machine and **needs the user's approval at that step**.
2. **Non-Java code is in scope**: ADL's JavaScript (`API_13.js` decides the boolean each API call passes to the
   applet; `SCORTEInstructions.htm` builds the start-up data) and XSL are in the ledger and in the checks.
3. **100% = accounted for and checked**, with coverage measured on the Java side (oracle under a coverage
   agent) and the TypeScript side; classes no scenario reaches are driven directly.
4. **All three log outputs must match**: the page log (`doWriteLogEntry`), the Summary HTML / Detailed XML
   files (contents; folder naming and copied assets as part of the host), and the `java.util.logging` trace.
5. **Visibility**: private (user's global rule); can be changed by the user.

Correction adopted: 200 unique classes (217 jar entries). Java profile: ADL's readme names Java 5.0 Update 10+
or Java 6 Updates 1-7; the shim gains a "5/6" profile when the first translation depends on it.

License note (recorded, not a blocker by the user's decision): ADL's readme licenses the Test Suite software
under CC BY-NC-ND 3.0 US (see `NOTICE`).
