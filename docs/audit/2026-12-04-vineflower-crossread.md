# Cross-read of the pre-0.15.0 units against Vineflower (2026-12-04)

**Why.** In 0.15.0 the replay found that CFR had dropped a `goto` in `RequestToken(String, boolean)`
(offset 39). The 18 files translated before then were written from CFR alone. This audit reads each of
them against Vineflower to see whether any carries a similar defect that the replay scenarios did not
reach.

**Scope.** Every method of these 18 files, compared for control flow: what happens, for every input,
in the TypeScript and in Vineflower's rendering of the same method.

- `org.adl.datamodels.datatypes`: DurationValidator, InteractionTrunc, InteractionValidator,
  IntRangeValidator, LangStringValidator, RealRangeValidator, ResultValidator, SPMRangeValidator,
  URIValidator, VocabularyValidator.
- `org.adl.datamodels`: DMDelimiter, DMDelimiterDescriptor, DMTypeValidator.
- `org.adl.logging`: ADLMessageCollection, DetailedLogMessageCollection, LoggingMessages.
- `org.adl.util`: LogMessage, Messages.

`InteractionValidator.validate` had already been read in 0.15.0 and was not read again.

**Left out on purpose:**
- Whether each catch clause is present and catches the right class. `test/handlers.test.ts` checks
  that mechanically.
- Differences that cannot change behavior: labeled `break` against `return`, variable names, and
  field initializers written out in each constructor.

**Result: no difference in any method.**

## Where the TypeScript is written differently from Vineflower

Each of these was settled with `javap -c -p` (JDK 25) on the class in `legacy/`. All are equivalent.

| Method | TypeScript | Vineflower | Bytecode |
|---|---|---|---|
| `InteractionTrunc.trunc`, entry guard | `s === "" \|\| indexOf == -1` returns `s` | `!equals("") && indexOf != -1 {..} else return` | 20-39 |
| `InteractionTrunc.trunc`, case 4 | `if (len <= 250) break;` | inverted test | 535-554 (`if_icmple 1165`) |
| `InteractionTrunc.trunc`, case 7 | `string2` is replaced, not appended to, when the part is 250 characters or fewer | same | 1121-1126 (`aaload; astore_2`) |
| `InteractionValidator.compare`, cases 5 and 6 | `mAllowEmpty && (t1 == "" \|\| t2 == "")` | the negation, in the else branch | 1067-1109 |
| `InteractionValidator.compare`, case 8 | `if (!bl \|\| (a <= 0 && b <= 0)) break;` | `if (bl && (a > 0 \|\| b > 0))` | 1917-1990 |
| `InteractionValidator.compare`, cases 2, 5 and 6 | int flags with `continue` | booleans with if/else | |
| `LangStringValidator.validate` | int `n3` | boolean `var20` | |
| `LangStringValidator.compare` | `++n` and `++n2` inside `substring` | `var6++` and `var7++` on lines of their own | |

Where a condition is negated, the side-effecting calls (`trim()`) were checked: they run in the same
order and under the same conditions in both.

## Members

Each class's fields and methods were listed from its jar with `javap -p -s` and diffed against the
`@port` tags in its TypeScript file. All match exactly. Two classes appear in both `util.jar` and
`testsuiteutil.jar`, ADLMessageCollection and DetailedLogMessageCollection, and they were checked
against both. The diff is in `2026-12-04-crossread-member-diff.txt`.

## Checks beside control flow

- **Null arguments to the parse helpers.** The exception class decides whether a
  `NumberFormatException` handler runs.
  - `parseJavaDouble(null)` throws NullPointerException, as `Double.parseDouble(null)` does.
  - `parseJavaInt(null)` throws NumberFormatException, as `Integer.parseInt(null)` does.
  - The Java side was confirmed in jshell.
  - The handlers in RealRangeValidator, ResultValidator and IntRangeValidator catch only
    NumberFormatException. So calls such as `RealRangeValidator.compare("1", null)` behave the same in
    both languages.
- **`x!` on a null value.** Node throws a TypeError, "Cannot read properties of null (reading ...)",
  and `runtime.asJava` maps that message to NullPointerException.

## How it was done

The read was done by an agent working read-only, and its notes were reviewed. The case-7 row was also
checked by hand against the bytecode before this record was written.

To reproduce a row:

```
javap -c -p -cp legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/lib/<jar> <class>
```

Then read the offsets in the table against `port/decompiled/vineflower/<jar>/<path>.java` and the
TypeScript in `port/src/`.
