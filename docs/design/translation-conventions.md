# Translation conventions

How ADL's Java, JavaScript and XSL become TypeScript in `port/src/`. The aim is a translation a reviewer
can hold side by side with the decompiled original (`port/decompiled/cfr/...`) and check statement by
statement. Where a convention trades readability for that check, the check wins.

## 1. Where things go

- One TypeScript module per top-level Java class, at the class's package path:
  `org.adl.datamodels.DMElement` -> `port/src/org/adl/datamodels/DMElement.ts`.
- Inner and anonymous classes live in their outer class's module and keep the JVM name, `$` included
  (TypeScript allows it): `SCORTEDriver$PrivilegedLogSetup`, `SCORTEDriver$1`.
- ADL JavaScript/HTML pages: `port/src/pages/<legacy path>.ts`. XSL: carried as data (see 7).
- Java-semantics helpers: `port/src/java/`. Replaced browser/applet/JVM plumbing: interfaces in
  `port/src/host/`.

## 2. Ledger tags

Every translated member carries a tag on the line(s) directly above it, using the ledger's exact keys
(`npm run ledger:report -- --open sco` lists what is still open):

```ts
/** @port java:org.adl.util.Messages */
export class Messages {
  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;)Ljava/lang/String;
  static getString(...)
```

- `@port-host <member> -> <host member>`: the member's body is browser/JVM plumbing that the host
  replaces. The rest of the member is still translated, and the tag says which host call stands in.
- `@port-inlined <member> -> <where>`: compiler artifacts (`access$000`, synthetic bridges, `this$0`) and
  constants javac folded into their users.
- A unit is either fully accounted for or not started (rule R4). Nothing is half-translated.

## 3. Names, overloads, constructors

- Classes, methods and fields keep their Java names exactly (`Initialize`, `mLMSErrorManager`,
  `mCurrentErrorCode`). Locals keep the names in the decompiled source, so both files read the same way.
