# Java profile sites (Java 6 vs Java 8)

ADL's readme for the Test Suite names the JRE it was built for: Java 5.0 update 10 or later, or Java 6
update 1 to 7. The port's default Java profile is therefore `"6"`. The oracle that records the original
classes runs on Java 8 (the oldest JRE available here, and the last one with `jjs`), so the replay tests run
the port with profile `"8"` and compare it with the Java 8 records.

A **profile site** is a place where Java 6 and Java 8 give different observable results for the same call.
Each site below says what differs, where ADL can reach it, which behavior the port's default profile
produces, and which test pins it. `test/profile-sites.test.ts` fails if any site listed here stops
differing (S1-S4), so the list cannot drift from the code silently.

The Java 8 half of every site is checked against the real JDK (`test/jdk-shim.test.ts` over
`oracle/jdk-golden.json`, and the class replays). The Java 6 half cannot be run here: it is transcribed
from the JDK 6 sources named in each entry.

| Id | What differs | Port module | Reached by ADL? | Default (profile 6) |
|---|---|---|---|---|
| S1 | `HashMap` iteration order: Java 6 spreads hashes with `h ^= (h>>>20) ^ (h>>>12); h ^ (h>>>7) ^ (h>>>4)` and puts new entries at the head of a bucket; Java 8 uses `h ^ (h>>>16)` and appends at the tail. Shows through `PropertyResourceBundle.getKeys()`, and through `HashMap.readObject` (Java 6 rebuilds the table at the stream's bucket count with head insertion, Java 8 at `tableSizeFor((int)(n / 0.75f + 1.0f))` with tail insertion: `JavaHashMap.fromStream`). | `src/java/HashMap.ts` | Yes, since LMSInfo: `LMSInfo.getTestPackageNames()` lists the 187 test cases of `LMSTestCases.obj` in the map's order, and `LMSTestInitializer.getTestPackages()` returns that list, which `LMSTestDriver.getTestPackages()` passes on and `LMSTestApplet` hands to its page as an array (searched `decompiled/cfr` for `getTestPackageNames` and `getTestPackages`). Whether the page reorders it has not been checked (the JavaScript is not yet ported). `LoggingMessages.printKeys()` and `getKeys()` have no caller in any decompiled ADL class (searched for `LoggingMessages.printKeys` / `LoggingMessages.getKeys`: no hits outside the class itself). | Java 6 order |
| S2 | `String.split` with a zero-width match at index 0: Java 6 keeps the leading empty string, Java 8 drops it. | `src/java/regex.ts` `javaSplit` | Not with ADL's patterns. Every pattern passed to `split` in the translated slices is in `oracle/jdk-cases.ts` `REGEXES`; none of them can match the empty string. | Java 6 behavior |
| S3 | A replacement string ending in a lone `\` or `$`: Java 6 throws `StringIndexOutOfBoundsException` (from `charAt`), Java 8 throws `IllegalArgumentException`. | `src/java/regex.ts` `expand` | Not through `Messages` / `LoggingMessages`: their `mkRegxReady` escapes every `\` and `$` before calling `replaceAll`. Other `replaceAll` call sites are checked as their classes are translated (see "Open" below). | Java 6 exception |
| S4 | `Integer.parseInt("+1")`: an error before Java 7, `1` from Java 7 on. | `src/java/runtime.ts` `parseJavaInt`, `parseJavaIntRadix` (and `parseJavaLong`) | Possibly. `parseInt` / `new Integer(String)` / `Integer.valueOf` appear in SCORTEDriver, SCORTETester, APIErrorManager, Children, Count, DateTimeValidator, IntRangeValidator, LangStringValidator, DMTimeUtility, SCORM_2004_DM, SCORM_2004_DMElement, SCORM_2004_NAV_DMElement, RequestToken (SCO slice). Whether learner-supplied text can reach one with a leading `+` is decided per call site during translation. | Java 6 (rejects `+`) |
| S5 | Hexadecimal floating-point literals (`"0x1.8p1"`) in `Double.parseDouble`: accepted from Java 5. | `src/java/runtime.ts` `parseJavaDouble` | Same in profiles 6 and 8; differs only from profile `1.4`, which this port does not use. Listed so the 1.2 port's note about it is not misread as applying here. | accepted |
| S6 | `Math.round(double)`: Java 5 and 6 define it as `(long)Math.floor(a + 0.5d)`, so `0.49999999999999994` rounds to 1 and an odd integer above 2^52 to the next one up (the `+ 0.5` itself rounds); Java 7 and later (JDK-6430675) round to the nearest long, ties toward positive infinity. | `src/java/runtime.ts` `javaRound` | Possibly. Only `RealRangeValidator.compare` calls it (ledger/jdk-surface.json: no other class refers to `java/lang/Math.round`), on `d * 1000000.0` for learner-supplied reals, after the `floor` comparison has already said "not equal". A value whose scaled form sits on one of the differing inputs is possible in principle. | Java 6 (`floor(a + 0.5)`) |
| S7 | Character data. Java 6 implements Unicode 4.0, Java 8 Unicode 6.2, so `Character.getType`, `Character.digit` (and with it `Integer.parseInt` on non-ASCII digits) and the case tables behind `String.toLowerCase` / `toUpperCase` / `equalsIgnoreCase` differ for every character added or re-mapped in Unicode 4.1 to 6.2 (Georgian U+10A0..U+10C5 gained lowercase partners at U+2D00; Glagolitic, Latin Extended-C/D, ...). | `src/java/chardata.ts` (generated), `src/java/casing.ts` | Yes: about 20 ADL classes case-map text (ledger/jdk-surface.json), LangStringValidator on learner data. Its `validate` reaches `toLowerCase` only for characters whose UTF-16 bytes are all below 0x80 (its `getBytes("UTF-16")` filter); `compare` has no filter. | **Java 8 data in both profiles.** The Java 6 tables are not carried: see "Open". |
| S8a | `URI.equals` on escaped text (`equal()`): where `s` has `%` and `t` has another char at the same index, Java 6 compares the rest of the string as if both held an escape, so `http://a/%41` equals `http://a/x41`; JDK 8u adds `if (d != '%') return false;`. | `src/java/net/URI.ts` `equal` | Yes: `URIValidator.compare`, on two learner-supplied identifiers that both parse. | Java 6 (no `d` check) |
| S8b | `URI` parsing of U+0000: `match(c, lowMask, highMask)` tests `(1L << c) & lowMask`, and every escape-allowing mask has bit 0 set by `L_ESCAPED`, so Java 6 accepts a NUL wherever escapes are allowed (path, query, fragment, opaque part, user info, registry authority). JDK 8u adds `if (c == 0) return false;`. A NUL in a port does not fail in Java 6 either: the server parse fails and the authority falls back to a registry name, which allows escapes. | `src/java/net/URI.ts` `match` | Yes: `URIValidator.validate` and `compare`, on identifiers holding a NUL. | Java 6 (NUL accepted) |

### Note on Java 5

The readme accepts Java 5.0 update 10 as well as Java 6. For S1 that is a third order: as far as the
JDK 1.4/5.0 sources show, `HashMap.hash` there is `h += ~(h << 9); h ^= (h >>> 14); h += (h << 4);
h ^= (h >>> 10)`, neither the Java 6 nor the Java 8 rule. The port does not reproduce it. It changes
nothing in practice, because S1 has no callers. This is transcribed from source, not run: no Java 5 or
Java 6 runtime is available here. A real Java 6 runtime would let the profile-6 half of every site be
run instead of transcribed. That would be a new dependency, so it is the owner's decision.

### Note on the oracle's locale

`String.toLowerCase()` / `toUpperCase()` use the default locale (Turkish and Azeri map `I` and `i`
differently), so the oracle's JVM is pinned to en_US (`oracle/run-oracle.ts`), and the port case-maps
as en_US in every profile. The pin was added in 0.11.0. Re-recorded under it on 2026-12-04, every
earlier record came back identical: the 10,281 JDK cases of 344fd11, the messages golden byte for
byte, and the six validator scenarios of 621bc00. ADL ran in whatever locale its user had; a Turkish
locale is a difference the port does not reproduce.

### Note on S8's Java 6 source

The Java 6 half of S8 is transcribed from OpenJDK 6 (`openjdk/jdk6` on GitHub, commit 3e49aa8763,
`jdk/src/share/classes/java/net/URI.java`), not from a Sun JDK 6 update: Sun's 6u sources were never
published. OpenJDK 6 was branched from a JDK 7 build, so a Sun 6u could in principle differ. Diffed
with comments stripped, the two checks are the only code differences between that file and JDK 8u's in
the methods the port carries (the constructor's parser and `equals`). The other differences are all in
methods it does not carry: `create`'s exception wrapping, `hashCode` (8u normalizes escapes), and
`appendSchemeSpecificPart` / `defineSchemeSpecificPart` (toString). Unrelated to the profile, and the
same in both versions: an IPv4 address inside an IPv6 literal goes through `scanIPv4Address` without
`parseIPv4Address`'s catch, so an over-long byte (`[::99999999999.1.1.1]`) throws
`NumberFormatException` out of `new URI`, and out of `URIValidator.validate` and `compare`, which catch
only `URISyntaxException`. The port reproduces that, and the `validators` scenario drives it.

## Open

- **S8, unconfirmed against Sun JDK 6.** See the note above. Running the S8 pairs on a real Java 6
  runtime would settle it; that needs the owner's say-so (a new dependency).
- **S7, Java 6 character data.** The port carries Java 8's tables (`chardata.ts`, generated from the
  oracle), so profile 6 case-maps like Java 8. Carrying Java 6's would mean deriving them from the Unicode
  4.0 data files under Java 6's own generation rules (`GenerateCharacterData`), with no Java 6 runtime to
  check the result against. Until then, profile 6 differs from real Java 6 only for characters assigned
  or re-mapped after Unicode 4.0.
- **Zone offsets, Java 8's in both profiles.** SimpleDateFormat (LogFileGenerator's and LmsLogger's log
  stamps) formats in the default zone with offsets from src/java/ZoneOffsets.ts, generated from Java 8's
  TimeZone (oracle/jdk-zone-rules.js). A Java 6 runtime carries older tz data, so for a zone whose rules
  changed after that data was released it can stamp a different local time (not checked: no Java 6 runtime
  here), which shows in a log file's name and folder. Not a numbered site: no Java 6 data is carried to differ.
