# The Joda-Time slice

Decided by the user on 2026-12-05: port Joda-Time 1.1 (`lib/joda-time-1.1.jar`), not shim it, so the SCO
data model's `DateTimeValidator` runs on a translation of the library the original ran on. This note says
what "the slice" is, how it was found, what checks it, and what the translation of it has to reproduce.

## 1. Why a slice, and which one

`org.adl.datamodels.datatypes.DateTimeValidator` (cmidatamodel.jar) is the only ADL class that names
Joda. Of its 12 non-ADL references, 10 are Joda: `ISODateTimeFormat.dateTimeParser()`,
`DateTimeFormatter.parseDateTime(String)`, the 7-int `DateTime` constructor, six field getters, and
`DateTime.equals`. The other two are `Calendar.getActualMaximum` and the `GregorianCalendar(int,int,int)`
constructor, which go in the JDK shim as before.

Three scopes were measured (all from `ledger/joda-slice.json` and the jar):

| Scope | Classes | Methods | Bytecode instructions |
|---|---|---|---|
| Whole jar | 203 | 3,308 (2,925 with code) | 48,282 |
| Whole classes of every class in the slice | 91 | 1,646 | n/a |
| **Members reachable from DateTimeValidator (the slice)** | **91 (6 interfaces)** | **751** | **13,599** |

The slice is the scope taken. Whole classes would add 895 methods no ADL path can call, and each of them
names further classes that are not in the slice (by constant-pool reference the closure reaches 191 of the
203 classes), so "whole classes" has no natural boundary short of the whole jar. Joda is a dependency, as
the JDK is: the JDK is ported as the members ADL uses, each with evidence (`ledger/jdk-shims.json`). The
slice applies the same rule to Joda, but each member is translated from the bytecode instead of shimmed.
Classes are still translated class-for-class: each Joda class in the slice becomes one TypeScript file
with the members the slice lists, under `port/src/org/joda/`, with `@port` tags like ADL's.

Joda's members are counted separately from ADL's ledger (they are not ADL code). Whether this reading
holds is the user's call; the alternative is the whole jar.

## 2. How the slice is found