- **Overloads.** If a name is overloaded in the class, *every* overload gets a `$` suffix made from its
  parameter types, one letter per parameter: `S` String, `I` int, `J` long, `D` double, `Z` boolean,
  `C` char, `O` any other object (the class's simple name when two overloads would otherwise collide).
  So `Messages.getString$S`, `getString$SS`, `getString$SSS`, `getString$SSSS`, `getString$SSI`. A
  name that isn't overloaded keeps its bare name. Call sites choose the overload javac chose; the
  bytecode descriptor in the tag removes any doubt.
- **Constructors.** One Java constructor maps to the TypeScript `constructor`. With several, the
  TypeScript constructor takes no arguments and runs only the field initializers. Each Java
  constructor becomes `static new$<sig>(...)`, which calls `new X()` and then `init$<sig>(...)` for the
  body. A `this(...)` delegation calls the other `init$`. This keeps Java's order: super constructor,
  then field initializers, then body.
- Static initializers (`<clinit>`) become one `static $clinit(): void` method that assigns the static
  fields in source order. It carries the `<clinit>()V` tag and is called once at the bottom of the module.
  Tests call it again (with the bundle cache cleared) so each scenario starts from fresh statics, which is
  what the oracle's fresh class loader gives the Java side. A class whose initializer has an observable
  effect (a log record, output) is called lazily on first use instead, and the module says so.
- `static final` compile-time constants keep their declarations. Their inlined uses elsewhere are not
  separate members.

TypeScript is limited to erasable syntax (`erasableSyntaxOnly`), so Node can run sources by stripping
types. No parameter properties, `enum` or `namespace`. Fields are declared and assigned explicitly,
which is also how the Java reads.

## 4. Java semantics (port/src/java/)

The differences below change observable output. Each one gets its helper, and every helper has its
own oracle-checked tests.

| Java | TypeScript |
|---|---|
| `null` String / object | `string \| null`, `T \| null`. Never `undefined`: `"a" + null` is `"anull"` in both languages, `"a" + undefined` is not. |
| implicit `NullPointerException` (dereferencing null) | Plain property access. A `TypeError` from reading a property of null/undefined *is* an NPE: `isJava(e, "NullPointerException")` (and every superclass up to `Throwable`) matches it, and the replay records it as `NullPointerException`. |
| `a[i]` where `i` depends on data | `at(a, i)` / `aset(a, i, v)` (throw `ArrayIndexOutOfBoundsException`). Plain `a[i]` only where the index is provably in range. |
| `s.charAt(i)`, `s.substring(...)` | `javaCharAt`, `javaSubstring` (throw `StringIndexOutOfBoundsException`). |
| `s.split(re)`, `s.replaceAll(re, rep)`, `Pattern` | `javaSplit`, `javaReplaceAll`, `javaPattern`: Java regex dialect checked, Java replacement syntax (`$n`, `\`), Java's dropped trailing empty strings. |
| `s.trim()` | `javaTrim` (strips every char <= U+0020). |
| `Integer.parseInt`, `new Integer(s)` | `parseJavaInt` (profile-dependent: a leading `+` is an error before Java 7). |
| `Double.parseDouble`, `new Double(s)` | `parseJavaDouble`. |
| `Vector` | `JavaVector` (bounds checks, `elementAt`, `insertElementAt`, ...). |
| `Hashtable` | `JavaHashtable`: reproduces Java's bucket layout so that `elements()`/`keys()` enumerate in Java's order. |
| `StringTokenizer` | `StringTokenizer`. |
| `int` arithmetic | `(a / b) \| 0` for integer division; `Math.imul` / `\| 0` where overflow is reachable. |
| `java.util.logging.Logger` | `Logger` (port/src/java/logging.ts): produces the same records (logger, level, source class, source method, message, params). For calls where the JDK *infers* the source (`info`, `finer`, `severe`, ...), the TypeScript call passes it explicitly: `this.mLogger.info(msg, at("validateSCO"))`, with `at` bound per module to the class's binary name. |
| `System.out.println` | `System.out.println` from port/src/java/system.ts (recorded by the replay; a host sink in production). |
| `ResourceBundle` / `.properties` | `ResourceBundle.getBundle(name)` over the carried `.properties` text, parsed by Java's `Properties.load` rules (ISO-8859-1, `\uXXXX`, continuations). |
| exception text (`"..." + e`) | `JavaException.toString()` gives `java.lang.X` or `java.lang.X: message`, as `Throwable.toString` does. |
| `synchronized`, `wait/notify`, threads | See 5. |

**Java profile.** The reference is the JRE ADL's readme names (Java 5.0 u10+ or Java 6 u1-7), profile
`"6"`, the default. The oracle runs Java 8 (profile `"8"`). Every site where 6 and 8 differ is listed in
`docs/design/java-profile-sites.md` together with the decision made for it.

## 5. Threads, applets, the browser

- ADL's writer threads (`DetailedLogWriter`, `SummaryLogWriter`) only take messages off a queue and
  write them in order. The port keeps the classes, the queue and the per-message logic. "Run the
  thread" becomes a drain scheduled on the host (`host.schedule`), so each channel produces the same
  sequence. Only the interleaving *across* channels was ever a race; the oracle records each channel
  per thread for that reason.
- `SCORTETester`'s `Timer` thread (polling for Initialize until the time-out) becomes a host timer. Its
  loop body is translated as written.
- `JSObject.getWindow(applet).call(name, args)` / `.eval(s)` becomes the page object the host provides
  for that applet (`host.window(appletName)`). `AccessController.doPrivileged` runs its action
  directly; the `@port-host` tag records the swap.
- Files (`FileOutputStream`, `File.mkdirs`, ...) go through `host.fs`, so a browser build can keep
  logs in memory and a Node build can write them to disk.

## 6. What "the same" means (equivalence tests)

The replay drives the TypeScript classes with the oracle's scenario files and records the same
channels, in the same shape: return or exception, page calls per window, logging records, `System.out`
text and log-file deltas, each split by producer. Both sides go through `oracle/normalize.ts` (home path,
time stamps), and then the records must be equal. Nothing else is normalized.

## 7. Resources, XSL, pages

- Jar resources (`messages.properties`, ...) are carried byte-for-byte as data in `port/src/resources/`.
  A test compares each one with the jar entry's SHA-256, and the unit is tagged `@port-resource`.
- XSL stylesheets are copied into log folders by the original (`LogFileGenerator.copyRequiredFiles`)
  and run by the browser, not by ADL code. They are carried unchanged as data, and their templates are
  accounted for by a tag that names the carried file.
- ADL's JavaScript is translated function by function into TypeScript modules that act on a page
  model. HTML structure the scripts rely on (element ids) is part of that model.