- **Final sigma beside a supplementary character (Java 8 too).** `String.toLowerCase` asks a word
  `BreakIterator` whether a capital sigma ends a word. JDK 8u's `isBoundary(i)` is
  `following(i - 1) == i`; when `i - 1` is the low half of a surrogate pair, its backward state table
  restarts mid-pair and it reports boundaries the forward rules do not. The port segments by code point,
  so it differs from Java 8 for a capital sigma whose word scan crosses a supplementary character: 281 of
  the 2,522 such strings in the oracle corpus (`oracle/known-divergences.json`, pinned exactly by
  `test/jdk-shim.test.ts`); none of the other 16,000 sigma contexts. Exact behavior needs a port of
  `sun.util.locale.provider.RuleBasedBreakIterator` with the JRE's compiled `WordBreakIteratorData`.
  Reached by ADL only through `toLowerCase` on text holding both. `LangStringValidator.validate` cannot
  reach it: its byte filter rejects Σ (UTF-16 `03 A3`) and every surrogate (`D8`..`DF`). In
  `LangStringValidator.compare` the lowered text is compared with `equalsIgnoreCase` (which folds σ and ς
  to Σ), with `equals` only against an ASCII `q??,` code, or looked up in the ASCII code tables; σ and ς
  are both non-ASCII and one unit long, so the difference cannot change a result. The `validators`
  scenario holds such a pair (`"A𐐀Σ"`), and the replay equals Java. That argument covers
  LangStringValidator only: every other `toLowerCase` call site gets its own line here when its class is
  translated, saying whether text with a capital sigma next to a supplementary character can reach it
  and, if so, whether the lowered text can change a result.