`scripts/joda-slice.ts` (Rapid Type Analysis over the original bytecode; `npm run joda-slice`) writes
`ledger/joda-slice.json`, deterministically. It reads the class files with `scripts/lib/classfile.ts` and
decodes code with `scripts/lib/bytecode.ts` (no javap). The rules are in the script's header: entry points
are every `org/joda` reference in `ledger/jdk-surface.json`; static access and `new` run static
initializers (superclasses first); `new` instantiates; virtual and interface calls, including those
declared on JDK types, reach the override in every instantiated subtype; JDK code that calls back into
Joda objects (hash collections, sorting, string conversion, an exception's message) is modelled. Fields
are in the slice when reached code uses them, and every in-jar supertype of a class in the slice is in it.

RTA over-approximates: it cannot see that a branch never runs, so the slice is a superset of what runs.
Three classes in it are never loaded by the corpus below (`GJLocaleSymbols`, `UnsupportedDateTimeField`,
`UTCProvider`); they are reachable on paths the corpus does not take (locale text, unsupported fields, a
missing zone provider).

## 3. What checks it

`test/joda-slice.test.ts`:

- **The slice is current.** `ledger/joda-slice.json` must equal what the script computes from the jar.
- **Nothing that runs is missing.** `scripts/joda-loaded.ts` (`npm run joda-loaded`, needs Java 8) runs
  `oracle/joda-probe.js` on the original: `validate` on 35 ISO 8601 strings and `compare` on all 1,225
  pairs of them. The strings cover every form `dateTimeParser` accepts (calendar, week and ordinal dates,
  reduced precision, fractions with `.` and `,`, offsets), invalid strings, and local times in a DST gap
  and overlap. It runs in five default zones (America/New_York, UTC, Asia/Kolkata, Australia/Lord_Howe, and
  the unknown Mars/Olympus_Mons), with `-verbose:class` and the bytecode verifier off. Every `org.joda`
  class the JVM loaded (88 in all, `oracle/joda-loaded.json`) must be in the slice. The verifier is off
  because, with it on, the JVM also loads classes only to check that one type is assignable to another
  (BuddhistChronology, CopticChronology, GJChronology, JulianChronology and four others here), and such a
  load runs no code.
- **The decoder is exact.** It reads every method of all nine jars to the byte, and every constant-pool
  operand names the kind of constant its opcode takes. Its totals equal an independent count from
  `javap -c -p` (JDK 25) over the same jars: 4,587 methods with code and 115,788 instructions, 48,282 of
  them in Joda.

`oracle/plants/joda-slice.json`: 12 planted defects in the reader, the decoder, the analysis and the JVM
record, all caught. Four analysis defects (re-dispatch on new instantiation, static initializers,
invokespecial, supertypes) are caught by the JVM check itself, not only by the "current" check. Five
mutations leave the slice byte-identical and are recorded as equivalent, with the evidence (no `wide`
instruction in any jar; the `Class.forName` constants name only interfaces and property names; the JDK-side
dispatch is subsumed by the callbacks).

**Limit.** `-verbose:class` reports classes, not methods, so the JVM check cannot show a member missing
from a class already in the slice (the plant dropping the JDK callbacks changes only members, and only the
"current" check catches it). The translation backstops this only in part:

- A call to a member that is missing and has no inherited implementation fails the typecheck: there is
  nothing to call.
- A missing **override** compiles. If the slice lacked, say, `ZonedChronology.equals` or a field class's
  `getMaximumValue`, the translated code would quietly run the superclass's version. Only a replay
  scenario that drives the dispatching call on an instance of the overriding class can show it.

So the replay suites for the slice carry a coverage requirement beyond line coverage: every override in
the slice (a reached method whose name and descriptor a reached superclass or interface also declares)
must be reached through dynamic dispatch by some scenario, and the gate lists any that are not.

The JDK callback rule matches by owner class (any `StringBuffer` method seeds every `toString` override).
A tighter rule matching only `append(Object)`, `String.valueOf(Object)`, the Object-keyed methods of the
hash collections and the sorting methods gives a byte-identical slice: the overrides it seeds are also
reached by Joda's own calls. The broader rule stays.

## 4. What the translation must reproduce

- **The default zone.** `DateTimeZone`'s static initializer reads the system property `user.timezone` and
  calls `forID` on it; if that fails it calls `forTimeZone(TimeZone.getDefault())`; if that fails it uses
  UTC. Joda's zone rules come from its own tz data, compiled in 2005, not from the JDK. The probe shows the
  consequences:
  - A zone named after 2005 is unknown to Joda. `Asia/Kolkata` (named in 2008) gives Joda's default **UTC**,
    although the JVM's zone is Asia/Kolkata.
  - An ID the JDK does not know (`Mars/Olympus_Mons`) makes the JDK itself fall back, here to `GMT-05:00`,
    which Joda turns into a fixed `-05:00` zone.

  The suite sets neither `user.timezone` nor Joda's provider properties
  (`org.joda.time.DateTimeZone.Provider`, `.NameProvider`): no file in the extracted suite mentions them.
  So the original ran with Joda's default providers and the host's zone. The port takes the zone ID as a
  host input in place of the JVM property, and the oracle must pin it (`-Duser.timezone`) so goldens do
  not depend on the recording machine. Until now `oracle/run-oracle.ts` has not pinned it, which was
  harmless only because no recorded class read the zone.
  (Corrected 2026-12-06, section 15: Java 8 does not set `user.timezone` at startup. It is `""` until the
  first read of the default zone, so the host's zone reaches Joda through `TimeZone.getDefault()`, and the
  port now models that.)
- **The zone data.** `org/joda/time/tz/data/` holds 406 compiled zone files plus `ZoneInfoMap`, 407 entries.
  They are carried byte-exact as resources (as ADL's properties files are; section 14), and the translated
  `ZoneInfoProvider` reads them.
- **Where the zone matters for ADL.** `compare` parses both strings into the default zone, rebuilds each
  from its fields with a zero millisecond, and compares. The zone changes the outcome only where a local
  time falls in a DST gap (the rebuild throws, and `compare` returns false) or overlap, so the scenarios
  for DateTimeValidator must include such times in zones with DST.

- **Java `long`.** 221 of the 751 reached methods do long arithmetic or take a long, among them 60
  `lcmp`, 17 `ldiv`, 12 `lrem`, 35 `l2i` and 18 shift and bitwise operations (`lshl`, `lshr`, `lushr`,
  `land`, `lor`, `lxor`: `CommonGJChronology.getMonthOfYear`, `CachedDateTimeZone.getInfo` and
  `createInfo`, `DateTimeZoneBuilder.readMillis`, the `hashCode`s). The port's existing convention holds
  (`bigint`, wrapped by `toJavaLong`; translation-conventions.md, and the oracle records a long as
  `{"long": "<decimal>"}`, exact). The slice adds helpers for division and remainder (truncating toward
  zero), the three shifts (count masked to 6 bits, `>>>` on the unsigned 64-bit value) and `(int)` of a
  long, each proven by jdk-oracle cases at MIN, MAX, plus and minus 2^53 plus and minus 1, and negative
  operands.

## 5. License

Joda-Time 1.1 is Apache License 2.0 (`META-INF/LICENSE.txt` and `META-INF/NOTICE.txt` in the jar). The
translated slice carries both files beside it.

## 6. Order of work

1. PR #12: the slice, its checks, and this note. Done.
2. PR #13: the oracle pins `user.timezone` to America/New_York for every recording; the long-instruction
   helpers (`javaLongDiv`, `javaLongRem`, the three shifts, `javaLongToInt`); the `GregorianCalendar` shim
   (`validate` only builds dates for years 1970 to 2038, so a jdk-oracle case covers every year and month).
   Done.
3. PR #14: the slice in the ledger and the JDK gate (section 7). Done.
4. PR #15, harness: parameter types named `org.joda.*` resolve in the scenario's class loader, so scenarios
   call Joda directly (100% coverage of the translated slice needs branches `DateTimeValidator` alone
   cannot reach); a Joda object is recorded as `{"obj", "str": "<joda>"}` on both sides, so recording never
   runs Joda code; a scenario-level `zone` (`user.timezone` and the JDK default zone, set before the
   scenario's class loader is made; unknown ids refused); the replay sets `user.timezone` likewise. The
   class registry initializes a superclass first and never runs an inherited `$clinit`, and the cycle rules
   are in translation-conventions.md section 4. `oracle/golden/joda-zone.json` records `DateTimeZone` ahead
   of its translation (section 8). Done.
5. PR #16, JDK shims with oracle evidence for the single-class components (section 9): `Math.log`,
   `String.concat`, `String.regionMatches`, `String.hashCode`, `Character.toUpperCase`/`toLowerCase(char)`,
   the no-message and message constructors of `IllegalArgumentException` and
   `UnsupportedOperationException`, and the clock's refusal. Done.
6. PR #17, the first translated Joda classes (section 10): `DurationFieldType` with its
   `StandardDurationFieldType`, `DurationField`, `UnsupportedDurationField`, `FormatUtils`, `NameProvider`
   and `DefaultNameProvider`, 57 of the 1,084 members, with the `HashMap` and `StringBuffer` shims they
   use. `ledger/ts-names.json` now names Joda's members too. Done.
7. The rest of the translation, in the order `npm run joda-slice -- --order` prints (section 7): the
   single classes PR #17 defers (section 10) together with the 66-class cycle, then `DateTimeValidator`.
   `Composite`'s `ArrayList` and `List` calls get their shim entries with it, its replay being their
   evidence.

## 7. The slice in the ledger, and the translation order

`ledger/joda-slice.json` now carries, per class, the SHA-256 of the class file, the JDK members its reached
methods use (`jdkRefs`; their union is the slice-wide list of 125) and the other slice classes it needs
(`jodaDeps`: superclass and interfaces, the owners of the members its reached methods use, and the classes
named by `new`, `checkcast`, `instanceof` and `anewarray`). `entryUnits` names the ADL unit the slice starts
from (`DateTimeValidator`).

**Ledger.** `loadLedger()` adds each slice class as a `java-class` unit with `library: "joda-time-1.1"`,
only the slice's members (1,084), and the tests of `DateTimeValidator`. `ledger.json` itself is unchanged:
it is ADL's code, regenerated from the eight ADL jars. The report counts the library on its own row
(`library:joda-time-1.1`), so ADL's totals (`all`, `kind:java-class`, the per-test rows) mean what they meant
before. Tagging a member the slice does not reach (e.g. `DateTime#toDateTimeISO()`, which the class declares)
is an R1 error, like any unknown member. Consumers about ADL's own call sites (`jdk-surface.ts`,
`regex-literals.ts`) skip library units; the exception-table test checks a library unit's listed members
only.

**JDK gate.** A started (translated) slice class must have every one of its `jdkRefs` in
`ledger/jdk-shims.json`, and a shim entry may now be justified by the slice's references as well as ADL's.
Until a Joda class is translated that gate runs over nothing, so a test checks it on real classes. When the
gate landed, `FormatUtils`' reached methods used 11 JDK members and the two not yet shimmed were `Math.log`
and `String.concat` (measured); both have oracle evidence now (section 9), so the test asserts that
`FormatUtils` needs nothing and that `DateTimeFormatterBuilder$Composite` still needs its four `List` calls.

**Order.** `--order` prints the strongly connected components of the `jodaDeps` graph, each after every
component it depends on (Tarjan). There are 25: 23 single classes (interfaces, `FormatUtils`, the unsupported
fields, the literal and composite printers, the providers), a cycle of two (`DurationFieldType` and its
nested `StandardDurationFieldType`, which it constructs and which extends it) and a cycle of 66 classes
holding 12,060 of the 13,599 instructions: `DateTimeZone`, `DateTime`, the chronologies, the fields, the
formatter and parser, and the zone builder all reach one another. (An earlier version of this note said 24
single classes; `--order` prints 23 and the cycle of two.) Inside a cycle only `extends` and `implements` must be ready when an
ES module is evaluated (other references are resolved at call time), so the classes of a cycle are listed by
inheritance depth within the slice, then by name. A test checks that every class comes after its
dependencies or in the same cycle after its supertypes, and that each cycle is strongly connected.

**Reading source.** `scripts/decompile.ts` now decompiles `joda-time-1.1.jar` too, with both CFR and
Vineflower, into `decompiled/` (git-ignored), as for ADL's jars.

## 8. The first closure, and the environment the slice reads

**First closure.** Initializing `DateTimeZone` from nothing loads 13 classes: `DateTimeZone` and the
`org.joda.time.tz` classes (the two providers and their interfaces, `ZoneInfoProvider`, `DateTimeZoneBuilder`
and four of its nested classes, `CachedDateTimeZone` and its `Info`, `FixedDateTimeZone`), measured with
`-verbose:class` in a fresh class loader. `ISOChronology.getInstanceUTC()` loads 55 and
`ISODateTimeFormat.dateTimeParser()` 18. `DateTimeZone`'s members still reach the offset formatter, so its
unit can only be complete with the rest of the cycle (R4); the zone golden is recorded now, so the
translation has its target. `oracle/golden/joda-zone.json` (20 scenarios, deterministic on re-record):
the default zone for 13 values of `user.timezone`, `forID` on 33 ids, `forOffsetMillis`, and
`getOffsetFromLocal` around 2005's transitions in four zones, before 1970, and past the precalculated
transitions. Facts it shows that the translation must reproduce: `forID` looks ids up case-insensitively
(`ZoneInfoProvider` keeps a `TreeMap` ordered by `String.CASE_INSENSITIVE_ORDER`); `"+5"` and `"+24:00"` are
refused but `"+05:30:15.250"` is read; `EST` resolves to `America/Indianapolis`; a default of `Asia/Kolkata`
ends at UTC.

**Environment.** Besides the zone (section 4), the slice reads:
- locale data: `GJLocaleSymbols` reads `DateFormatSymbols` for the default locale (month, weekday, era and
  AM/PM names) and `DateTimeParserBucket` reads `Locale.getDefault()`; `DateTimeZone.forTimeZone` reads
  `TimeZone.getDisplayName()` (it is how `Asia/Kolkata` ends at UTC). The oracle pins en_US
  (`run-oracle.ts`), so the shims carry the en_US values, with jdk-oracle evidence;
- the clock: `DateTimeUtils.currentTimeMillis()` is reached, but only from paths that take "now" for a null
  instant, which `DateTimeValidator` never passes. Its shim refuses ("not supported by the port"), so a
  replay that reaches it fails instead of depending on the time it runs.

## 9. JDK shims for the single classes

The 23 single classes use 18 JDK members the shims did not cover. Ten of them get entries in PR #16, each
with jdk-oracle evidence (`oracle/jdk-cases.ts`, appended after every earlier case, so all 40,473 earlier
records re-record byte-identically):

- `Math.log` (`src/java/math.ts`), used only by `FormatUtils` to count an int's decimal digits as
  `(int) (Math.log(value) / LOG_10) + 1` for values of 10000 or more. JavaScript's `Math.log` is **not**
  bit-identical with Java 8's: case `logBits` (computed by the JVM in `oracle/stubs/portoracle/MathOps.java`,
  since Nashorn would use its own arithmetic) records `LOG_10` and every int from 9700 to 10300, and six of
  them differ by exactly one ulp (9855, 9986, 10014, 10040, 10084, 10233). They are listed in
  `oracle/known-divergences.json`, and `scripts/list-divergences.ts` refuses any log divergence that is not
  one ulp. What `FormatUtils` observes is the digit count, which can only change where the quotient is
  within a few ulps of an integer, at a power of ten; case `digitCountRuns` computes it in the JVM for every
  int within 10000 of each power of ten from 10^4 to 10^9 and the top 10001 ints (120,007 ints) and records
  the runs. They are equal. They also show a Joda quirk the port keeps: 1,000,000 and 1,000,000,000 are
  counted as 6 and 9 digits, because the quotient falls just short of the integer. Plants: a log rounded
  differently (`log10(x) * LN10`) is caught by `logBits`, and a log 1e-15 high is caught by
  `digitCountRuns` on its own (10000 counted as 4 digits).
- `String.concat` (null argument: NullPointerException), `String.regionMatches(boolean, ...)` (68 cases:
  case pairs, offsets and lengths at, past and below the bounds, a null argument), `String.hashCode`
  (Joda's type names, overflow, non-ASCII), and `Character.toUpperCase`/`toLowerCase(char)` (already proven
  on every char by `caseTable`).
- The constructors of `IllegalArgumentException` and `UnsupportedOperationException`: case `throwable`
  builds every exception class `runtime.ts` models that has a `(String)` constructor (21 classes) with no
  message, an empty one and text, and records `toString()`, `getMessage()` and the superclass chain. That
  evidence found two defects in the existing exception model, both fixed, with plants: an empty message was
  read as no message (`"java.lang.X"` instead of `"java.lang.X: "`, and `getMessage()` null instead of
  `""`), and `InternalError` was placed directly under `Error` instead of under `VirtualMachineError`. No
  ADL replay changed with the fix.
- `System.currentTimeMillis`: refused (section 8).

The other eight, `ArrayList.<init>()`, `List.add`/`get`/`size`, `HashMap.<init>(int)`/`get`/`put` and
`StringBuffer.append(Object)`, are plain collection and string calls whose behavior depends on how the
translated classes use them (the maps are keyed by `DurationFieldType` and `DateTimeFieldType`, which do
not override `equals` or `hashCode`, so by identity). Their entries land with those classes, whose replay
is their evidence: the `HashMap` three and `StringBuffer.append(Object)` in PR #17 (section 10), the
`ArrayList` and `List` four with `Composite`.

## 10. The first translated classes (PR #17)

Seven classes, six of the 25 components (the 2-cycle counts once), can be translated and replayed before
the 66-class cycle: no reached member names a cycle class, and each can be run on objects that need no
cycle class.

| Class | Reached members | Replayed through |
|---|---|---|
| `DurationFieldType` | 29 | the twelve static factories and fields, `getName`, `toString` |
| `DurationFieldType$StandardDurationFieldType` | 2 | its constructor, through the outer class's initializer; field reads of `iOrdinal` and the inherited `iName` |
| `DurationField` | 1 | its constructor, run under every `UnsupportedDurationField` |
| `UnsupportedDurationField` | 16 | `getInstance` (empty cache, cached, null type), every reached method, `equals` against six kinds of argument |
| `FormatUtils` | 6 | `appendPaddedInteger` (30 values by 7 sizes), `appendUnpaddedInteger`, `parseTwoDigits`, `createErrorMessage` |
| `NameProvider` | 0 | an interface with no reached member |
| `DefaultNameProvider` | 3 | its constructor and `createCache` |

The replay (`test/joda-singles.test.ts`, 9 scenarios) equals the jar on Java 8. 45 plants, all caught,
are in `oracle/plants/joda-singles.json`. Three things the evidence settled:

- `UnsupportedDurationField.cCache` has no `<clinit>`, so its translation gets the untagged `$clinit` that
  restores null (translation-conventions.md section 4). That reset is observable: a scenario reads the
  static at its start, and the JVM gives null in each fresh class loader. Without the reset the replay
  finds the previous scenario's map, so the reset is planted and caught, not an equivalent mutant.
- `FormatUtils` negates an int as `-v | 0`. With plain `-v`, removing the `Integer.MIN_VALUE` branch from
  either append method changed nothing in JavaScript, because `-(-2147483648)` does not wrap there and the
  general path prints the same digits. Both plants were missed. With the int negation, the branch's removal
  prints `-0`, as the bytecode without it would, and both plants are caught.
- `createErrorMessage` computes `errorPos + 32` in int. At `Integer.MAX_VALUE` it wraps negative, and the JVM
  throws `StringIndexOutOfBoundsException` even for a four-character text. The translation keeps that with
  `| 0`.

The other 18 single classes are deferred to the cycle's PR. `npm run -s joda-deferral-reasons`
(`scripts/joda-deferral-reasons.ts`) prints, from `ledger/joda-slice.json`, the facts each reason below
rests on, for every class outside the 66-class cycle:

- A reached member's descriptor names a cycle class: `UnsupportedDateTimeField` (4 members, through
  `DateTimeFieldType`), and `DateTimeFormatterBuilder`'s `CharacterLiteral`, `StringLiteral` and
  `Composite` (`parseInto` takes a `DateTimeParserBucket`, `printTo` a `Chronology` and a `DateTimeZone`).
