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
- **The zone data.** `org/joda/time/tz/data/` holds 407 compiled zone files plus `ZoneInfoMap`. They are
  carried byte-exact as resources (as ADL's properties files are), and the translated `ZoneInfoProvider`
  reads them.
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

1. This PR: the slice, its checks, and this note.
2. Harness: the oracle routes `org.joda.*` to the scenario loader so scenarios can call Joda directly (100%
   coverage of the translated slice needs branches `DateTimeValidator` alone cannot reach); a scenario-level
   zone (`user.timezone` and the JDK default zone set before the scenario's class loader is made); the
   oracle pins the zone for all other scenarios; ledger and `jdk-surface` checks extended to Joda units and
   to the JDK members the slice uses (`jdkRefs` in `ledger/joda-slice.json`, 125 references).
3. The `GregorianCalendar` shim (`validate` only builds dates for years 1970 to 2038, so a jdk-oracle case
   can cover every year and month).
4. The translation, bottom-up: the zone data reader and zone classes, chronology and fields, the formatter
   and parser, then `DateTime`, then `DateTimeValidator`.