- **S4 in `LangStringValidator.compare`.** `Integer.parseInt` runs on a 3-character region subtag from
  learner data, so `"+12"` parses in Java 8 and fails in Java 6. The two paths then look up `".+12"`
  or `"+12,"` in `mISOCountries`, which holds neither (it contains no `+`), so both return false.
  Driven by the `validators` scenario pair `("en-AD-a", "eng-+12-a")`, false in the Java 8 record.
  (Unicode digits, such as `"١٢٣"`, parse in both profiles; the digit set is S7's.)
- **S4 in `decodeHandler.decodeName`.** `Integer.parseInt(s, 16)` runs on the two chars after each `"%"`
  of a file name: SCO locations from a manifest (LaunchInfo.getResourceID), package paths (LaunchData,
  ContentPackageTester), so package data can supply `"%+f"`. Java 8 decodes it to U+000F; Java 6 throws
  NumberFormatException out of decodeName. Driven by the `decode-handler` scenarios (`"%+f"`, and `"%-1"`,
  which both profiles accept), U+000F in the Java 8 record.
- Every `replaceAll` / `replaceFirst` call site with a replacement that is not a constant gets an S3 check
  when its class is translated: the replacement is either escaped (as in `mkRegxReady`) or recorded here.
- Every `parseInt`-family call site in the list under S4 gets a line here once it is translated: either
  "input cannot start with `+`" with the reason, or a scenario that drives it and a note on which answer
  the default profile gives.