- Nested in a cycle class, so they live in its module (translation-conventions.md section 1: inner
  classes live in their outer class's module): `DateTimeParserBucket$SavedField`, `AssembledChronology$Fields`, `DateTimeUtils`'s
  `MillisProvider` and `SystemMillisProvider`, `BaseGJChronology$YearInfo`, and the three literals above.
- Reached members that can run only on objects of cycle classes. `Chronology` and `DateTimeField` have one
  reached member each, the constructor, and are abstract. Every `Chronology` Joda makes is of a cycle
  class (`DateTimeZone$1`, `GregorianChronology`, `ISOChronology`, `ZonedChronology`). So is every
  `DateTimeField` (17 cycle classes), except `UnsupportedDateTimeField`, which is deferred above.
  `BaseDurationField` (7 members) is abstract, and every subclass Joda instantiates is in the cycle:
  `PreciseDurationField`, `ScaledDurationField`, `ZonedChronology$ZonedDurationField` and
  `ImpreciseDateTimeField$LinkedDurationField`. `DecoratedDurationField` (4 members) is concrete, but Joda
  never instantiates it directly. Its constructor throws "The field must be supported" unless it is given
  a supported `DurationField`, and every supported one is a cycle class (`UnsupportedDurationField` is
  the only other kind).
- Interfaces with no reached member: `DateTimePrinter`, `DateTimeParser`, `ReadableInstant`,
  `ReadableDateTime`, `tz.Provider`. Their declarations wait for their implementers, which are in the
  cycle or deferred above. `NameProvider` is translated now because its implementer is.

PR #17 also made each plant file's anchors a test (`test/plant-anchors.test.ts`). Plants run only on
request, and two anchors had gone stale without notice. `javaRegionMatches` (PR #16) repeated a line of
`javaEqualsIgnoreCase`, so the whole jdk-shim plant file stopped at that plant. And this PR's own change
to the replay's `usesUnset` line broke a `subject.json` anchor. Both are fixed, and both files' plants
were rerun: jdk-shim 74 of 74 caught, subject 52 of 52.

## 11. Splitting the cycle: member order and batches (PR #18)

The 66-class cycle is too large for one reviewable pull request, so it is translated in batches. Two ways
of cutting it were measured with `npm run -s joda-member-order` (`scripts/joda-member-order.ts`), which
builds the graph of the slice's reached members and finds its strongly connected components:

| Graph | Nodes (members) | Edges | Components | Largest component |
|---|---|---|---|---|
| Run-time: a virtual call needs every instantiated override (as RTA reaches them) | 1,175 (1,084) | 6,978 | 800 | 371 members, 10,033 instructions, 69 classes |
| `--typed`: a virtual call needs only the declaring type | 1,175 (1,084) | 4,285 | 481 | 428 members, 6,203 instructions, 36 classes |

Neither largest component is a translation unit that can be replayed on its own. The typed core is a
dispatch-completeness core: it says what must be declared for the TypeScript to typecheck, not what must
exist for a scenario to run. A member can only be replayed when an object of its class can be built from
translated code, so batches follow constructible receivers, and 100% coverage plus the replay are the
check that a batch is complete.

**Batch A (this PR).** The duration fields, whose receivers need only `DurationFieldType` (PR #17):
`BaseDurationField`, `PreciseDurationField`, `MillisDurationField`, `DecoratedDurationField`,
`ScaledDurationField`, and `FieldUtils`' four overflow checks (`safeAdd` x2, `safeMultiply`, `safeToInt`).
`FieldUtils` is the first split class (translation-conventions.md section 2): its two `verifyValueBounds`
overloads build an `IllegalFieldValueException`, which comes in Batch B. Replay: `test/joda-durations.test.ts`,
4 scenarios, 356 calls equal to the jar; 70 plants, all caught (`oracle/plants/joda-durations.json`), and 2
equivalent mutants with their reasons.

**Batch B (next).** The date-time fields that need no chronology: `DateTimeFieldType`'s remainder
(`<clinit>`, 23 accessors, `toString`), `StandardDateTimeFieldType` without `getField`, `BaseDateTimeField`,
`PreciseDurationDateTimeField`, `PreciseDateTimeField`, `OffsetDateTimeField`, `DividedDateTimeField`,
`RemainderDateTimeField`, `ZeroIsMaxDateTimeField`, `DecoratedDateTimeField`, `UnsupportedDateTimeField`,
`IllegalFieldValueException`, and `FieldUtils.verifyValueBounds` x2 (which completes `FieldUtils` and adds
its unit tag).

**Deferred past B.** `ImpreciseDateTimeField` (its linked duration field needs a chronology's field),
`GJLocaleSymbols`, reading the zone data and setting up the `DateTimeZone` provider, and
`DateTimeFormatterBuilder`.

What Batch A settled, besides the translation:

- **Identity hash codes.** `PreciseDurationField.hashCode` adds its type's `Object.hashCode()`. The oracle
  now runs the JVM with `-XX:hashCode=2`, under which every identity hash is 1, and the port models it as 1
  (translation-conventions.md section 4, "Identity hash codes"). No existing golden changed.
- **Long arguments.** A scenario gives a long past 2^53 as `{"long": "<decimal>"}`; both sides refuse an
  unsafe number or an out-of-range text (section 6).
- **A Joda 1.1 defect kept.** `FieldUtils.safeMultiply(Long.MIN_VALUE, -1)` returns `Long.MIN_VALUE`: the
  product wraps, and the check `total / val2 != val1` wraps the same way, so it passes. The golden records
  it, and a plant that divides without wrapping is caught.
- **The JDK gate saw split classes too late.** It held a Joda class to its JDK references only once the
  class had its unit tag, so `FieldUtils` passed while `ArithmeticException(String)` and
  `StringBuffer.append(long)` had no shim entry. The gate now reads, from the jar, the JDK references of
  each translated member of every class with a member tag. It failed naming both, and both entries are now
  in `ledger/jdk-shims.json`; three plants in `oracle/plants/joda-gate.json` keep it honest.
- **The oracle lost log records.** `LogManager` holds loggers weakly, and a collection could replace an ADL
  logger before ADL fetched it, without the capture handler. The harness now holds them (section 6,
  "Logging capture").

## 12. Batch B: the date-time fields (phase1/joda-fields)

Translated: `DateTimeField` (abstract, the declarations reached code calls through it),
`DateTimeFieldType` with its static initializer, 23 accessors, `getName` and `toString`,
`StandardDateTimeFieldType` (all but `getField`), `IllegalFieldValueException`,
`FieldUtils.verifyValueBounds` x2, `BaseDateTimeField`, `PreciseDurationDateTimeField`,
`PreciseDateTimeField`, `DecoratedDateTimeField`, `OffsetDateTimeField`, `DividedDateTimeField`,
`RemainderDateTimeField`, `ZeroIsMaxDateTimeField` and `UnsupportedDateTimeField`.

Replay: `test/joda-fields.test.ts`, 8 scenarios, 1,512 calls equal to the jar. Every translated line,
branch and function is covered. Plants: 125 in `oracle/plants/joda-fields.json`, all caught, with 3
equivalent mutants and their reasons. The first mismatch of every plant was read. 124 are record
differences on the planted member. For two of them ("the unit field not kept", "the range field not
kept") the difference shows in a later scenario, because the `PreciseDateTimeField` scenario stops first
at a `same` step that refuses the null ref. The 125th is the cache reset below. The changed oracle
(Number boxing, the `double` step) reproduces every earlier golden byte for byte.

A fourth candidate equivalent did not hold up: `IllegalFieldValueException` under `RuntimeException`
in `runtime.ts`. No replay here could see it, because nothing in the batch catches
`IllegalArgumentException`, and the whole suite passed with it planted. Rather than argue it away, a
gate test now holds every translated Joda exception class's superclass and package to the class file
(`test/jdk-surface.test.ts`). The mutant is a plant in `oracle/plants/joda-gate.json`, caught, together
with a plant that hides an exception class from that test.

**Split classes.** With `verifyValueBounds`, `FieldUtils` is complete and has its unit tag. Three classes
are split now:

- `StandardDateTimeFieldType` waits for `getField(Chronology)`, which needs the chronologies.
- `BaseDateTimeField` waits for `remainder(long)`.
- `PreciseDurationDateTimeField` waits for `set(long, int)` and `getMaximumValueForSet`.

The last three members were translated and then held back, because every translated subclass overrides
them. `GJEraDateTimeField` and `ImpreciseDateTimeField` inherit `remainder`, and the four chronology day
and week fields inherit `set`. A replay can run these members only through those classes, so they come
with them (translation-conventions.md section 2). The split-class test of the Joda JDK gate
(`test/jdk-surface.test.ts`) now checks this structurally. It finds `StandardDateTimeFieldType` by its
member tags, with no unit tag, and checks the per-member JDK reading on `FieldUtils` as a fixed case
that does not depend on which class happens to be split.

**Two test doubles.** No translated class is imprecise yet, and none is a supported field without a
duration field, but the original accepts both and branches on them. The scenarios use a `double` step
for each (translation-conventions.md section 6, "Test doubles"), checked through the golden: the JVM's
own adapter records the `UnsupportedOperationException` that the TypeScript double has to match.

What the scenarios had to be widened for. Each change came from planting a mutant that the first
scenarios did not catch:

- **Truncating instead of flooring.** Every negative bound and wrapped value first used was a multiple
  of the divisor, and for those `/` and floor agree. Divisor 7 over -50..49 and -200..-101, and minute
  37 (wrapped value -13), separate them.
- **The `(int)` cast in `PreciseDateTimeField`.** A range of Long.MAX_VALUE units truncates to -1, which
  only shows that the constructor throws. A range of 2^32 + 60 ms truncates to a valid 60, so
  `getMaximumValue` answers 59, while `get` divides by the untruncated long and answers 15 at
  2^32 + 59.
- **`UnsupportedDateTimeField`'s cache reset.** Every scenario makes new `DateTimeFieldType` keys, so a
  stale entry can never be hit by identity. The only trace of a missing `$clinit` reset is the map
  itself, read at the start of the next scenario. Without the reset it is not empty, and the replay
  refuses to print a non-empty `HashMap` (its order is the hash order). That refusal is how the plant is
  caught. It is the one plant caught by a harness error instead of a record difference.
- **Identity of a stored field.** `DividedDateTimeField.getDurationField` returning an equal new
  `ScaledDurationField` on each call is caught only by the `same` step that compares it with the
  `RemainderDateTimeField` built from it.

Joda 1.1 behavior the golden keeps, each with a plant against it: `ZeroIsMaxDateTimeField`'s message
spells "minumum". `DividedDateTimeField.remainder` is `set(instant, get(wrapped.remainder(instant)))`
rather than `instant - roundFloor(instant)`. `OffsetDateTimeField`'s shifted bounds wrap as ints
(offset Integer.MAX_VALUE over 0..59 gives a maximum of Integer.MIN_VALUE + 58).

## 13. Batch C: GJLocaleSymbols (phase1/joda-zones)

**Why this class, and why alone.** After Batch B, every class left in the cycle but one needs
`DateTimeZone`'s static initializer. A zone object cannot be built without it, and neither can a
chronology (`ISOChronology` reads `DateTimeZone.UTC`) or a parser bucket (`setZone` reads
`DateTimeZone.UTC`). That initializer calls `forID` and `forTimeZone`, and through `parseOffset` they
reach `ISOChronology` and the offset formatter (`DateTimeFormatterBuilder.appendTimeZoneOffset`,
`DateTimeFormatter.parseMillis`, `DateTimeParserBucket`). A translation cannot hold back part of a member,
so `DateTimeZone.$clinit` comes only with all of them. The one exception is `GJLocaleSymbols`, whose only
Joda dependencies, `DateTimeFieldType` and `IllegalFieldValueException`, are already translated. It is
the whole of Batch C and has its unit tag. Joda: 308 of 1,084 members (278 before).

Only the parsing side is reached: `forLocale`, the four text-to-value methods, the constructor and its
helpers. DateTimeValidator never prints a name, so the value-to-text methods and the length getters are
not translated.

**What it needed from the JDK.** A model of `java.util.Locale` (the two-string constructor, with Java 8's
ASCII-only case change and the he/yi/id to iw/ji/in mapping) and `java.text.DateFormatSymbols`, which
carries en_US and fr_FR only (src/java/Locale.ts). en_US is the oracle's default and all the Test Suite
reaches. fr_FR is there so the constructor's other branch (`"en".equals(locale.getLanguage())` false: no
BCE and CE) can be replayed; without it that branch could neither run nor be exempted, because it is not
dead in the original. Java 8's fr_FR eras are `["BC", "ap. J.-C."]`, an oddity of the JRE's data that the
port keeps. Also `TreeMap(Comparator)`, `WeakHashMap` and `WeakReference` (collections.ts),
`String.CASE_INSENSITIVE_ORDER` (casing.ts) and `System.identityHashCode(null)` = 0 (runtime.ts).
New jdk-oracle cases check the data and the comparator: "dateFormatSymbols", "caseInsensitive"
(28 pairs, the exact int), "locale" (10) and "identityHashNull". The 41,269 earlier results of
`oracle/jdk-golden.json` are unchanged.

**Evidence.** `test/joda-locale.test.ts` replays 4 scenarios, 537 calls, equal to the jar:
- the caches: one object for one Locale, for an equal Locale made separately, and for one given in the
  other case; a different object for null (WeakHashMap's null key, whose symbols hold the default
  Locale) and for fr_FR; the fast cache's slots before and after;
- every element of the six realigned arrays and the six maximum lengths, for en_US, the default and fr_FR;
- every name, short name and numeral, in three cases, with near misses, null, and the letters whose Java
  folding differs from JavaScript's (dotless i, long s and dotted capital I match April, August and
  September; the micro sign does not match M).

Plants: 55 in `oracle/plants/joda-locale.json`, all caught, every first mismatch a record difference on
the planted member, with 8 equivalent mutants. Each equivalent was planted and run against the whole
suite before its reason was written. One of them (maxLength skipping the first name) holds only for
the names the port carries, and its reason says so. Eleven more plants, on the comparator,
`identityHashCode(null)`, the Locale model and the carried data, are in `oracle/plants/jdk-shim.json`,
where the jdk-oracle cases catch them. Three of these (equals on the language only, the empty thirteenth
month dropped, the language not lowercased) were first planted against the replay and missed or caught
only by the port's own refusal: with the two carried Locales they cannot show through GJLocaleSymbols.
Two scenario steps were removed for the same reason. `same` steps on the fast cache's slots refused a
null slot as a harness error, which hid two plants' record differences, and the element steps record
those slots anyway.

**Not lazy yet.** The class is in the 66-class cycle, but no module of the cycle imports it yet, and its
initializer makes an empty array and an empty map, so it is initialized when its module loads, as
`DateTimeFieldType` is. The batch that imports it from inside the cycle makes it lazy
(translation-conventions.md section 4).

**What is left: one block.** Every remaining Joda member needs `DateTimeZone.$clinit` to build its
receiver. The forward closure of `$clinit` in the run-time member graph (scripts/joda-member-order.ts,
without `--typed`) holds 719 of the 776 remaining members, 9,810 instructions, and a batch must hold all
of it: 100% coverage needs every branch and override a translated member can reach. The other 57 members
(957 instructions) are outside the closure: the `ISODateTimeFormat` and `DateTimeFormatterBuilder`
members the offset parser never uses, and `DateTime`, `AbstractDateTime` and the `BaseDateTime`
constructors. They can follow in a pull request of their own. Section 11's 428-member typed core is
smaller, but it measures what typechecks, not what coverage requires.

## 14. The zone data carried (phase1/joda-tzdata)

`ZoneInfoProvider` opens `<dir>/ZoneInfoMap` and `<dir>/<zone id>`, `<dir>` being the String constant
"org/joda/time/tz/data" in `DateTimeZone.getDefaultProvider`. The slice builder now records, under
`resources` in ledger/joda-slice.json, every jar entry under a directory (at any depth) that a String
constant of a slice class names, with its SHA-256: the 407 entries of the zone data and nothing else. Which
zone file opens depends on the host's zone, so all of them are in the slice.

`loadLedger` adds them as resource units with `library: "joda-time-1.1"`. scripts/carry-resources.ts now
reads the ledger through `loadLedger` and carries them as it carries ADL's resources: one module each
under src/resources/org/joda/time/tz/data/, base64, with the jar's SHA-256. test/resources.test.ts decodes
and re-hashes every one. The ledger report's `library:joda-time-1.1` row now counts the 1,084 members plus
the 407 resources; members translated are still 308 of 1,084.

Plants: joda-slice.json +2 (only the named directory, without its subdirectories; the hash taken over the
entry name), ledger-library.json +2 (zone data units not added; not marked as library). All caught.

## 15. The rest of the slice (phase1/joda-core)

This batch translates every reached Joda member still open after section 13: the closure of
`DateTimeZone.$clinit` and the 57 members outside it, together, 776 members: 767 translated and 9 inlined. The ledger's
`library:joda-time-1.1` row is now 1,491 units: 1,075 members translated, 9 inlined and 407 resources,
100%. The 66-class cycle loads through one generated barrel, `src/org/joda/time/cycle.ts`
(translation-conventions.md section 3, checked by test/joda-cycle-barrel.test.ts).

**The default zone.** `DateTimeZone` is lazy. Its initializer reads `user.timezone` at the class's first
use, not when its module loads, as Java does. test/class-init.test.ts sets London, makes the first use, sets
Tokyo and expects London, once for each first use the slice has: `UTC`, `getDefault`, `forID("UTC")`,
`forOffsetMillis(0)`, `forTimeZone(TimeZone.getDefault())` and `ISOChronology.getInstance()`.

Java 8 does not set `user.timezone` from the host's zone at startup (corrected 2026-12-06; an earlier
version of this section said it did). oracle/probes/TzProbe.java, run on jre1.8.0_491, prints `[]` before
the first `TimeZone.getDefault()` and the host's zone after it; with joda-time-1.1.jar loaded first, Joda's
default comes from `forTimeZone(TimeZone.getDefault())`, since `forID("")` throws. `javap -c -p` of that
runtime's `TimeZone` gives the rule: `getDefault()` clones `getDefaultRef()`, which runs `setDefaultZone()`
while no default is kept. That takes `user.timezone`, or, when it is null or empty, the host's zone from the
native lookup (`lib/tzmappings` on Windows), keeps the zone, and writes its id to `user.timezone` (through
`TimeZone$1`). `setDefault(zone)` only replaces the kept zone. Every `Calendar` constructor starts with
`getDefaultRef()`, so DateTimeValidator's `new GregorianCalendar(y, m, 1)` is such a read too.

The port models this (src/java/TimeZone.ts, src/java/system.ts, src/java/calendar.ts): the property
starts `""`, the host supplies its zone with `setHostZone` in place of the native lookup, and the first read
derives, keeps and writes the zone. So whether Joda's initializer finds the property set depends, as in the
original, on whether anything read the default zone first. For the ids a Windows host can map to, that
order changes Joda's default for exactly two: oracle/probes/order-probe.js runs Joda's own initializer both
ways for the 132 distinct Java ids in tzmappings and three custom ids, 135 in all, and finds `EET` (EET, or Europe/Bucharest when Joda
loads first) and `GMT` (Etc/GMT, or UTC). Within ADL code the port reproduces the order, since every JDK
model that reads the default zone in Java does here. What ran in the Java Plug-in before the applet's code
started is not in the jars: a host that knows it read the zone calls `TimeZone.getDefault()` before
starting the Test Suite's classes.

The joda-zones scenarios record both routes: `default-<zone>` with the property set to the zone's id, and
`host-<zone>` (new) with it `""` (call-oracle.js `userTimezone`), for the same 12 zones plus EET. The 30
earlier scenarios re-recorded byte-identically.

`forTimeZone` asks for a display name only for an id Joda cannot resolve. The port carries those names
alone, in src/java/TimeZoneNames.ts, generated by scripts/jdk-zone-names.ts from oracle/jdk-zones.json, the
Java 8 runtime's ids and en_US long names (632 ids). A custom id ("GMT+05:30") names itself. Any other
display-name request is refused.

**Branches the Test Suite cannot run.** Each is exempted with a one-line reason (`// Dead in the
original: ...` above `/* node:coverage ignore next */`), or reaches a JDK model that refuses it:
- The provider and name-provider properties are never set: the applet tags pass no `java_arguments`. So
  `Class.forName(...).newInstance()` is refused (src/java/Thread.ts), and so are the cache-size reads through
  `Integer.getInteger` when a property is set (src/java/system.ts).
- Joda hands an exception to the thread group only when a provider fails to load, and the jar's data
  always loads, so `Thread.currentThread()` is refused too. test/tzdata.test.ts holds the facts these
  exemptions rest on. It reads the 407 carried entries with its own reader, written from
  `DateTimeZoneBuilder.readFrom`'s format rather than the port's translation, so a defect in the
  translation cannot hide a fact. It asserts that the zones ZoneInfoMap names and the files carried are the same set, that every alias
  names a zone, that no two ids differ only in case, and exact counts of each encoding, tag, mode and recurrence form, including those that never
  occur.
- `UTCProvider` is the fallback for a provider that fails, so the Test Suite never constructs one. The
  joda-zones scenario "utc-provider" drives it directly.

Branch exemptions in src/org/joda: 116, up from 1 (DateTimeFormatterBuilder 43, DateTimeZoneBuilder 19,
ZoneInfoProvider 11, DateTimeZone 11, DateTimeParserBucket 6, AssembledChronology 6, four each in
DateTimeFormatter, DateTimeUtils and ZonedChronology, three in BaseGJChronology, two in
CachedDateTimeZone, and one each in UnsupportedDurationField, DateTimeFieldType and AbstractInstant).

**`forTimeZone`'s `id === "UTC"` arm (DateTimeZone.ts, lines 115-117).** It runs only when
`forID(user.timezone)` has failed and `TimeZone.getDefault()` is "UTC": on a Windows host set to UTC
(tzmappings line 221 maps "UTC" to "UTC") where nothing read the default zone before Joda. An earlier
version left it uncovered on the premise that the property always names the default zone, so `forID("UTC")`
would answer first; the premise was Java 8's startup, which section 15's default-zone paragraph corrects.
Scenario host-UTC now covers it. Removing the arm is an equivalent mutant: `"UTC"` then reaches the
provider, whose map holds `DateTimeZone.UTC` itself (ZoneInfoProvider.loadZoneInfoMap), so the same object
comes back. It was planted and missed, and the reason is in joda-core.json. An arm returning another UTC zone
is caught by host-UTC's last step, which records that the default is the UTC constant itself.

**JDK.** The JDK models the batch needed are `DataInputStream`, class-loader resources, `SoftReference`,
`TreeMap` remove and `keySet`, `Set` and `Collections`, `HashMap` keys with `equals` and `hashCode`,
`Arrays`, `TimeZone`, and the refused `Class.forName` and `Thread`. ledger/jdk-shims.json gains 65
entries for the Joda slice, each citing its proof: 27 replay, 18 jdk-oracle plus replay, 5 native plus
replay, and 15 with nothing reachable. One new jdk-oracle op, `abs` of a long, catches a `Math.abs` that
makes `Long.MIN_VALUE` positive. oracle/jdk-golden.json grows from 41,310 to 41,515 results; the earlier
results are unchanged. The casts are C10 to C18 in translation-conventions.md: two can fail and keep
HotSpot's `ClassCastException` message, and seven cannot fail and stay plain `as`.

**Evidence.** Five replays, each equal to the jar:

| Replay | Scenarios | Calls |
|---|---|---|
| test/joda-chrono.test.ts | 117 | 93,627 |
| test/joda-zones-all.test.ts (every carried zone) | 406 | 50,750 |
| test/joda-format.test.ts | 15 | 12,090 |
| test/joda-direct.test.ts | 14 | 11,942 |
| test/joda-zones.test.ts | 44 | 1,293 |

joda-chrono covers the 7 chronologies used as receivers, each date field's methods over month, year and
week boundaries, `withZone` and `withUTC`, and object identity among the duration fields of three zoned
chronologies (1,967 `same` steps). joda-direct walks the jar's own formatter trees for the eight ISO
formatters the slice reaches, printer by printer and parser by parser. Each node prints two instants, and
each formatter parses 25 texts, including "" and fields one digit too long. The joda-*, timezone, tzdata and
class-init tests come to 657, all passing.

**Plants.** oracle/plants/joda-core.json has 262 plants, all caught by the replays, 39 equivalent mutants
with their reasons, and 1 hang. The candidates come from scripts/propose-plants.mjs: at most two
single-line mutants per tagged method, of different kinds, over the 33 files of the batch, 301 in all.
The script is deterministic, and running it again gives the same three candidate files byte for byte. The
first run caught 241. Most of the 60 it missed changed a branch no scenario reached yet, so the with-zone,
boundary, ISOYearOfEra and formatter-tree scenarios were added for them, and they caught 21 more. One plant
was written by hand: `ZonedChronology.convertField` never finding a converted field again, caught by the
duration-identity scenario.

The 39 equivalents (17 chronology, 10 zone, 12 format) were each planted and run against the whole replay
glob before their reason was written. Two reasons were wrong when first written, and were rewritten
after reading the code again: why a `GregorianChronology` cache of 8 behaves as one of 7, and where week 1
of a weekyear can start. The 12 format equivalents were also searched for a difference directly.
scripts/diff-parse.mjs loads the port and a planted copy side by side and parses the same texts with the
eight reached ISO formatters, through both `parseMillis` and `parseDateTime` (the instant and the zone it
returns): base ISO texts with one to three random edits, from a fixed seed. Over
112,747 distinct texts, none of the 12 changed any outcome. The search was checked first on a mutant
the replays catch (day of month parsed with 3 digits): 10,475 differing outcomes over 62,580 texts; and
against an unplanted copy it finds none. A first version called only `parseMillis`, which left the two
`parseDateTime` mutants unsearched; the search was extended and all 12 run again.
scripts/diff-plants.mjs plants each in turn. scripts/joda-stale-state-paths.mjs backs the hardest reason,
`SavedState.restoreState` returning false. From the jar's recorded trees it finds the 9 MatchingParser
options, of 26 after a first option, that reach a nested MatchingParser past literals only. All 9 have
one of two shapes, and the reason argues both.

Three kinds of catch are weaker than a record difference, 10 plants in all:
- 8 zone plants were caught only by a refusal, not by a recorded value. 6 hit `Thread.currentThread`
  (`DateTimeZoneBuilder.readFrom`, `readMillis`, `PrecalculatedZone.readFrom` twice, and
  `ZoneInfoProvider.readZoneInfoMap` twice), and 2 hit `ClassLoader.getSystemResourceAsStream`
  (`ZoneInfoProvider`'s constructor and `openResource`). The 6 make reading the jar's zone data throw,
  which the original reports to the thread group; the 2 take the branch for a null class loader, which a
  class loaded from the jar never has. The port refuses both paths because the original never takes them.
- 1 plant was caught by a crash: `GregorianChronology.getInstance` with the null test inverted recurses
  until the stack overflows ("Maximum call stack size exceeded"), before any record is compared.
- One mutant hangs, the inverted overflow test in `Fraction.getFractionData`, which loops forever. It was
  caught only by being killed. scripts/plant-defects.ts has no timeout, so it is kept under `hangs` in
  the plant file, with what was observed, and not under `plants`.

The final run of all 262 plants caught every one, and only these 9 without a record mismatch.

Other plant files: class-init.json 11 to 18, among them `DateTimeZone` made eager and `initClass` removed
from each first use. timezone.json is new with 8, tzdata.json is new with 6, and jdk-shim.json goes from 85
to 91. All are caught.

The default-zone correction (2026-12-06) adds to these. joda-core.json gains one hand-written plant, the
UTC arm returning another UTC zone, caught by host-UTC, and one equivalent, the arm removed. That makes 263
plants and 40 equivalents. Only the new plant was run: the change adds scenarios and touches no file the
other 262 plant. timezone.json goes from 8 to 15. One plant was replaced: "getDefault returns one shared
object" became "getDefault returns the kept zone itself". Seven are new, for the lazy model: the
write-back, the property before the host's zone, `""` read as unset, the kept zone, `setDefault`, the
starting `""`, and the calendar's read. All 15 are caught by test/timezone.test.ts.

**Decided (user, 2026-12-06).** The first pinned version of the port reproduces the original 1-to-1, its
bugs included; a later version fixes them where necessary. Java 8 (the oracle's jre1.8.0_491) is the
original: where Java 6 and 8 differ in this slice, Java 8's recorded behavior is the reference, and no
Java 6 check is needed. So the default zone is not a production choice: the port models what Java 8 does
(above). The ClassCastException text of the C11 cast stays Java 8's.

## 16. DateTimeValidator (phase1/datetime-validator)

The slice's entry class is translated: src/org/adl/datamodels/datatypes/DateTimeValidator.ts, all 10
members (the constructor, `compare`, `validate`, `mIncludeSubSecs` and the six bound constants). It is
translated from Vineflower's text, not CFR's. CFR folds two index advances into conditions. After the
seconds it shows `!bl && this.mIncludeSubSecs && (n2 += 2) != string.length()`, but the bytecode
advances first, unconditionally (`javap -c`: `iinc 3, 2` at offset 589, before `getfield mIncludeSubSecs`).
In CFR's order every time without sub-seconds would fail validation when `mIncludeSubSecs` is false. The
golden shows `validate("2005-10-08T12:34:56")` returns 0 there, and the first replay of a CFR-faithful
translation failed on exactly those calls. The offset's minutes have the same fold, which cannot change
the result there; the translation follows the bytecode anyway.

**Evidence.** test/datetime-validator.test.ts replays oracle/scenarios/datetime-validator.json, 6 scenarios
and 703 calls, equal to the jars:
- `validate`, with both constructors, over 140 inputs aimed at each step of the scan: the year and its
  bounds, each separator, each field at and past its bounds, every month length and leap years
  (`GregorianCalendar.getActualMaximum`), the sub-second count, the zone designator and the offset, and
  `Integer.parseInt`'s own edges (a sign, Arabic-Indic and fullwidth digits);
- `compare` under five default zones (America/New_York, UTC, Europe/London, Australia/Lord_Howe,
  Asia/Kolkata), each pair in both orders. The pairs cover equal instants written differently, dropped
  sub-seconds, week and ordinal dates, nulls and unparsable text, and 2005's DST gaps and overlaps in the
  three zones that have them, Lord Howe's half-hour shift included.

Coverage of the file is 100%, with no exemption. Plants: oracle/plants/datetime-validator.json, 29 plants,
all caught, every first mismatch a record difference. Three come from scripts/propose-plants.mjs. The
other 26 were written for this class: each bound, separator and catch, the constructor's argument, and
CFR's order. 2 equivalents carry their reasons: an empty sub-second, and an offset of one digit. In both,
the weakened guard is followed by a call that throws (`Integer.parseInt("")`, `substring` past the end),
and the catch turns that into the same 406. ledger/jdk-shims.json gains the 10 Joda members the class
calls, each pointing at its translation and this replay.
