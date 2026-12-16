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

**What is translated from.** The source text is CFR's (`port/decompiled/cfr/`); from 0.15.0 on,
Vineflower's (`port/decompiled/vineflower/`) is read beside it, method by method. Where the two disagree
about control flow, neither is taken on trust: `javap -c -p` on the class in `legacy/` decides, and the
translation says so at the site with the bytecode offsets. For a JDK class the same holds, with one trap:
JDK 25's `javap -cp rt.jar java.io.File` prints JDK 25's own `java.io.File`, not Java 8's, because a
`java.*` name resolves in the tool's runtime first. Extract the class file from the 1.8.0_491 `rt.jar` (7-Zip)
and give javap that file; `javap -v` must show major version 52. CFR has been seen to drop a `goto`
(`RequestToken(String, boolean)`, offset 39, which let a `{` token fall through to `parseInt`) and to
leave out `catch (X e) { throw e; }` handlers. In `SCORM_2004_NAV_DMElement.validate` CFR declares the
delimiter index without a value and assigns it only inside the `mDelimiters != null` branch, which Java
would not compile; the class file stores 0 first (offsets 4-5, `iconst_0 istore 4`, before the `ifnull`
at 14), as Vineflower writes it, and the translation follows Vineflower there and in `equals`.

Two checks stand behind this, and they find different things:

- `test/handlers.test.ts` reads every translated method's exception table and requires the same caught
  classes in the translation. A missing, extra or wrong-class handler fails naming the method, so the
  rethrow handlers CFR leaves out are translated (`catch ($e) { throw caught($e, "X"); }`) even though
  they change nothing. The test does not see protected ranges or jumps.
- A dropped jump, or a handler around the wrong statements, is found only by the replay (when a scenario
  reaches it; the offset-39 defect was found that way) and by the cross-read above.

Units translated before 0.15.0 were taken from CFR alone. They pass the handler test, and they have
since been read against Vineflower method by method (0.16.0): all 18 files, every method, equivalent. Where
the TypeScript is written differently from Vineflower (InteractionTrunc.trunc's entry guard and cases 4
and 7, InteractionValidator.compare's cases 5, 6 and 8, LangStringValidator's counters), `javap -c` was
read as well and agrees. Each class's members, listed from the jar with `javap -p -s`, match its `@port`
tags exactly. The record, with the bytecode offsets, is docs/audit/2026-12-04-vineflower-crossread.md.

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
- A unit with its unit-level tag is fully accounted for (rule R4). ADL's classes are never split.
- A Joda class may be split across pull requests when its reached members fall on both sides of a
  batch boundary (docs/design/joda-slice.md section 11; `FieldUtils` is the first). Until its last
  member lands, its file has member tags only and **no** unit-level tag; the pull request that accounts
  for its last member adds the unit-level tag, and from then on R4 holds the file to every member. The
  ledger report counts member tags either way. Every other gate sees a split class by its member tags:
  coverage and plants by its lines, and the Joda JDK gate (`test/jdk-surface.test.ts`) by the JDK
  references of the members it has translated, read method by method from the jar. A split file says
  in its header which members are still to come and in which batch.
- A Xerces class is split by what runs, not by batch (#95, docs/design/cp-xml.md section 6): step 2
  translates only the members `oracle/sax-touched.json` records the SAX parse executing, with the fields
  they read, so every translated line is one a recorded Java 8 scenario can reach. The slice's other members
  wait for a method record of the whole CP test (schema validation, steps 3 to 8). The file has member tags
  only and its header names the members still to come. Since #117 one test holds every split Xerces class:
  `test/xerces-split.test.ts` checks that its tags are exactly the members `saxRequired()`
  (`scripts/sax-frontier.ts`, below) gives for it, the methods and the fields they use, so a split class is
  never half of what step 2 needs of it. A class it cannot hold yet is listed there with its reason, and the
  test fails once the listed class matches. ValidationManager was listed from #117 to #118, which made it
  whole; none is listed now.
- A branch of a needed method that depends on state only an untranslated member sets is reached with a
  `set` step recorded on Java 8, not exempted (#118): the branch runs in the original, so the coverage
  exemption, which is for code dead in the original, does not apply. ValidationState.getSymbol's SymbolTable
  arm (fSymbolTable is set only by setSymbolTable, which step 2 does not need) and SmallContainer's loops
  (filled only by putItem) are the first; each scenario sets the fields as the untranslated member would
  leave them and says so.
- A Xerces member outside that record is translated early when a translated member or the harness cannot
  be checked without it, and then only members the slice reaches. The first case (#102):
  XMLParseException.toString(), because the call harness records a thrown exception by its toString() and
  DefaultErrorHandler.fatalError rethrows one; toString()'s branch for a null message reads the exception
  that the constructors taking an Exception set, so those came too, and both exception classes are whole.
  A whole class has its unit-level tag, and its test holds the tags to the slice's members.
  Part (d) of step 2 applies this rule at scale (#116): a method the parse ran is translated whole, so every
  Xerces method its bytecode can call comes with it, and theirs in turn. `scripts/sax-frontier.ts` computes
  that fixpoint from `oracle/sax-touched.json` (`saxRequired()`), resolving virtual and interface calls only
  in the classes the parse instantiates or the added code creates, with the fields the methods use and the
  static initializers of the classes they reach. `npm run sax-frontier` prints what is still open, the work
  list for part (d) (docs/design/cp-xml.md section 6); the split test above holds the tags to it.
  **Calls on JDK owners (#119).** A Xerces call on a JDK class or interface is virtual like any other: the
  scanner reads through `java.io.Reader`, so the UTF8Reader that `createReader` makes runs its own `read`. The
  superclass walk goes on through the JDK classes Xerces extends (`JDK_SUPERS`: Exception to Throwable, the
  SAX DefaultHandler to its four interfaces), so a call on Throwable reaches DatatypeException's
  `getMessage`; each chain ends at `java.lang.Object`, which needs no entry. What the JDK's own body calls
  back is followed in turn (`JDK_CALLBACKS`), resolved like any virtual call in every class the required code
  creates, whatever the objects passed: a Hashtable runs its key's `hashCode` and `equals` (DFAContentModel
  keys one with CMStateSet; QName's come too, as any created class's override does), a
  StringBuffer appending an object runs its `toString`, and Throwable's `toString` runs
  `getLocalizedMessage`, which runs `getMessage`. One call is not dispatched: `Object.clone` on
  `java.lang.Object` is an array's, since the method is protected and javac names the class's own type for a
  call on an object of it. The rule added 37 members, none removed: QName's `hashCode`, `equals` and
  `toString` and AugmentationsImpl's two `toString`s, translated with it; the byte readers' `read` and
  `close`, already translated whole (#109); and members of classes later pull requests translate.
- A reached member is also held back when no object that runs it can be built yet: an inherited member
  whose every translated subclass overrides it. Batch B met three (`BaseDateTimeField.remainder`,
  `PreciseDurationDateTimeField.set` and `getMaximumValueForSet`): only chronology fields inherit them.
  Translating them early would leave lines no replay reaches. A coverage exemption is not the answer,
  because exemptions are for code dead *in the original* (section 6), and these members run there. So
  they come with the first subclass that inherits them, and until then their class is split.
- **Held arms** (#116). An arm of a translated method may be held for a later step when the closure of what it
  calls is measured to belong to that step's subsystem, so translating the method whole would pull the later
  step in early. The first: StandardParserConfiguration.configurePipeline's arm for the
  schema validation feature, which builds XMLSchemaValidator and XSMessageFormatter. Their closure is 1107
  members in 105 classes (the schema loader, the datatypes, the regular expressions: steps 6 and 7), and
  only SchemaValidationDOMParser, a step 7 parse, sets the feature (ADLDOMParser sets it only in
  parseForValidation, which nothing calls; CoreDocumentImpl sets it in normalizeDocument, which is not in
  the slice). The second: ADLDOMParser.parseForValidation's SAXException and IOException handlers around that
  validating parse, which no exception can reach while the first is held. The rules:
  - The hold is a plain `Error` thrown at the first statement that needs a later-step member, naming the
    step that lifts it; the code before it in the arm, the feature test included, is translated as usual.
  - Every hold is listed in port/ledger/held-arms.json with its exact text, and test/held-arms.test.ts checks that each hold under
    `src/org` is listed, that each listed hold occurs exactly once, and that a listed hold fails the
    test once the class it waits for carries its unit-level tag, so the step that translates that class
    must lift the hold and record the arm on Java 8.
  - A unit test covers the hold by expecting the refusal, from the parse's entry point as well as from the
    method, and checks that no translated catch or finally on that path takes or hides a plain Error.
  - Plants: the feature test inverted (the refusal then fires on every parse, which the SAX scenarios and
    goldens catch) and the refusal removed (the unit test catches it).
  - A field whose declared type is a held class follows cp-xml.md section 4 item 4 (types named only in
    descriptors).

## 3. Names, overloads, constructors

- **Names are not chosen by the translator.** `ledger/ts-names.json` (generated by
  `scripts/ts-names.ts` from the ADL jars, `joda-time-1.1.jar`, `xercesImpl.jar` (since #94; without the
  API types `rt.jar` also has, as in the Xerces slice) and Java 8's `rt.jar`) gives the TypeScript
  name of every member
  whose name is not simply its Java name; `ledger/ts-names.ts` `tsName(unit, key)` answers for any member.
  `test/names.test.ts` fails when the declaration under a `@port` tag uses any other name. Locals keep the
  names in the decompiled source, so both files read the same way.
- **Overloads** are decided per *family* (ADL classes and interfaces joined by extends/implements), so an
  override always has its base method's name. A name used with more than one parameter list anywhere in
  the family is `name$<letters>` throughout: `S` String, `I` int, `J` long, `D` double, `Z` boolean, `C`
  char, `B` byte, `F` float, `H` short, `O` other object, a leading `A` per array dimension (simple class
  names replace `O` where two lists would collide, and qualified names, dots and `$` as `_`, where simple
  names collide too: Xerces's draft DOM Level 3 `org.apache.xerces.dom3.UserDataHandler` beside JDK 8's
  `org.w3c.dom.UserDataHandler` makes `NodeImpl.setUserData$Sjava_lang_Objectorg_apache_xerces_dom3_UserDataHandler`).
  `Messages.getString$S`, `getString$SSI`,
  `DMElement.equals$RequestToken`. A parameter list that a JDK supertype declares keeps the bare name, so
  the shim reaches the override (`equals(Object)` stays `equals`).
- **Two JDK-declared lists of one name in a family** cannot both keep the bare name. ADL and Joda have
  none; Xerces had 16 (`ts-names.json` `conflicts`): SAX `Attributes.getValue`/`getType`/`getIndex`, a
  `Reader`'s and an `InputStream`'s `read` overloads, `DocumentBuilder.parse`, the serializers' `startElement`/`endElement`, and
  HTML DOM setters. The JDK shims already suffix such overloads (`src/java/io.ts` `read$B`, `read$BII`), so
  each is decided with the shim its family implements, in the pull request that translates it.
  `test/names.test.ts` pins those left and refuses a tag on a Xerces member with one of those names until then.
  Decided: `read` (#109), as the shims name it: `read()` the bare name, `read$B`, `read$BII`, `read$C`, `read$CII`
  and `read$CharBuffer` (`scripts/ts-names.ts` `JDK_OVERLOADS`). The SAX `Attributes`' `getValue` and `getType` and the
  SAX parsers' `parse` (#130): by index, and from an `InputSource`, the bare name, as the shim and ADL's handlers have
  them; `$S` and `$SS` for the rest. 9 remain, `parse` among them for `DocumentBuilderImpl`. A member with one of those names
  in a family that has no conflict takes the table's name, and the test lists it with that name:
  XMLConfigurationException.getType() (#113), and XMLAttributesImpl's getIndex$S, getIndex$SS, getValue$I and
  setValue (#118), whose family (the XNI XMLAttributes, XMLAttributesImpl and DOMNormalizer$XMLAttributesProxy)
  has no JDK supertype; the SAX Attributes overloads belong to AbstractSAXParser$AttributesProxy, which holds an
  XMLAttributes by composition.
- **Private instance methods** whose name would collide with another class's instance method in the
  family are `name$$<SimpleClass>`: Java does not dispatch private methods, a prototype chain would.
- **Instance fields** declared by more than one class of a family, or named like a method, are
  `name$$<SimpleClass>`: Java keeps one slot per declaring class, a JavaScript object one per name.
- **Every field is declared with its Java default value** (`null`, `0`, `false`), never left `undefined`.
  This is the JVM's zeroing of a new object, and it is why a read of `undefined` is always a port
  defect (runtime.ts does not map it to NullPointerException).
- **Constructors** keep Java's order (zero all fields; then for each class from the top: field
  initializers, constructor body). Every Java constructor `<init>(sig)` becomes an instance method
  `init$<letters>(...)` with this shape:

  ```ts
  // @port java:org.adl.x.Sub#<init>(I)V
  protected init$I(n: number): void {
    super.init$();            // the Java constructor's super(...) / this(...) call, first
    this.mList = JavaVector.new$();   // this class's own field initializers (only when the body did
                                      // not start with this(...)), in declaration order
    this.mValue = n;          // the body
  }
  static new$I(n: number): Sub {
    const o = new Sub();      // TypeScript construction: only the Java default values
    o.init$I(n);
    return o;
  }
  ```

  The TypeScript `constructor` is never written. A `this(...)` call becomes `this.init$<other>(...)`, and
  then the field initializers are not repeated (javac puts them only in constructors that call `super`).
  Java's `new Sub(5)` becomes `Sub.new$I(5)`.
  Letters can give two classes in one hierarchy the same `init$` name for different signatures:
  `RemainderDateTimeField(DividedDateTimeField)` is `init$O`, as `BaseDateTimeField(DateTimeFieldType)`
  is, and `RemainderDateTimeField(DividedDateTimeField, DateTimeFieldType)` is `init$OO`, as
  `DecoratedDateTimeField(DateTimeField, DateTimeFieldType)` is. TypeScript then sees an override. That
  does no harm, because a constructor body runs only through its own `new$` or an explicit
  `super.init$...` call, never through dispatch. The subclass declares the parameter as the union of both
  types and narrows it with `as` where it is used, and its header says so. A `super.init$OO(...)` call in
  the subclass still reaches the superclass's body.
  A subclass also inherits its superclass's static `new$` factories, including ones for constructors it
  does not have in Java (LmsDetailedLogWriter has no `new$()` or `new$O`, but DetailedLogWriter's are
  reachable as `LmsDetailedLogWriter.new$()` and build a plain DetailedLogWriter). No translated code
  calls them. A call scenario that named such a constructor would be refused by the JVM when it is
  recorded, and the replay's object would then differ from the golden, so the mistake shows up as a
  failed replay rather than passing unnoticed.
- **Static initializers** (`<clinit>`) become one `static $clinit(): void` that assigns the static fields
  in source order (static fields are declared with Java defaults). The module ends with
  `registerClass(C)` (src/java/classes.ts), which runs `$clinit` once and records the class under its
  `static readonly $javaName`. Tests call `reinitializeClasses()` before each scenario: the fresh statics
  the oracle's new class loader gives the Java side.
  A class whose initializer reads a static that another class or an embedder can assign, or has an
  observable effect (a log record, output), is initialized on first use instead, as Java does it: it
  declares `static readonly $lazyInit = true`, `registerClass` leaves it uninitialized, and each of its
  static methods and `new$` factories starts with `initClass(C)` (the uses JLS 12.4.1 makes trigger
  initialization that code outside the class can make; its private statics are reached only through
  those). `reinitializeClasses()` returns such a class to "not yet initialized". The replay initializes a
  class whenever a step names it, as the oracle's `Class.forName(name, true, loader)` does, so the replay
  cannot see a missing `initClass`; `test/class-init.test.ts` calls each guarded method as the first use
  directly, as other translated code would, and `oracle/plants/class-init.json` removes each guard.
  `VersionHandler` (reads `AuditorIndicator.ON`) and `ADLTOC` (reads `DebugIndicator.ON`) are the lazy
  classes so far. Nothing in the Test Suite's jars assigns either flag (grep over `decompiled/cfr`), but
  both are public and not final, and scenarios set them before and after the first use.
  As the JVM does (JLS 12.4.2), `initClass(C)` marks `C`, initializes its translated superclass first, then
  runs `C`'s own `$clinit`. A JavaScript class inherits its parent's statics, so the registry runs only an
  own `$clinit`, never an inherited one; and `$lazyInit` is inherited too, so a subclass of a lazy class is
  lazy, as it must be (an eager one would initialize its lazy parent when its module loads).
- **Classes in a dependency cycle** (Joda's slice has one of 66 classes; `npm run joda-slice -- --order`).
  ES modules evaluate a cycle in import order, so two things can meet a class whose module has not run
  yet: an `extends` clause, and a static initializer that runs while the modules load. The rules, shown
  with what breaks without each by `test/module-cycle.test.ts` on fixtures shaped like `DateTimeZone`
  (whose initializer constructs its subclass `FixedDateTimeZone`):
  - every class of the cycle that has a `$clinit` is lazy (`$lazyInit`), so no initializer runs while the
    modules load; this is also Java's own first-use timing. The exception is a class whose initializer
    reads only its own module and classes outside the cycle, so that running it early cannot meet an
    unevaluated module and changes nothing another class can see: `DateTimeFieldType` (its initializer
    builds its nested `StandardDateTimeFieldType`s from `DurationFieldType`'s statics), `GJLocaleSymbols` (an
    empty array and an empty map) and `MillisDurationField` (its own `INSTANCE`; its superclass
    `DurationField` is outside the cycle). `test/joda-cycle-barrel.test.ts` pins that set, so a new eager
    class in the cycle fails until it is argued here;
  - the cycle has one barrel module, `src/org/joda/time/cycle.ts`, that re-exports its modules each after
    its supertypes' modules. It is generated, not written: `npm run joda-cycle-barrel` derives the member
    modules (the modules of the slice's one class cycle, and of their nested classes) and their order (a
    topological sort over superclass edges, ties by path), and `test/joda-cycle-barrel.test.ts` fails when
    the file differs from what the script gives, when a superclass module comes later, or when any module in
    `src/`, inside the cycle or outside it, value-imports a member module other than through the barrel
    (type-only imports are erased, so they may name a member module directly). Tests load the cycle the
    same way: `import "../src/org/joda/time/cycle.ts";`, never a member module;
  - a public or package static field another class reads is a static getter that calls `initClass` (a read
    is a use that initializes the class, as `getstatic` is), over a private `$`-prefixed field the class's
    own code uses.
  Two classes that need each other but live in one module, a nested class and its outer class
  (`DurationFieldType`, whose initializer constructs its nested subclass `StandardDurationFieldType`), are
  not a cycle of modules: the module declares both classes before its `registerClass` calls run, so the
  outer class can be initialized eagerly when its initializer reads nothing another class can change.
  A class with a static field that code assigns but no `<clinit>` (the field starts at the JVM default,
  as `LogFlagHandler.mSCORunning` does) still gets a `$clinit` that restores that default, so that
  `reinitializeClasses()` resets it as a fresh class loader would. That `$clinit` has no `@port` tag,
  since the class file has no member for it, and a comment at it says so.
- `static final` compile-time constants keep their declarations. Their inlined uses elsewhere are not
  separate members. A class that holds nothing but such constants and the implicit constructor is
  generated by `scripts/gen-constants.mjs`. It takes the values from the class file (`javap
  -constants`), and stops if CFR's or Vineflower's names, order or values differ from them.
- **Interfaces** become TypeScript `interface`s, with the `@port` tag of each abstract method above its
  signature. They have no run-time form and no `registerClass`, so nothing in them runs or is covered.
  What is checked is that their members match the class file (`javap -p`): the names test and the
  ledger's R4 rule, which requires every member to be tagged. An interface whose signatures need a JDK
  type the port does not have yet (`java.util.List`) waits for its implementers.
- **An interface with a static initializer** (Xerces's NamespaceContext, #118: its two URIs are
  `"...".intern()`, which javac cannot fold, so code reads them with getstatic) is two declarations of one
  name, merged by TypeScript: the interface, and an abstract class with no instances that holds the fields
  and `$clinit`, carries the Java name and is registered, so call sites read `NamespaceContext.XML_URI` as
  Java's do and the call harness finds the fields by that name.
- **A class named by a String** (`Class.forName(name).newInstance()`; first DTDDVFactory.getInstance(String),
  #120). `JavaClass.forName` (src/java/Thread.ts) finds a class in the registry by its Java name,
  initializes it as Java's one-argument forName does, and its `newInstance()` calls the class's
  no-argument factory `new$`. The registry holds only classes whose modules have run, so the port's class
  path is its import graph: the module that leads to the call imports the module of every class the String
  can name. Where the name is a constant, the class that holds the constant's caller imports it, unless the
  named class extends that class (DTDDVFactoryImpl extends DTDDVFactory, so DTDDVFactory.ts cannot import
  it: the subclass's module would run first, with its superclass undefined); then the class that calls the
  factory imports it (DTDConfiguration, cp-xml.md section 6, entry 13). A name nothing has loaded, and null,
  throw a plain Error naming the class, not ClassNotFoundException: in the port that is a missing import, a
  defect of the port, which the original's catch of ClassNotFoundException would hide. A class without a
  no-argument factory refuses newInstance the same way.

TypeScript is limited to erasable syntax (`erasableSyntaxOnly`), so Node can run sources by stripping
types. No parameter properties, `enum` or `namespace`. Fields are declared and assigned explicitly,
which is also how the Java reads.

## 4. Java semantics (port/src/java/)

The differences below change observable output. Each one gets its helper, and every helper has its
own oracle-checked tests.

| Java | TypeScript |
|---|---|
| `null` String / object | `string \| null`, `T \| null`. Never `undefined`: `"a" + null` is `"anull"` in both languages, `"a" + undefined` is not. |
| implicit `NullPointerException` (dereferencing null) | Plain property access. A `TypeError` from reading a property of **null** *is* an NPE: `caught(e, "NullPointerException")` (and every superclass up to `Throwable`) matches it, and the replay records it as `NullPointerException`. A read of `undefined` is never an NPE: fields start at their Java defaults, so `undefined` can only mean a port defect, and it propagates as one. |
| `try { ... } catch (Cls name) { ... }` | `catch ($e) { const name = caught($e, "Cls"); ... }` (or `caught($e, "Cls");` when the handler never uses `name`). `caught` returns the exception if it is a `Cls` or subclass and otherwise rethrows it unchanged, as an unmatched handler does. Several handlers on one `try` test `isJava($e, "A")`, `isJava($e, "B")` in source order, ending with `throw $e`. The filter is tested once in `test/runtime.test.ts`, so translated handlers have no rethrow branch to cover. |
| `a[i]` where `i` depends on data | `at(a, i)` / `aset(a, i, v)` (throw `ArrayIndexOutOfBoundsException`). Plain `a[i]` only where the index is provably in range. |
| `s.charAt(i)`, `s.substring(...)` | `javaCharAt`, `javaSubstring` (throw `StringIndexOutOfBoundsException`). |
| `char`, `char[]` in Xerces | A `char` is a `number`, one UTF-16 code unit, and a `char[]` a `Uint16Array` (port/src/java/chars.ts), because Xerces does arithmetic on chars (SymbolTable's hash, XMLChar's table index) and passes char buffers between its scanners. `s.charAt(i)` is `charCode(s, i)`; `new char[n]` is `newChars(n)`; `a[i]` and `a[i] = c` on a char[] are `readChar` and `writeChar` (the bounds checks of `at` and `aset`); `String.getChars`, `System.arraycopy` on char[]s and `new String(char[])`, `new String(char[], int, int)` are `getChars`, `arraycopyChars`, `stringOfChars` and `stringFromChars`, each with Java 8's exceptions in Java 8's order (jdk-oracle case "chars"). ADL and Joda keep their forms: ADL's `char` parameters (SupportVerifier.parseToArray) stay one-character strings, and no ADL member takes a `char[]`. The call harness gives a Xerces `char` argument as its code unit and a `char[]` as an array of code units, records a `char[]` by its length like any array, and an element of one as its one-character string, as the oracle records a `Character` (test/lib/call-replay.ts, oracle/call-oracle.js). |
| `s.split(re)`, `s.replaceAll(re, rep)`, `Pattern` | `javaSplit`, `javaReplaceAll`, `javaPattern`: Java regex dialect checked, Java replacement syntax (`$n`, `\`), Java's dropped trailing empty strings. |
| `s.trim()` | `javaTrim` (strips every char <= U+0020). |
| `Integer.parseInt`, `new Integer(s)` | `parseJavaInt` (profile-dependent: a leading `+` is an error before Java 7). |
| `Double.parseDouble`, `new Double(s)` | `parseJavaDouble`. |
| `Vector` | `JavaVector` (bounds checks, `elementAt`, `insertElementAt`, ...). |
| `Hashtable` | `JavaHashtable`: reproduces Java's bucket layout so that `elements()`/`keys()` enumerate in Java's order. |
| `StringTokenizer` | `StringTokenizer`. |
| `byte[]` in Xerces | An `Int8Array`, so a byte reads signed as Java's does: XMLChar.CHARS (MASK_NCNAME is the sign bit) and the readers' buffers (ASCIIReader's test of a byte for being over 128 is never true, as in Java). `a[i]` and `a[i] = b` are `at` and `aset` (runtime.ts), whose bounds checks take any array-like; a store wraps to a byte as Java's `(byte)` cast does. A stream's `read(byte[], int, int)` (`read$BII`, src/java/io.ts `JavaInputStream`) takes an `Int8Array` or the `Uint8Array` the port's own shims use. The call harness records a `byte[]` whole with canon "bytes", a `char[]` with canon "chars", and a Hashtable of strings with canon "entries", in keys() order (#109). |
| `StringBuffer` | Two kinds. A buffer that lives in one method (javac's string concatenation, ADL's local buffers) is a string built with `+=`. A buffer one method passes to another (Joda's `FormatUtils` and printers append to a buffer their caller owns) is a `JavaStringBuffer` (port/src/java/StringBuffer.ts): `append(String)` is `append` (null appends `"null"`), `append(char)` is `appendChar` (one UTF-16 unit), `append(Object)` is `append(String(o))`. Evidence: jdk-oracle case "stringBuffer" and the joda-singles replay, whose `stringBuffer` and `text` steps make a buffer and read it back. |
| `HashMap` | `JavaHashMap` (port/src/java/collections.ts): `new$I` (IllegalArgumentException for a negative capacity), `get` (null when absent), `put` (the previous value or null). Keys are strings, null, or objects that do not override `equals`, compared by identity; any other key is refused, since its `equals` would need modeling. `toString()` of a non-empty map is refused (its order is the hash order). Evidence: jdk-oracle case "hashMap". |
| `o.hashCode()`, `a.equals(b)` on a class that may keep Object's | `javaObjectHashCode(o)` and `javaEquals(a, b)` (runtime.ts): the translated class's own `hashCode` / `equals` when it has one, otherwise Object's, the identity hash and `===`. Joda's `ScaledDurationField` needs the dispatch: its wrapped field is a `PreciseDurationField` (own methods) or `MillisDurationField` (Object's). See "Identity hash codes" below. |
| `int` arithmetic | `(a / b) \| 0` for integer division; `Math.imul` / `\| 0` where overflow is reachable. Negation is `-v \| 0` even where a guard makes `-Integer.MIN_VALUE` unreachable (`FormatUtils.appendPaddedInteger`): with plain `-v`, the guard's removal would change nothing in JavaScript, so no replay could show that the guard is there. `a % b` on ints is `javaIntRem(a, b)` (runtime.ts) wherever the divisor can be 0 or the result can be -0: ArithmeticException "/ by zero" where JavaScript gives NaN, and 0 where it gives -0 (`-7 % 7`, `Integer.MIN_VALUE % -1`). Checked against the JVM's irem (jdk-oracle case "long", op "irem", 121 pairs). SymbolTable's `hash % fTableSize` is the first use. |
| `long` values and arithmetic | `bigint`. Every long-typed `+`, `-`, `*` result goes through `toJavaLong` (64-bit two's-complement wrap): `l = toJavaLong(l + toJavaLong(a * 60n))`. `Long.parseLong` is `parseJavaLong`; `Long.toString(l)` is `l.toString()`. Overflow is real behavior: `DurationValidator` returns null once the wrap makes the total negative. The instructions BigInt does not match have helpers in `runtime.ts`: `/` is `javaLongDiv` and `%` is `javaLongRem` (ArithmeticException "/ by zero"; `MIN_VALUE / -1` wraps), `<<`, `>>`, `>>>` are `javaLongShl`, `javaLongShr`, `javaLongUshr` (count masked to 6 bits), `(int) l` is `javaLongToInt`; `l1 < l2` and the other comparisons are BigInt's own. All checked against the JVM's own instructions (jdk-oracle case "long", 6,690 cases at the long, 2^53 and int edges). |
| `Pattern.compile(re)`, `p.matcher(s)`, `m.matches()` | `Pattern.compile`, `.matcher`, `.matches()` from regex.ts, statement for statement. They delegate to the parity-tested `javaMatches`; `matcher(null)` throws NullPointerException where Java does. |
| boxed `Double` / `Long` returns | `number \| null` / `bigint \| null`. |
| `java.util.logging.Logger` | `Logger` (port/src/java/logging.ts): produces the same records (logger, level, source class, source method, message, params). For calls where the JDK *infers* the source (`info`, `finer`, `severe`, ...), the TypeScript call passes it explicitly: `this.mLogger.info(msg, at("validateSCO"))`, with `at` bound per module to the class's binary name. |
| `System.out.println` | `System.out.println` from port/src/java/system.ts (recorded by the replay; a host sink in production). |
| `ResourceBundle` / `.properties` | `ResourceBundle.getBundle(name)` over the carried `.properties` text, parsed by Java's `Properties.load` rules (ISO-8859-1, `\uXXXX`, continuations). |
| `MessageFormat.format(pattern, args)` | `messageFormat` (port/src/java/MessageFormat.ts): Java 8's applyPattern and subformat, step for step, for elements without a format type and for String, null and other-object arguments (through `toString()`), including the 8u491 index limit of 10000. A format type, or a Number, Boolean or Date argument, is refused with a plain `Error`, which no translated `catch` takes. Evidence: jdk-oracle case "messageFormat" (707 cases: the pattern grammar at its edges and every XMLMessages.properties value). |
| exception text (`"..." + e`) | `JavaException.toString()` gives `java.lang.X` or `java.lang.X: message`, as `Throwable.toString` does. |
| a library exception class (`org.joda.time.IllegalFieldValueException extends IllegalArgumentException`) | A TypeScript class extending `JavaException`. Its private TypeScript `constructor(message)` is the Java `super(message)` call, so each `new$` factory computes the message first, as Java evaluates `super(...)`'s argument before the body runs. Then `init$...` sets the fields. `runtime.ts` gets two entries: `HIERARCHY` (its superclass, so that `caught(e, "IllegalArgumentException")` matches it) and `PACKAGE` (so that `toString` prints `org.joda.time.IllegalFieldValueException: ...`). `test/jdk-surface.test.ts` holds both entries of every translated Joda exception class to the jar's class file (through `ledger/joda-slice.json`), because no replay in the batch catches `IllegalArgumentException` and so none could see a wrong superclass. |
| `java.lang.Number` parameters and fields, `new Integer(i)` | `number \| null`: the boxed Integer is the int itself (`ledger/jdk-shims.json`, `Integer.<init>(I)`). `String(n)` prints a non-null Number as `Integer.toString` does and null as `"null"`, as `StringBuffer.append(Object)` does. A scenario passes an int for a `Number` parameter, which the oracle boxes as an Integer (section 6). |
| `java.util.Locale`, `java.text.DateFormatSymbols` | `JavaLocale` and `JavaDateFormatSymbols` (port/src/java/Locale.ts). The default Locale is the one en_US object the oracle pins. DateFormatSymbols carries only en_US and fr_FR, taken whole from Java 8 (jdk-oracle case "dateFormatSymbols"), and refuses every other Locale with an Error: the port reproduces the names the Test Suite's runs can reach, not a locale database. |
| `TreeMap(Comparator)`, `WeakHashMap`, `WeakReference`, `String.CASE_INSENSITIVE_ORDER` | `JavaTreeMap`, `JavaWeakHashMap`, `JavaWeakReference` (collections.ts) and `javaCaseInsensitiveCompare` (casing.ts). Weak references are held strongly: nothing a scenario can observe is collected while the scenario holds the keys (the plants file joda-locale.json shows a lost referent changes nothing). |
| `synchronized`, `wait/notify`, threads | See 5. |
| `Math.round(double)` | `javaRound` (returns `bigint`; profile site S6). `(long) d` is `doubleToJavaLong` (NaN to 0, clamped). |
| `s.equals(x)` written as an operator | `deref(s) === x`: `deref` keeps the NullPointerException the call would throw on a null receiver. Without it `null === x` is just `false`. |
| `new String(s)` | `s` itself (`deref(s)` when `s` can be null). The copy differs from `s` only in identity; see "Reference identity" below. |
| `s.toLowerCase()`, `s.toUpperCase()`, `s.equalsIgnoreCase(t)`, `Character.getType` | `javaToLowerCase`, `javaToUpperCase`, `javaEqualsIgnoreCase`, `javaGetType` (port/src/java/casing.ts), never JavaScript's own: Java 8's tables are carried in `chardata.ts` (generated by `npm run chardata` from the oracle), default locale en_US. Profile site S7. |
| `s.getBytes(charsetName)` | `javaGetBytes` (port/src/java/charset.ts), a `number[]` of signed bytes. Charsets are carried one by one as classes need them. |
| `FileWriter`, `BufferedWriter`, `FileReader` | `JavaFileWriter`, `JavaBufferedWriter`, `JavaFileReader` (port/src/java/chario.ts) over the host file system, in the default charset, UTF-8 (the oracle runs with file.encoding=UTF-8). The two write buffers are kept, because a writer that is never closed leaves only what they passed on; the reader decodes with Java 8's UTF-8 rules for malformed bytes (`javaUtf8Decode`), not the WHATWG decoder's. `BufferedReader` over a `FileReader` is process.ts's `JavaBufferedReader`. jdk-oracle cases charIo and utf8Decode. The default charset is a host input (port/src/java/defaultCharset.ts, "UTF-8" unless set); these three refuse any other. A `FileReader` given to an `InputSource` (ADLDOMParser, FileHandler) is `JavaInputStreamReader.newFileReader$File`, a Reader in whatever the default is: jdk-oracle case fileReader. |
| `new InputStreamReader(InputStream, String)` and its read(char[], int, int), close | `JavaInputStreamReader` (port/src/java/InputStreamReader.ts): Java 8's StreamDecoder (an 8192-byte buffer filled from the stream only when the decoder has used every whole character in it; a read that has decoded something reads on only while the stream's available() is above 0; a read of one char decodes two and keeps the second) over the charset's decoder, with U+FFFD for malformed input. Only the 81 Java names Xerces's EncodingMap gives can reach it (XMLEntityManager.createReader): what Java 8 does with each is recorded by oracle/jdk-charsets.js and carried in Charsets.ts (scripts/gen-charsets.ts). 65 single-byte tables and the three UTF-16 names decode; CP924 throws UnsupportedEncodingException, as Java 8 does; the other 12 (UTF8, which UTF8Reader takes first, and the multi-byte Chinese, Japanese and Korean charsets) are refused with a plain Error. The stream is a `JavaAvailableInputStream`, one that answers available(). |
| `new URL(String)`, its getters and toString, and openStream() | `JavaURL` (port/src/java/URL.ts): Java 8's URL constructor and URLStreamHandler.parseURL with no context, the file handler's backslash replacement, and for file: openStream as FileURLConnection does it (ParseUtil.decode, then a BufferedInputStream over a FileInputStream). jar:, mailto:, an IPv6 host, openStream for any other protocol, a file: host, a UNC path, a relative path and a folder are refused with a plain Error. |
| the stream openStream() gives: read(), read(byte[], int, int), available(), close | `JavaBufferedInputStream` (port/src/java/URL.ts): Java 8's BufferedInputStream of 8192 bytes, never marked; a request as large as the buffer bypasses it; a read reads on while the file has bytes left; after close every member but close is IOException "Stream closed". |
| `new StringReader(String)` and its read(char[], int, int), close | `JavaStringReader` (port/src/java/StringReader.ts): Java 8's StringReader. A null string is NullPointerException; a read checks open ("Stream closed"), then the bounds, gives 0 for a count of 0 and -1 at the end; close drops the text. |
| `new Stack()`, push, pop | `JavaStack` (port/src/java/runtime.ts), a `JavaVector`: push returns its argument, pop of an empty stack throws EmptyStackException. |
| `s.toUpperCase(locale)` | `javaToUpperCaseLocale(s, locale)` (port/src/java/casing.ts): a null locale is NullPointerException; any language but tr, az and lt cases as `javaToUpperCase` does; those three are refused with a plain Error once a char would change. `Locale.ENGLISH` is `JavaLocale.ENGLISH`. |
| `new PrintWriter(OutputStream)` and its print, println, flush | `JavaPrintWriter` (port/src/java/PrintWriter.ts): PrintWriter over BufferedWriter over OutputStreamWriter, both buffers kept (8192 chars, then 8192 UTF-8 bytes, written only whole characters at a time), so text reaches the stream when a buffer fills or on flush, as on the JVM; a high surrogate held over a flush, a lone one "?". jdk-oracle case "printWriter" reads the stream after every op. Xerces's DefaultErrorHandler writes System.err through it; the call harness records System.err only for a scenario with "err": true. |

**Reference identity.** A TypeScript string or number has no identity: `===` compares values. Java's
`==` on a `String` or a boxed number compares references, so it can be false for equal text. Such a
comparison is translated per site, from where its operands come from, never as `===`, and each site is
listed here. To find them, search the CFR output (`npm run decompile`), which names a local by its
type (`string2`, `stringArray`, `integer`) and keeps field names:

```
grep -rnP '\b(string\d*|stringArray\d*\[[^\]]*\])\s*[!=]=\s*(?!null\b)[\w"]|[\w")\]]\s*[!=]=\s*\b(string\d*|stringArray\d*\[[^\]]*\])(?!\s*\.)' port/decompiled/cfr --include=*.java
grep -rnP '\.m[A-Z]\w*\s*[!=]=\s*(?!null\b|-?\d|true|false)[\w"]|[\w"]\s*[!=]=\s*\w+\.m[A-Z]\w*\b(?!\s*[.(\[])' port/decompiled/cfr --include=*.java
grep -rnP '\b(integer\d*|long_\d*|double_\d*|float_\d*|short_\d*|character\d*|bool\d*|boolean_\d*)\s*[!=]=\s*(?!null\b)\w|\w\s*[!=]=\s*\b(integer\d*|long_\d*|double_\d*|character\d*)\b(?!\s*\.)' port/decompiled/cfr --include=*.java
```

Run on 2026-12-04, these found every other hit to be an `int` comparison and exactly two String sites:

| Id | Site | Operands | Translation |
|---|---|---|---|
| R1 | `SCORTEDriver.PrivilegedFileInput.run`: `if (string == "") continue;` | `string` is `BufferedReader.readLine()`, a new String every time, never the interned `""`. | The test is always false: blank lines are *not* skipped. Translated as a commented `false`. |
| R2 | `ContentPackageDriver.getObjectivesData`: `if (stringArray[i] == "") continue;` | Elements of `mObjectivesList.split(",")`. Every element is a new String, except that an input with no `,` comes back as itself, which is the interned `""` when `mObjectivesList` is that literal. | Decided from `mObjectivesList`'s assignments when the class is translated. |

JDK classes the port carries as source (`src/java/net/URI.ts`, translated from JDK 8u's `java.net.URI`)
have their own sites; the greps above do not cover them, since they run on ADL's decompiled classes:

| Id | Site | Operands | Translation |
|---|---|---|---|
| R3 | `URI.equals`: `if (this.authority == that.authority) return true;` | Two parsed authorities, usually different objects with equal text. | `===` (content). Same result: when the text is equal, the checks after the fast path also return true, because the same authority text always parses to the same userInfo, host and port (or the same registry name). |
| R4 | `URI.equal` / `equalIgnoringCase`: `if (s == t) return true;` | Two components (path, query, fragment, user info, host, registry authority). | `===` (content). Same result: equal text passes the content comparison that follows (`equals`, or the per-char loop, where every char matches itself, so profile site S8a's `d != '%'` check cannot fire). |

**Xerces compares names by reference on purpose** (#96). Its constants are `"...".intern()` and its
SymbolTable interns every symbol, so the scanner can test `name == fAmpSymbol`. The sites are read from
the bytecode, not grepped: `scripts/xerces-identity.ts` lists every `if_acmpeq`/`if_acmpne` in the methods
the SAX parse runs and, since #118, in every translated Xerces method (the fixpoint of step 2 translates
methods the parse never ran): 46 in 13 methods, and `ledger/xerces-identity.json` classifies each method. 45
compare Strings that are all interned constants, symbols or null, where `==` and the port's `===`
agree; one compares `Locale` objects (XMLMessageFormatter, settled with its translation).
`test/xerces-identity.test.ts` holds the file to the jar, so a newly executed or newly translated method's
sites fail the test until they are classified.

**Identity hash codes.** `Object.hashCode()` (and `System.identityHashCode`) of an object whose class
does not override it is unspecified in Java: the JVM picks it. The port gives every such object 1
(`runtime.JAVA_IDENTITY_HASH`), which is what HotSpot itself gives every object when run with
`-XX:hashCode=2`, and `oracle/run-oracle.ts` records every golden with that flag. So a value that mixes
an identity hash in (Joda's `PreciseDurationField.hashCode` adds its `DurationFieldType`'s) is recorded
and replayed exactly, not normalized. Evidence: jdk-oracle case `identityHash` (ten fresh objects, all 1
under the flag). Adding the flag changed no record of any golden: all twelve call goldens and the jdk
golden were regenerated with it and compared byte for byte (2026-12-05). Where an identity hash decides
something other than a value (a hash map's bucket, `GJLocaleSymbols`' fast cache slot), 1 is still a
choice the JVM can make, so the port follows a run the original could have had.

**Exception messages and HotSpot's fast throw.** Compiled code that throws an implicit exception often
(an array index out of bounds, a null dereference, a failed cast) may be recompiled by HotSpot to throw a
preallocated exception that has no message. Whether that happens depends on what the JIT compiled before,
not on the code: in lms-results.json (#39), before the pin, `ArrayList.get(-1)` gave
`ArrayIndexOutOfBoundsException: -1` early in a run and no message ten steps later. `oracle/run-oracle.ts`
records every golden with `-XX:-OmitStackTraceInFastThrow`, so every such exception keeps the message the
interpreter gives it, and the port always gives that message. Adding the flag changed no record of any
earlier golden: all 32 call goldens and the jdk golden were re-recorded with it and compared byte for byte
(2026-12-07).

**Abstract methods of a partly reached class.** A Joda abstract class declares, in TypeScript, the
abstract methods that reached code calls through a reference of its type. Such a call reaches the method
in every instantiated subclass (ledger/joda-slice.json), so each concrete translated subclass has it
among its reached members and implements it. A Java abstract method no reached code calls through the
type is not declared: `DurationField.getName` is abstract in Java, but `MillisDurationField` (instantiated)
does not reach it, which shows that no reached call goes through `DurationField`, and
`BaseDurationField` and `UnsupportedDurationField` declare their own. A concrete Java class that the slice
never instantiates may be abstract here (`DecoratedDurationField`, `"instantiated": false`).

**Boolean compound assignment.** Java's `bl &= f()` and `bl |= f()` on booleans do not short-circuit:
`f()` runs whatever `bl` holds, and so does every message it logs. They are written
`const r = f(); bl = bl && r;` (or `||`), never `bl = bl && f()`. When the right side has no effect (a
local or a field read), `bl = bl && x` is the same and is used. First in `TestCaseEvaluator`, where
`evaluateResults` judges every result after a failed one, and `objCompare` reads every objective.

**Casts.** A checked reference cast `(T) x` throws `ClassCastException` when `x` is not a `T`; a
TypeScript `x as T` checks nothing. A cast is translated as `as T` only where every value that can reach
it is a `T` (or null, which every cast passes), shown from where the values come from, and each such site
is listed here. A cast that could fail would keep its exception through a checking helper, written when
the first one is met.

| Id | Site | Why it cannot fail |
|---|---|---|
| C1 | `InteractionValidator.compare`: `(DMDelimiter) vector.elementAt(i)` (cases 2, 3, 6) | The only Vector ADL passes to `compare` is `SCORM_2004_DMElement.mDelimiters`, filled only with `new DMDelimiter(...)` (`decompiled/cfr/cmidatamodel/org/adl/datamodels/ieee/SCORM_2004_DMElement.java`, lines 57-61). Every other caller passes null. |
| C2 | `ADLMessageCollection.getMessage`: `(LogMessage) this.mMessages.removeFirst()` | `mMessages` is private and filled only by `addMessage(LogMessage)`. |
| C3 | `RequestToken.getDelimiterIndex/Value/ValueAt/At` and `DMRequest.showDotNotation`: `(RequestDelimiter)` on an element of `mDelimiters` (directly, or through `getDelimiters()`) | `mDelimiters` is private and filled only in `parseDelimiters` with `new RequestDelimiter(...)`. `getDelimiters()` hands the Vector out; its only callers in the eight ADL jars are `DMRequest.showDotNotation`'s two loops, which read it. The other nine jars in `lib/` are third-party and hold no ADL class. |
| C4 | `DMRequest.getCurToken/getNextToken/getToken/showDotNotation`: `(RequestToken) this.mTokens.elementAt(i)` | `mTokens` is private and filled only in `parseElement` and `parseValue` with `new RequestToken(...)`. |
| C5 | `APIErrorManager.getCurrentErrorCode/getErrorDescription/getErrorDiagnostic/isValidErrorCode`: `(String)` on a value of `mErrorCodes`, `mErrorMessages` or `mErrorDiagnostics`, `(Integer)` on a value of `mAbstErrors` | The four Hashtables are private and filled only in the constructor, by literal `put(new Integer(..), new String(..))` and `put(new String(..), new Integer(..))` statements; no other method writes them. |
| C6 | `DMElement` and its subclasses: `(String)` on `mChildrenBindings`, `(DMElement)` on `mChildren` values and `mRecords`, `(DMDelimiter)` on `mDelimiters` | The four collections are protected, and every write is in cmidatamodel: the five `DMElement` subclasses' constructors and `processRequest` (bindings from descriptors, `new DMDelimiter(...)`, new elements) and `DMElement.putChild(String, DMElement)`. |
| C7 | `Children.equals/getValue`: `(String) mChildrenList.elementAt(i)` | `mChildrenList` is private and set only from the constructor's Vector; the only callers, `SCORM_2004_DMElement` and `SCORM_2004_NAV_DMElement.processRequest`, pass their `mChildrenBindings` (C6). |
| C8 | `SCORM_2004_NAV_DMElement` and `SCORM_2004_DMElement`: `(DMElementDescriptor)` on a descriptor's `mChildren`, `(DMDelimiterDescriptor)` on its `mDelimiters`, `(String)` on its `mDependentOn` | The descriptor Vectors are filled only by the data models' constructors (`SCORM_2004_DM`, `SCORM_2004_NAV_DM`) and by `SCORM_2004_DMElement` for interactions, each with the one type. A scenario may build descriptors itself; it fills them with the same types. |
| C9 | `SCORM_2004_NAV_DMElement.getValue`: `(ADLTOC)` on a value of `ADLValidRequests.mChoice` | No class in the Test Suite's jars writes `mChoice` or calls `SCORM_2004_NAV_DM.setValidRequests` (grep over `decompiled/cfr`: the only hits are the field, the setter and this cast); `ADLSequencer`, which fills it with `ADLTOC` values in the ADL run-time, is not in the suite. The cast is reached only when the embedding code supplies an `ADLValidRequests`; the scenarios fill `mChoice` with `ADLTOC` objects, the type the cast names. If an embedder can put another type there, this becomes a checking cast. |
| C19 | `MessageCollection.get` and `getMessage`: `(LogMessage) this.mMessages.get(n)`, `(LogMessage) mAllMessages.removeFirst()` | `mMessages` is private and filled only by `add(LogMessage)`; the static `mAllMessages` is private and filled only by `addMessage(LogMessage)`. (`add(Collection)` and `getByType` also cast, `(LogMessage)` and `(Integer)`, but only after `mMessageTypeProperties.size()`, which always throws: that field is never assigned.) |
| C20 | `SCORM_2004_DM` and `SCORM_2004_NAV_DM`: `(DMElement) this.mElements.get(...)` in `getDMElement` and `findElement`; `SCORM_2004_DM.setValue`: `(SCORM_2004_DMElement) dMProcessingInfo.mElement` | Each `mElements` is private and filled only by its own class (the constructor, and `SCORM_2004_DM.terminate` for `session_time`) with `ieee.Version` and the model's own element class, so every value is a `DMElement`; the NAV_DM row was missing from this table until this entry. `setValue` casts only an element whose descriptor has `mIsUnique` or `mWriteOnce`: the ids under `objectives` and `interactions.n.objectives`, which `findElement` reaches only through `SCORM_2004_DMElement.processRequest`, whose children and records are `SCORM_2004_DMElement`s (C6); `Version`'s descriptor sets neither flag. |
| C21 | `SCODataManager`: `(DataModel) this.mDataModels.get(...)` in `addDM`, `equals`, `getDataModel`, `getValue`, `setValue` and `validate`; `(DataModel) enumeration.nextElement()` in `initialize` and `terminate` | `mDataModels` is private and filled only by `addDM`, with what `DMFactory.createDM` returns: a `SCORM_2004_DM` or a `SCORM_2004_NAV_DM` (null is never put), so every value is a `DataModel`. |
| C22 | `SCOSession`: `(Boolean) this.mLms<Kind>Status.elementAt(n)` in `supportsDataTransfer`, `supportsStateManagement` and `isDataModelCompliant`; `SCOComplianceReporter.reportCompliance(boolean)`: `(String) vector.elementAt(n)` over `getDataTransferCalls()`, `getStateMgmtCalls()` and `getDataModelItems()` | The six status Vectors are private and filled only by the `set<Kind>Status(boolean)` methods, with `new Boolean(bl)`. The three Vectors the getters hand out are filled only by `setDataTransferCall`, `setStateMgmtCall` and `setDataModel`, with their `String` argument (null from the first two; `setDataModel(null)` throws first); the reporter is their only other user in the decompiled jars and only reads them. A `(String)` cast of null passes. |
| C23 | `LMSMessages.setLocale`: `(HashMap) this.mLocales.get(locale)`; `LMSMessages.getFromResourceFile`: `(ResourceBundle) this.mCurrentBundleMap.get(string)` | Both maps are private. `mLocales` is filled only by `populatePropFiles`, with `mCurrentBundleMap`, which that method has just set to a new `HashMap`; `mCurrentBundleMap` is set only there and by `setLocale` (from `mLocales`), and filled only by `populatePropFiles`, with what `ResourceBundle.getBundle` returns. |
| C24 | `Command.evaluate`: `objectArray[0].indexOf("-1")` and `(String) objectArray[n]` on its `Object[] objectArray = new String[2]` | The array is made as a `String[]` in `evaluate` and never leaves it except as the argument of `JSObject.call`; `evaluate` writes only `""`, the result of `parseForIndex` (a `String`) and substrings of a param into it. A page that stored something else into the array it was handed would make the cast fail; the port's only page, the jsobject test double, copies the array and writes nothing back, as the oracle's does. |
| C25 | `TestCaseEvaluator`: `(FailedResult) mCurrRetResult` and `(SpecialResult) mCurrRetResult` in `evaluateCurrentResult`; `(DataModel) mDataModels.get(...)` in `addDM` and `getDataModel` | The two Result casts follow an `instanceof` test of the same field in the same condition chain. `mDataModels` is private and its only writer, `addDM`, puts the `DataModel` `DMFactory.createDM` returned. The cast of the expected Result to `SpecialResult` in the same branch can fail and goes through `javaCheckCast` (recorded: a plain expected Result throws `ClassCastException`). |
| C26 | `LMSSession.setSessionStateFromMemento`: `(LMSSession.LMSSessionMemento) var1` | It follows an `instanceof LMSSessionMemento` test of the same local, which nothing assigns in between (javap: `instanceof`, `ifeq`, `checkcast`); TypeScript narrows the type by the same test, so no `as` is written. |
| C28 | `XMLErrorReporter.getMessageFormatter`: `(MessageFormatter) this.fMessageFormatters.get(...)` | `fMessageFormatters` is protected, no class of the jar extends `XMLErrorReporter`, and its only writer is `putMessageFormatter(String, MessageFormatter)`. |
| C29 | `DFAContentModel.buildDFA`: `(CMBinOp) this.fHeadNode` before its left child's `isNullable()`; `((Integer) hashtable.get(cMStateSet2)).intValue()` | `fHeadNode` is private; its writers are the constructor (null) and `buildDFA`, which sets it to `new CMBinOp(5, ...)` at its start and to null at its end, and nothing called in between writes it. The state table is a local of `buildDFA`, filled only by its own `put(cMStateSet2, new Integer(n13))`. |
| C30 | `DTDDVFactoryImpl.getBuiltInDV`: `(DatatypeValidator) fBuiltInTypes.get(string)` | `fBuiltInTypes` is package-private and static; no other class of the jar's 649 reads or writes it (`javap -c -p` over all of them; `SchemaDVFactoryImpl` has a field of its own by that name), and its only writer, `createBuiltInTypes`, puts only the seven validators and their two list validators. |
| C31 | `DTDGrammar`: `(XMLElementDecl) fElementDeclTab.get(...)` in `elementDecl` and `startContentModel`, and `QNameHashtable`'s `(int[])` and `(String)` casts of its bucket slots; `DTDGrammarBucket`: `(XMLDTDDescription) dTDGrammar.getGrammarDescription()` and `(DTDGrammar) fGrammars.get(...)`; `XMLDTDDescription.equals`: `(XMLDTDDescription) object` and `(String) fPossibleRoots.elementAt(n)` | `fElementDeclTab` is package-private; no class of the jar's 649 but `DTDGrammar` reads or writes it (`javap -c -p` over all of them), and its two writers, `elementDecl` and `attributeDecl`, put only new `XMLElementDecl`s. A bucket is a private `Object[]` that `put` alone writes: an `int[1]` count at 0, then a name and an `int[1]` index in turn, and both loops stay inside the count. `getGrammarDescription` returns `DTDGrammar.fGrammarDescription`, an `XMLDTDDescription` field that only `DTDGrammar` writes, and no class extends `DTDGrammar` or `DTDGrammarBucket`; `fGrammars` is protected and only `DTDGrammarBucket` touches it (its constructor, `putGrammar`, `getGrammar`, `clear`), so it holds only `DTDGrammar`s. `equals` casts after an `instanceof XMLGrammarDescription` test that the port writes as `instanceof XMLDTDDescription`: `XMLDTDDescription` is the only translated implementer (`XSDDescription` is not in the slice). The possible roots come from `setPossibleRoots`, whose one caller in the jar is `DTDGrammar.endDTD`, with a Vector of its elements' rawnames. The casts of a content spec's `value` and `otherValue` in `DTDGrammar` are not here: the protected methods that make specs take any `Object`, so they go through `javaCheckCast` (recorded: a `String` where an `int[]` is cast throws `ClassCastException`). |
| C32 | `XMLDTDProcessor`: `(String)` of `fTableOfIDAttributeNames.get(...)` and `fTableOfNOTATIONAttributeNames.get(...)` in `attributeDecl`, and of the keys and values of `fNDataDeclNotations` and `fNotationEnumVals` in `endDTD` (six `checkcast`s, `javap -c -p`) | The four Hashtables are private, and the class has no inner classes and no synthetic accessors (the jar holds one `XMLDTDProcessor` class file; `javap -p` lists no `access$` method), so only its own methods touch them. Its four `put`s pass `String` parameters only: `attributeDecl`'s element and attribute names, each element of its `String[]` enumeration with the attribute name, and `unparsedEntityDecl`'s entity and notation names (`aload_1`/`aload_2`, `aaload`/`aload_2`, `aload_1`/`aload_2`, `aload_1`/`aload_3`). |
| C33 | `AbstractSAXParser`: `(AttributePSVI)` of an attribute's `ATTRIBUTE_PSVI` item in `startElement`, `(ElementPSVI)` of the `ELEMENT_PSVI` item in `characters` | In xercesImpl.jar only `XMLSchemaValidator` puts an item under either name (grep over `decompiled/cfr/xercesImpl`: its eight `putItem` calls; `AbstractDOMParser` and `AbstractSAXParser` only read them), an `ElementPSVImpl` or an `AttributePSVImpl`, which implement the two interfaces. |
| C34 | `SAXParserImpl.setFeatures`: `(String)` of a key and `(Boolean)` of a value of its Hashtable | The private method's one caller is the package-private constructor, whose callers in the jar are `SAXParserFactoryImpl.newSAXParser` and `newSAXParserImpl` (grep over `decompiled/cfr/xercesImpl`). Both pass the factory's private `features`, whose only writer, `setFeature(String, boolean)`, puts the name with `Boolean.TRUE` or `Boolean.FALSE`. |
| C35 | `AbstractDOMParser`: `(AttributePSVI)` of an attribute's `ATTRIBUTE_PSVI` item in `startElement` (twice), `(ElementPSVI)` of the `ELEMENT_PSVI` item in `characters` (twice) and `endElement`, and `(XSSimpleType)` of the declaration's `getTypeDefinition()` in `startElement` (twice) | The items are those of C33. The declaration is `AttributePSVImpl.getAttributeDeclaration()`'s, and the one class of the jar that implements `XSAttributeDeclaration` is `XSAttributeDecl` (grep over `decompiled/cfr/xercesImpl/org/apache/xerces/impl/xs`), whose `getTypeDefinition()` returns its field `fType`, declared `XSSimpleType`. |
| C36 | `WellformednessChecker.check`: `(ValidatorMessage)` of an item of `WellformednessSaxParser.getParseMessages()` | The list is `ValidatorSaxParser.mParseMessages`, which the class makes for itself (in its constructor, then again in `configureParser`). Its five `add` calls, all in `ValidatorSaxParser`, add a new `ValidatorMessage`. The parser is local to `check()`, so no other code holds the list. |
| C37 | `RequiredFilesChecker.check`: `(ValidatorMessage)` of an item of `SchemaHandler.getErrorMessages()` | The list is the private `SchemaHandler.mErrorMessages`, made in its constructor and given out by `getErrorMessages` alone. Only `SchemaHandler` adds to it: new `ValidatorMessage`s, and the items of `RequiredFilesSaxParser.getParseMessages()`, which are those of C36. The handler is a private field of the checker, whose one use of the list is this loop. |
| C38 | `ExcessBaggageChecker.getResourceFiles`: `(ValidatorMessage)` of an item of `ExcessBaggageSaxParser.getParseMessages()` | The parser is a local of the method, and its list is `ValidatorSaxParser.mParseMessages`, whose items are those of C36. |

Xerces's one cast that can fail (C27): `XMLErrorReporter.reset` and `setProperty` cast what a component manager or a
caller gives to `XMLErrorHandler`, an interface, so `javaCheckCast` asks for the marker the port's
`XMLErrorHandler` carries, not its methods, which a SAX ErrorHandler also has. `oracle/golden/xerces-error-reporter.json`
records the ClassCastException for a String, a StringBuffer and ADL's SchematronResultContentHandler. The SAX
parser's casts to an interface can fail too and ask for a marker the same way (#130, recorded in
`oracle/golden/xerces-sax-parser.json`): `SAXParser`'s of what `ObjectFactory` made to `XMLParserConfiguration`, since
the system property can name any class, and `AbstractSAXParser.setProperty`'s to `LexicalHandler` and `DeclHandler`
(`src/java/sax.ts`), whose ClassCastException the original catches. A translated class that implements one of those
two must carry its marker.

Joda's casts (joda-time-1.1, the reached slice only). Two can fail, because the method is public and takes
any Object, and a call scenario passes something else; they keep their exception through the checking
helper `runtime.javaCheckCast(o, isT, target)` (null and every `T` pass; anything else throws
`ClassCastException` with HotSpot's message, "<class> cannot be cast to <T>"):

| Id | Site | Why it can fail |
|---|---|---|
| C10 | `BaseDurationField.compareTo` and `MillisDurationField.compareTo`: `(DurationField) durationField` | `oracle/golden/joda-chrono.json` (the `*-durations` scenarios) records `"java.lang.String cannot be cast to org.joda.time.DurationField"` for a String. Within the slice the one reached caller, `DateTimeParserBucket$SavedField.compareReverse(DurationField a, DurationField b)`, passes `b`, typed `DurationField`, after checking it is non-null and supported (`decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimeParserBucket.java`, lines 209-219), so there the check never fails. A cast of null succeeds in Java, and the dereference after it throws; the translation keeps that (`otherField!.getUnitMillis()`). |
| C11 | `AbstractInstant.compareTo(Object)`: `(ReadableInstant) instant` | The method is public and takes any Object; `oracle/golden/joda-format.json` records `"java.lang.String cannot be cast to org.joda.time.ReadableInstant"` for a String. Within the slice every `ReadableInstant` is an `AbstractInstant`, so that is the test. The message is Java 8's (the oracle's), which is the reference: the user took Java 8 as the original (2026-12-06, joda-slice.md section 15), so profile 6's text is not needed. |

The rest cannot fail, and are plain `as` (each file's header names its sites):

| Id | Site | Why it cannot fail |
|---|---|---|
| C12 | `BaseGJChronology.assemble` and `ISOChronology.assemble`: `(DividedDateTimeField) fields.centuryOfEra` | Read two statements after `fields.centuryOfEra` is assigned a new `DividedDateTimeField`, with nothing between that writes it. |
| C13 | `GregorianChronology.getInstance(DateTimeZone, int)`: `(GregorianChronology[]) cCache.get(zone)` | `cCache` is private and the method is the only writer; it puts only `GregorianChronology[7]` arrays. |
| C14 | `ISOChronology.getInstance(DateTimeZone)`: `(ISOChronology) cCache.get(zone)` | `cCache` is private; the class puts only `ISOChronology` values. |
| C15 | `ZonedChronology.getZone`: `(DateTimeZone) getParam()` | `iParam` is set only by `AssembledChronology`'s constructor, and `ZonedChronology`'s constructor passes its `DateTimeZone` argument. |
| C16 | `ZonedChronology.convertField(DurationField, HashMap)` and `convertField(DateTimeField, HashMap)`: `(DurationField)` / `(DateTimeField) converted.get(field)` | The map lives for one `assemble` call; each overload puts only its own zoned kind under a key of its own kind, and no field class's `equals` accepts the other kind, so a key never finds the other overload's value. |
| C17 | `DateTimeFormatterBuilder`: `(DateTimePrinter) f` and `(DateTimeParser) f` in `toFormatter`/`toParser`; `(Composite)`; `(DateTimePrinter) printerList.get(i)` and `(DateTimeParser) parserList.get(i)` in `Composite`'s constructor | The first two follow `isPrinter`/`isParser`, `(Composite)` follows `instanceof Composite`, and the lists are filled by `decompose` with printer-slot and parser-slot values only. |
| C18 | `DateTimeParserBucket`: `(SavedField) savedFields[i]`, `(SavedField) obj` in `SavedField.compareTo`, `(SavedState) savedState` | `iSavedFields` is private and filled only by `saveField` and `SavedState.restoreState` with `SavedField` arrays; `compareTo` is called only by the sort of that array; the `SavedState` cast follows an `instanceof` test. |

Where the Vector is typed (`JavaVector<RequestToken>`), the translation has no `as` at all; the site is
listed all the same, since the Java cast is what the type stands in for.

`JavaLinkedList` and `JavaHashSet` (port/src/java/collections.ts) carry the members ADL uses of
`LinkedList` (the message queue) and `HashSet<String>` (`InteractionValidator`'s choice sets). Both are
checked against the JVM (`linkedList` and `hashSet` cases in oracle/jdk-cases.ts). A `Vector<Boolean>`
holds plain booleans: `new Boolean(b)` and `booleanValue()` are the value itself, as no ADL code compares
two boxes by reference.

**Java profile.** The reference is the JRE ADL's readme names (Java 5.0 u10+ or Java 6 u1-7), profile
`"6"`, the default. The oracle runs Java 8 (profile `"8"`). Every site where 6 and 8 differ is listed in
`docs/design/java-profile-sites.md` together with the decision made for it.

**Host inputs.** What the original read from the machine it ran on is the host's, given to the port at a
JDK boundary, never guessed by it. Ten so far:

| Input | Boundary | Host hook | Test replay |
|---|---|---|---|
| The default time zone | `TimeZone`'s native lookup | `setHostZone` (src/java/TimeZone.ts) | the pinned America/New_York, or the scenario's `zone` |
| `os.name` | `System.getProperty` | `setSystemProperty("os.name", ...)` (src/java/system.ts); unset reads null | the scenario's `osName` |
| What a command prints | `Runtime.exec(String)` | `setHostExec` (src/java/process.ts): the command string in, the decoded standard output out, or null when the program cannot be started (IOException) | test/lib/cmd-echo.ts, answering from the scenario's `env` |
| Files and folders | `File` (exists, isDirectory, mkdir, list, getCanonicalPath), `FileOutputStream`, `FileInputStream`, `java.util.logging.FileHandler` | `setHostFileSystem` (src/java/io.ts): a path's attributes, making a folder, a folder's names in the host's order, the canonical path, and open (a handle or the reason Windows gives) for reading, writing or appending, read, write and close; making a file only when none is there (CREATE_NEW, FileHandler's lock) and deleting one; write and close may throw a Java IOException (a full disk) | test/lib/memory-fs.ts, answering as Windows (NTFS) did for the recorded path shapes; a scenario's `files` folder is `${FILES}` |
| When a started thread runs | `Thread.start()` | `setHostSchedule` (src/java/threads.ts): the thread's work, to run later, never inside the call that started it | the replay runs everything scheduled after each step, as the oracle waits for the writers to park |
| The time | `System.currentTimeMillis()` as `new Date()` reads it | `setHostClock` (src/java/Date.ts): milliseconds as a Java long, read once per `new Date()`; with none, `new Date()` refuses | the scenario's `clock`, or a `clock` step; none pinned, `new Date()` refuses |
| What a person answered a message box, and leaving | `JOptionPane.showMessageDialog(Component, Object, String, int)`, `System.exit(int)` | `setHostMessageDialog` (src/java/swing.ts): the parent, String.valueOf(message), the title and the type, returning once shown; `setHostExit` (src/java/system.ts), which must not return; each refused without a host | the replay logs `["message", parent class, message, title, type]` and `["exit", status]` (the exit ends the step as `portoracle.Exit`), read with a `dialogCalls` step |
| What a person chose in a save dialog | `JFileChooser.showSaveDialog(Component)` | `setHostSaveDialog` (src/java/swing.ts): the parent and the offered file's path in; approve (0) with the folder and a plain file name, cancel (1) or error (-1) out; applied as Swing's approve applies it | the replay logs `["save", parent class, offered path]` and answers from the scenario's `saveAnswer` steps |
| What a person answered a yes/no question | `JOptionPane.showConfirmDialog(Component, Object, String, int)` | `setHostConfirmDialog` (src/java/swing.ts): the parent, String.valueOf(message), the title and the option type in; the option chosen (YES 0, NO 1) or -1 for a closed box out, before the call returns; refused without a host | the replay logs `["confirm", parent class, message, title, option type]` and answers from the scenario's `confirmAnswer` steps |
| The JRE's version, the service pack, the system look | `System.getProperty("java.version")`, `("sun.os.patch.level")`, `("swing.systemlaf")` | `setSystemProperty` (src/java/system.ts); unset reads null | the scenario's `props` (only these three keys) |
| A log record's time | `System.currentTimeMillis()` in `LogRecord`'s constructor | the same clock, read when the record's time is first asked for (`LogRecord.getMillis`, which only SimpleFormatter calls): Java reads it when the record is made, which on the port's one thread is the same moment for any record a handler formats | none: the oracle leaves logging on the real clock (ClockAgent rewrites no java/util/logging class), so no recorded scenario formats a record's time; jdk-oracle case `logging` sets each record's millis |

`CTSEnvironmentVariable` and `EnvironmentVariable` read an environment variable by running
`cmd.exe /c echo %NAME%`. The boundary is `exec`, not the environment: the port runs the original's code,
including its `os.name` test, its handling of `%NAME%` echoed back for an unset variable, and the
NullPointerException when nothing is printed. It does not reproduce cmd.exe; what cmd.exe prints for a value
with metacharacters or non-ASCII text is the host runner's to supply. The oracle runs one JVM per scenario
environment, with both suite variables pinned (oracle/run-oracle.ts), and records the real cmd.exe; the
replay's runner matches it on every scenario (oracle/golden/cts-env.json).

**The clock.** The oracle's JVM must read the time a scenario gives, or its record changes on every run.
`System.currentTimeMillis()` is native, so the oracle runs with a Java agent (oracle/agent/ClockAgent.java,
`-javaagent` from run-oracle.ts) that rewrites one constant in chosen class files: each Methodref to
`System.currentTimeMillis()J` is pointed at `portoracle.Clock` (on the boot class path), which answers the
System property `portoracle.clock` when set and the real clock otherwise. No instruction, offset, attribute or
stack map changes. It acts in java.util.Date (`Date()` is `this(System.currentTimeMillis())`),
java.util.GregorianCalendar and sun.util.locale.provider.CalendarProviderImpl (the paths of
`Calendar.getInstance()` and `new GregorianCalendar()` that take "now"), every org/adl class, and Xerces's
org.apache.xerces.dom.events.EventImpl, whose constructor stamps the event.
oracle/probes/clock-probe.js, run on jre1.8.0_491 on 2026-12-07, ran the rewrite over the runtime's rt.jar
(java/util and sun/util) and every suite jar:

- Of ADL's classes it changes only `org/adl/testsuite/rte/sco/SCORTETester`, the one ADL class
  ledger/jdk-surface.json lists as calling `System.currentTimeMillis` directly.
- Of the runtime's, it changes Date, GregorianCalendar and CalendarProviderImpl. java.util.Calendar has no
  such call. Classes that keep the real clock include LogRecord, Timer, the lock conditions, ZoneInfo and
  ZoneInfoFile, Currency and JapaneseImperialCalendar; also Joda's SystemMillisProvider and the bundled
  ant, saxon and xerces classes, which no translated path reads.
- Live, with the clock pinned at 1234567890123: `new Date()`, `Calendar.getInstance()` and
  `new GregorianCalendar()` all read 1234567890123, and an unpinned read is counted.

A call scenario pins the clock with `"clock": "<millis>"` or a `{ "clock": "<millis>" }` step
(oracle/call-oracle.js). The oracle refuses a scenario that reads the agent's clock while nothing pins it,
and the replay's `new Date()` refuses without a host clock, so a recording cannot silently depend on the time
it ran. Adding the agent changed no record: all 28 call goldens and jdk-zones.json re-recorded
byte-identical, and the JDK cases' earlier 41,983 results are unchanged. The jdk-oracle case `clock`
pins the clock at seven values from the long range's ends to 2^53 + 1 and reads `new Date()` and
`new Date(long)` back through `getTime()`. The `${TS}` rule in oracle/normalize.ts, which replaced
LogFileGenerator's stamp, is gone: a stamp is now reproducible, and the replay must produce it exactly.

The port's `System.currentTimeMillis()` reads the host clock too (src/java/system.ts), as `new Date()` does,
and `Calendar.getInstance().get(SECOND)` (src/java/calendar.ts, for SCORTETester's start time) reads the
default zone, then the clock. Its answer is the UTC time's second: a zone moves the second only through an
offset that is not whole minutes, and Java 8's tzdata has none after 1972-01-07T00:44:30Z
(oracle/probes/minute-offsets-probe.js), so a host in a zone the port does not carry still gets Java's
answer. Before that instant it answers only for the carried and custom zones. jdk-oracle case
`calendarSecond` checks 165 instants and zones against Java 8.

**The file system.** What the port keeps of `java.io.File` is Java 8u491's Java code: normalization,
`File(File, String)` and `listFiles` through `WinNTFileSystem.resolve`, `getParent`, the invalid-path rule
and `mkdirs`' steps (exists, mkdir, the canonical file's parent made first, then the folder). What it hands
the host is what Java 8 hands its native code: `getBooleanAttributes`, `createDirectory`, `list`, and
`canonicalize`, which also stands for `user.dir` and the canonicalization cache Java 8 turns on by default
(`sun.io.useCanonCaches`). Three Java 8 facts differ from later JDKs and were read from the class files
extracted from its rt.jar (see "What is translated from" for why `-cp rt.jar` is not enough):
`resolve` neither trims a trailing separator nor keeps a drive ("C:") relative, and `isInvalid` rejects
only a NUL unless `jdk.io.File.enableADS` is "false". The jdk-oracle cases `fileChild` (88), `fileParent`
(14) and `fisOpen` (11) hold the Java side to the JVM's; `fsOps` (18 sequences of 212 operations on a fresh
temporary folder, written `${T}`) holds the Java side and test/lib/memory-fs.ts together to the JVM on
NTFS: names matched without case but kept as made (the canonical path spells each existing name as made,
and a rewritten file keeps its name), a listing in NTFS's order, `..` resolved by name, the reasons an open
fails, reads in pieces, and a write of 0 bytes after close, which Java 8 lets pass. The
memory file system refuses any shape the oracle did not record (a drive-relative path, a name ending in a
dot or space, a file used as a folder) rather than guess Windows' answer.

**Names Windows forbids.** LogFileGenerator puts a test's name into a folder name, and its `encode` keeps
`< > " | ? *` while a name like "http:x" keeps its colon, so those names reach the file system. Seven `fsOps`
sequences (one per character, 106 operations) record what Java 8 does with them on NTFS: nothing exists or
lists, no folder is made, and an open fails with "The filename, directory name, or volume label syntax is
incorrect". The canonical path differs by character and place: as given for `< > "` anywhere and for `:` or
`|` in the last name; an IOException with that same message for `:` or `|` in an earlier name; and an
IOException for `?` or `*` anywhere, whose message is not repeatable (one run recorded the syntax message,
the next "Invalid argument", for the same operation; oracle/probes/wildcard-canonical-probe.js), so no case
records it. The consequence that does repeat is `mkdirs`: it makes the missing parents of a last name with
`< > " : |`, and nothing for `?` or `*`. A colon in the last name of an open is an NTFS alternate data stream
(oracle/probes/ads-probe.js: writing "w:x.txt" makes a file "w"); the memory file system refuses that, and
the cases leave it out. Seven more sequences (33 operations) open such names below a folder that is missing,
as LogFileGenerator's copies do when `mkdirs` made nothing for a "?" in the test folder's name: Windows
reports the missing folder first ("The system cannot find the path specified") for every character but a
`:` in an earlier name, which fails with the syntax message wherever it sits.

**printStackTrace.** `Throwable.printStackTrace()` writes `toString()` to System.err, without the
`\tat ...` frames: they name the JVM's call stack (class, method, source line), which the port does not
have. The oracle records System.out and java.util.logging, never System.err, so nothing compares it;
test/detailed-log-writer-faults.test.ts checks the line that is written.

**String.valueOf(Object).** `runtime.ts` `javaStringValueOf` is Java's text for an object: `"null"`, a
String as itself, the object's own `toString()` when its translated class defines one, and otherwise
`Object.toString()`, `<Java class name>@<hashCode() in hex>` (so `...$LaunchItem@1` under the oracle's
pinned identity hash). Shims that print their elements use it (ArrayList's `toString`). A translation that
joins an object into a string with `+` still gets JavaScript's `[object Object]`; such sites so far are
dead in the original (DetailedLogWriter.addClosing's generic handler) and are listed where they occur.

**Deserialization.** `src/java/ObjectInputStream.ts` reads one stream, the carried `LMSTestCases.obj`
that LMSInfo loads, and nothing more general. Its four classes are pinned by name, serialVersionUID and
flags (HashMap, ArrayList, LMSTestCase, Activity); any other class, and anything else a stream can hold
that this one does not, is refused with a plain Error. A translated object is made as Java makes it: no
constructor of its own runs (only Object's), so it is a plain `new C()` with the Java field defaults, and
each field the stream's descriptor names is assigned by its Java name, which therefore must be the
translation's property name (a missing one is refused). Handles follow the Java reader's order, so shared
objects stay shared (an LMSTestCase's `mAct` is the same Activity as its list's first element). HashMap is
rebuilt by `JavaHashMap.fromStream`, which follows the profile's `HashMap.readObject`: the iteration order
of a deserialized map is not the writer's and differs between Java 6 and Java 8 (profile site S1).

## 5. Threads, applets, the browser

- ADL's writer threads (`DetailedLogWriter`, `SummaryLogWriter`) only take messages off a queue and
  write them in order. The port keeps the classes, the queue and the per-message logic. `new Thread(r,
  name).start()` is src/java/threads.ts's `JavaRunnableThread`: `start()` hands `run()` to the host's
  schedule (`setHostSchedule`), and while a scheduled task runs, the current thread is that thread, so
  java.util.logging records are kept by thread name as the oracle keeps them. Only the interleaving
  *across* threads was ever a race; the oracle records each channel per thread for that reason.
- A writer's `run()` is translated as written up to the point where Java blocks: `hasMessages()` on the
  empty queue. There `wait()` has returned at once (next bullet), so `hasMessages()` returns false exactly
  when Java would still be blocked in it. The translation parks the thread (`parkCurrentJavaThread`) with
  the code that continues it, and returns. The next `notify()` on that queue schedules the continuation,
  which goes on at the same `hasMessages()` call, now true, without re-testing the outer loop's
  condition, which Java, blocked in the inner loop's test, does not re-test either
  (src/org/adl/logging/DetailedLogWriter.ts, `loop(resumed)`). That is why `stopLogWritingThread()` stops
  nothing in the original or here. The continuation carries the locals the thread held when it parked,
  where a later read can see them: SummaryLogWriter's handler prints its text local, which keeps the last
  message's HTML when the formatter throws on the next message (oracle/golden/summary-log-writer.json,
  "type 7 with a null name"; `loop(held)`). Restarting them, as a first draft did, failed that replay.
  DetailedLogWriter's and LmsDetailedLogWriter's loops restart theirs, which cannot be observed: their one
  loop-body local, the message text, is read only in the inner catch, after the same message assigned it.
- The oracle waits after each step until every writer that can still drain its queue is parked in
  `hasMessages()` with the queue empty (oracle/jjs/harness.js `quiesce`); a queue whose writer was never
  started, or has left `run()`, is not waited on. The replay runs the host schedule until it is empty after
  each step. Recording oracle/golden/detailed-log-writer.json three times gave the same bytes each time.
- `wait()` / `notify()` (only in `ADLMessageCollection`) go through port/src/java/monitor.ts. On one
  thread nothing could end a blocked `wait()`, so `javaWait` returns at once: `hasMessages()` on an empty
  queue sets `mLogWriterIsWaiting` and returns false. `javaNotify` calls the waker the host registered
  for that monitor (`onJavaNotify`), which reschedules the writer's drain, so a writer's `run()` loop is
  translated as one pass per wake-up, never as a spinning loop. This path is a host replacement, not
  JVM parity: on the JVM the empty-queue call blocks, so the oracle never records it, and the call
  scenarios never make it. test/monitor.test.ts checks the contract instead (the flag kept, the next
  `addMessage` waking once and after the message is queued, wakers per monitor), with
  oracle/plants/monitor.json proving that test discriminates.
- **Applets.** `java.applet.Applet` is src/java/applet.ts's `JavaApplet`, a base class with nothing
  visual: ADL's applets extend it and AppletList keeps instances of it. The visuals stay with the open UI
  fidelity question, as the JSObject page host does. The original's Applet is a real `java.awt.Panel` in
  the oracle's JVM (not headless), and its `toString()` counts panels per JVM
  (`java.applet.Applet[panel0,0,0,0x0,invalid,layout=java.awt.FlowLayout]`, then `panel1`). No ADL code
  turns an applet into a string (decompiled/cfr searched 2026-12-07: the `getApplet`/`getApplets` callers
  and every string built in the five Applet subclasses), so only a recorder could see that text. Both
  recorders write a `java.awt.Component` as `{"obj": class, "str": "<component>"}`, or `"<component a1>"`
  for one a `new` step made as `"a1"`, so a lookup or an enumeration shows which applet it gave
  (oracle/golden/applet-list.json). A fidelity limit of the same kind as the identity hash.
- `SCORTETester`'s `Timer` thread (polling for Initialize until the time-out) becomes a host timer. Its
  loop body is translated as written. `Thread.sleep(ms)` in a started thread is
  `sleepCurrentJavaThread(ms, resume)` (src/java/threads.ts): the task ends there, and the host's sleep
  (`setHostSleep`) is handed the time and a wake, which schedules `resume` as that thread, once. A browser
  can wake it after that many milliseconds; test/threads-sleep.test.ts checks the contract. In the call
  scenarios (oracle/scenarios/scorte-tester.ts) the Timer makes exactly one pass of its loop after each
  step: the oracle holds the tester's monitor until the Timer is blocked on it in `getLMSInitFlag`, then
  lets it run until it sleeps or ends (oracle/call-oracle.js header), and the replay wakes each sleeping
  thread once after the step's work is drained (test/lib/call-replay.ts). A pass that changes nothing
  records nothing, and a pass that records something ends the thread, so the Timer's own one-second
  sleeps in the oracle cannot add records.
- A step's `jul` records are kept per thread, and the threads are written in name order on both sides:
  which thread logs first within a step is a race once more than one runs, and records of different
  threads carry no order against each other.
- `JSObject.getWindow(applet).call(name, args)` / `.eval(s)` becomes the page object the host provides
  for that applet (`host.window(appletName)`). `AccessController.doPrivileged` runs its action
  directly; the `@port-host` tag records the swap.
- Files (`FileOutputStream`, `File.mkdirs`, ...) go through the host's file system (`setHostFileSystem`,
  section 4), so a browser build can keep logs in memory and a Node build can write them to disk. A call
  scenario with `"files": true` gets a folder of its own on the oracle (`${FILES}` in its arguments) and
  records, per step, the text each file gained, decoded from the original's UTF-16; the replay records the
  in-memory files the same way. The oracle's folder is an absolute temporary folder; the replay's is
  `C:\ReplayFiles` in the memory file system, absolute too, so `File` treats both alike (before #67 the
  replay used `${FILES}` itself as a root, which `File` reads as a relative name: `getAbsolutePath` put it
  under the working folder). Both sides put the folder in for `${FILES}` in the same places (a step's
  arguments, `vector` elements, `set` values, `outputStreamWriter`'s path, `saveAnswer`'s folder; not
  `addTo`, `hashtable`, `writeTo` or a double's answers) and write it back as `${FILES}` in every record,
  also in its "/" spelling.

## 6. What "the same" means (equivalence tests)

The replay drives the TypeScript classes with the oracle's scenario files and records the same
channels, in the same shape: return or exception, page calls per window, logging records, `System.out`
text and log-file deltas, each split by producer. Both sides go through `oracle/normalize.ts` (home path,
time stamps), and then the records must be equal. Nothing else is normalized.

The oracle writes its JSON with unpaired UTF-16 surrogates escaped (`\ud83d`): Java's UTF-8 encoder
would otherwise turn each into `?`, and `substring` through the middle of an emoji is real behavior
(`SPMRangeValidator.trunc`). Array arguments in scenarios are JSON arrays, built on the Java side as
arrays of the parameter's component type.

A step's value is recorded by its **declared** type (the method's return descriptor, the field's type),
on both sides: `double`, `float`, `Double`, `Float` as raw IEEE bits (`{"double": "<bits>"}`), `long` and
`Long` as decimal text. Nashorn hands a script a boxed `Double` as a JS number, and JSON would then write
NaN as `null` (the record of a Java null) and `-0.0` as `0`.

JDK classes a scenario needs as arguments (`new java.util.Vector()`) are constructed by their shim's
`new$()`, registered under the JDK name. A JDK constructor with arguments is supported only when its
shim lists it in `static $jdkFactories` (descriptor to factory name): so far `new Locale(String, String)`
(`JavaLocale.new$SS`), which the GJLocaleSymbols scenarios use to make two equal Locales that are
different objects, and `new File(String)` (`JavaFile.new$S`). The replay refuses every other JDK
constructor rather than guess. The oracle needs no change for these: it constructs any class by
reflection. A call step on a JDK object works the same way: the replay calls only the methods its shim
lists in `static $jdkMethods` (descriptor key to TypeScript name); so far `File.exists()` and
`File.isDirectory()`, with which the log applet's scenarios check that a failed write left the file made
(an empty file adds no text, so no file delta shows it).

A scenario may list calls on the result of a step that can throw. When that step throws, its `as` ref is
left unset, and a later step that names the ref (as target, field holder or argument) is not run on
either side and records `{"noRef": true}`. A ref that no step ever named is still a harness error. A call
on a ref that holds **null** records what Java code making the call would get: a `NullPointerException`
without a message (Java 8 has no helpful NPE messages). Both rules are in `oracle/call-oracle.js` and
`test/lib/call-replay.ts`, and `oracle/plants/datamodel.json` plants a break in each.

A `hashtable` step (`{ hashtable: [[key, value], ...], as: "h" }`) builds a `java.util.Hashtable` from
String keys and String or ref values (a number has no type to box it by, and null is refused, as
`put` refuses it). It is recorded as `{"hashtable": size}`, since `Hashtable.toString` prints the
values' identity hashes. For the same reason no scenario records a Hashtable a method returns or a field
holds: it reads it through the class's own lookups instead.

An `addTo` step (`{ addTo: "l", value: "text" }`, or a ref as the value) calls `add` on a `java.util.List`
a ref holds, and is recorded as the boolean `add` returns. A scenario calls it to put into a list a class
hands out (`Results.getResults()`, `ResultCollection.getPackageResultsCollection()`) what the class's own
typed methods would refuse, so that the casts the class makes when it reads the list back are exercised,
and to fill a `java.util.ArrayList` it made with a `new` step.

An `iterate` step (`{ iterate: "l", as: "it" }`) calls `iterator()` on a `java.util.List` a ref holds and
keeps the Iterator for a later step to pass on, recorded as `{"iterate": true}`. An Iterator a method
returns is drained when it is recorded, so it cannot be passed on; `LMSParser(Iterator, Command)` takes
the Iterator an `Activity` hands out, and its scenarios make one from an ArrayList of command keys (an
Activity's list is an ArrayList). With `addTo` and the ArrayList, these are the JDK calls a scenario
makes directly.

A `logRecord` step (`{ logRecord: { level: "INFO", message: "m", loggerName?, sourceClassName?,
sourceMethodName? }, as: "r" }`) builds `new LogRecord(Level.parse(level), message)` and calls a setter
for each key given, recorded as `{"logRecord": true}`; it is how ADLSimpleFormatter's scenarios hand
`format` a record. A key left out calls no setter: Java 8 then infers the source lazily from the first
frame after a `java.util.logging.Logger` frame, and a record built by the script has none, so the source
stays null on both sides. Parameters are not offered: no ADL call logs any. The record's constructor reads
the clock, but in `java.util.logging`, which the clock agent does not rewrite, so that read is the real
clock and is not counted. What makes such a scenario pin one is the formatter: Java 8's `SimpleFormatter`
constructor (so `ADLSimpleFormatter`'s, and `ConsoleHandler`'s default one) makes a `new Date()` (rt.jar,
javap), which is rewritten. Until phase1/log-config this paragraph gave the record as the reason; the
first LogConfig recording showed otherwise (scenarios that logged with no clock passed the unpinned-read
check, and the first one to make a formatter failed it).

A `log` step (`{ log: { logger: "org.adl.util.debug.testsuite", level: "FINE", message: "m" } }`) sends a
record through a named logger, `logp(level, "C", "m", message)`, and so through the handlers ADL's code put
on it; recorded as `{"log": true}`, with the record in `jul` and what a handler wrote in `files`. A
`handlers` step (`{ handlers: "<logger name>" }`) records the handlers on a logger, in order, as
`[handler class, formatter class, level name]`, the harness's capture left out. Together they are how
LogConfig's scenarios read back what `configure` set up: a `ConsoleHandler` prints to System.err, which is
not recorded, and a record through `SimpleFormatter` carries the oracle's real time (above), so those are
read back as handlers, and only `ADLSimpleFormatter` lines as file text. At each scenario's start the
replay leaves the six ADL loggers as the harness's `captureLogging()` does (no handler, level ALL, no
parent handlers) and forgets the FileHandler locks the earlier scenarios took: in the oracle those handlers
stay open, but on files in an earlier scenario's folder, so their locks never meet a later scenario's.
A file a FileHandler locks (`*.lck`) is never reported: an open handler holds a region lock on it, which
makes reading it fail on Windows, and it is always empty. A file without a byte order mark is decoded as
UTF-8 on both sides (well-formed only; the replay refuses malformed bytes), and a seed may hold "\r".

A scenario marked `"readsLogConfig": true` runs with `java.util.logging.config.class` cleared, so
`LogManager.readConfiguration()` reads the file `java.util.logging.config.file` names, as in the Test
Suite; the harness otherwise makes it read nothing, so that `LogConfig.configure` cannot reset the capture.
Its reset does remove the capture, so such a scenario has no `log` steps. After it the property is set again
and `LogManager.reset()` runs (Java 8: an empty configuration, every handler closed and removed, the
root at INFO), in the replay `Logger.reset()`.

An `attributes` step (`{ attributes: [["result", "INFO~text"], [null, "v"]], as: "a" }`) builds an
`org.xml.sax.helpers.AttributesImpl` with `addAttribute("", qName, qName, "CDATA", value)` for each pair
in order (either may be null), recorded as `{"attributes": count}`; the port's `JavaAttributes`
(`src/java/sax.ts`) reads the pairs back by index. It is how a SAX content handler's scenarios hand
`startElement` its attributes without a parser: the handler's callbacks are called directly, as a parser
would call them. A `SAXParseException` for the error callbacks is made with a `new` step (its two
constructors are `$jdkFactories` of `JavaSAXParseException`; the `Locator` one takes null only), and its
`toString`, Java 8's (no separator before `publicId: `), is recorded when it is made.

A `window` step (`{ window: "a", page: "p" }`, or `window: null`) makes the jsobject double `p` the page
`JSObject.getWindow` gives for the applet `a` holds (or for a null applet), recorded as `{"window": true}`.
In the oracle it fills the window table of the boot class path stub (oracle/stubs/netscape/javascript/
JSObject.java), cleared at each scenario's start; in the replay it fills a per-scenario map behind
`setHostWindows` (src/java/JSObject.ts). Either way, an applet no step mapped gets null. The port has no
page host yet, so `getWindow` refuses outside the replay. It is how SummaryLogWriter's scenarios reach its
page: an Applet registered in AppletList as "logInterface", a window step, and a `calls` step to read the
`writeLogEntry` calls back.

The jsobject double's `eval(s)` logs `["eval", s]` (read with a `calls` step, like `call` and `get`) and
answers null, leaving the last answer `getMember` gives as it was; added for SCORTEDriver, whose `start` and
`endTest` evaluate `loadComplete()`, `step4()` and `showCheck()` on its page and drop the answer. Before it,
both doubles threw UnsupportedOperationException for `eval`, and no recorded step reached it (every golden
searched, 2026-12-08: the only UnsupportedOperationException texts are Joda's own).

**Dialogs.** A real dialog waits on a person, so the oracle never shows one. Its agent (oracle/agent/
ClockAgent.java) rewrites ADL's class files as for the clock: Methodrefs to `System.exit(I)V`,
`JOptionPane.showMessageDialog(Component, Object, String, I)V` and `JOptionPane.showConfirmDialog(Component,
Object, String, I)I` point at `portoracle.Dialogs`, which logs the call (exit then throws `portoracle.Exit`,
recorded as that step's `thr`; a confirm dialog returns the answer a `confirmAnswer` step queued: 0, 1 or -1,
anything else a harness error); and the class name
`javax/swing/JFileChooser` becomes `portoracle/StubChooser`, a real JFileChooser whose `showSaveDialog`
alone is replaced. A `dialogCalls` step (`{ dialogCalls: true }`) records the log since the last one as
JSON text: `["message", parent class, message, title, type]`, `["confirm", parent class, message, title,
option type]`, `["exit", status]`, `["save", parent class, offered path]`. Adding the confirm rule left
every class that does not call it byte for byte as before: the support-verifier and log-applet goldens,
re-recorded with it, are identical to the committed ones (2026-12-08). A `saveAnswer` step queues the next save dialog's answer: `[0, "${FILES}\\folder",
"name"]` (approve; the folder must exist inside the scenario's own, or the chooser's default, the
recording user's Documents folder, would reach the record; the name must be a plain file name, since with
a folder in it, or empty, Java's `setSelectedFile` moves the current directory, which a person's approve
does not), `[1]` (cancel) or `[-1]` (the dialog's error). A save or confirm dialog with no answer queued,
an answer no dialog took, and an open or custom dialog (which no ADL code shows) are harness errors on both
sides.
The oracle runs headful: a headless Java 8 throws on `new JFrame()`, which MessageBox makes. The replay's
doubles (test/lib/call-replay.ts) log the same entries and apply the same answers.

**Pinned properties.** A scenario's `props` (`{ "java.version": "1.8.0_491", "sun.os.patch.level":
"Service Pack 3", "swing.systemlaf": "..." }`, a value null to unset) sets those System properties for
the scenario on both sides and restores them after; any other key is a harness error. It keeps the
recording machine's JRE, service pack and look out of the goldens (SupportVerifier reports the first two;
`UIManager.getSystemLookAndFeelClassName` reads the third first).

An array a method returns is recorded as `{"array": length}`: its `toString` is an identity hash. Its
elements are read with an `element` step (`{ element: "arr", index: 3, as: "e" }`), which records the
element by its runtime type, as a returned `Object` would be, and can name it for later calls
(`TestSubjectData.getPreliminaryInfo` is read this way). An `element` on a null ref records a
`NullPointerException`, as `arr[i]` would. An index outside the array, or a ref that is not an array, is a
harness error on both sides (the run stops), not a recorded `ArrayIndexOutOfBoundsException` or
`IllegalArgumentException`, because no ADL code is being run at that point. Both were run through the
oracle and the replay with throwaway scenarios (index 99, index -1, a validator object, a String) and
stopped each one.

A method that appends to a buffer its caller passes (Joda's `FormatUtils`) is driven with a
`stringBuffer` step (`{ stringBuffer: "x", as: "b" }`), which makes a `java.lang.StringBuffer` holding the
text and records `{"stringBuffer": "x"}`, and a `text` step (`{ text: "b" }`), which records the buffer's
current text as a string. A `same` step (`{ same: ["a", "b"] }`) records whether two refs hold the same
object (Java's `==`), so a cache's identity is observable: `UnsupportedDurationField.getInstance` must
return the cached object, not an equal new one. The three read refs, so a ref left unset by a step that
threw makes them record `{"noRef": true}`, as for any other step (joda-singles has one of each). A
`stringBuffer` text that is not a string, a `text` ref that is not a StringBuffer (an object, a String),
a `same` ref that holds a String (a script sees a Java String as a JS string, which `===` compares by
content) or null, and an unknown `same` ref are harness errors on both sides. Each was run through the
oracle and the replay with a throwaway scenario and stopped both. The null text first recorded a
`NullPointerException` in the replay, from `JavaStringBuffer`'s constructor; the replay now refuses it as
the oracle does.

**Thrown exceptions as refs** (#118). A step records a throw as the throwable's `toString()`, which leaves out
state a caller may read: XMLConfigurationException's type, which tells NOT_RECOGNIZED from NOT_SUPPORTED. A
step with `thrownAs: "x"` keeps what it throws under ref `x` on both sides, so later steps can call it
(`getType`). A step that returns leaves `x` unset, so the steps that use it record `{"noRef": true}` and a
fault that stops the throw shows as a diff. The first users are ParserConfigurationSettings' checkFeature
and checkProperty (xerces-utilities), until AbstractSAXParser, which reads the type, is translated.

**Long arguments.** A `long` parameter takes a JSON number only when it is a safe integer (|v| < 2^53);
past that JSON has already rounded it, so a larger long is given as `{"long": "<decimal>"}`. The replay
passes a long to the translation as a `bigint`. A long number past 2^53, a `{long}` that is not decimal
text or lies outside the long range, and a `{long}` for a parameter that is not a long are harness
errors on both sides (the oracle checks the range itself, so that it is not `Long.parseLong`'s recorded
exception); `test/joda-durations.test.ts` runs each through the replay, and the oracle's checks were run
with the same inputs.

**Unknown refs.** An argument naming a ref that no earlier step set is a harness error on both sides.
Until phase1/joda-durations neither side checked: the oracle passed `undefined` to reflection and recorded
reflection's own "argument type mismatch" as if the class had thrown it, and the replay passed
`undefined` on. A scenario typo found it; every committed golden was regenerated after the change and
none changed.

**Logging capture.** `java.util.logging.LogManager` holds loggers only weakly. The harness
(`oracle/jjs/harness.js`) holds the ADL loggers it configures, so that a garbage collection between
`captureLogging()` and ADL's own `Logger.getLogger` cannot hand ADL a fresh logger without the capture
handler. Before the fix, regenerating the formatter golden lost all 756 FINER records of its first
scenario on two runs in a row; with it, two runs reproduce the committed golden byte for byte.

**Canonical forms.** The one value compared in a normalized form is a value drawn from an unseeded
`java.util.Random`: `Children.getValue` lists the children in a random order. A step marked
`canon: "commaParts"` records a String return as its comma-separated parts, sorted, on both sides, so
the comparison checks the set of children and not their order. The generator itself is checked against
the JVM with fixed seeds (`random` and `randomAbsRem` in `oracle/jdk-cases.ts`); only the unseeded draw
is order-free.

**Number arguments.** A `java.lang.Number` parameter (`IllegalFieldValueException`'s value and bounds)
takes a JSON int, which the oracle boxes as an `Integer`: the one Number the reached code makes
(`FieldUtils.verifyValueBounds`). A number that is not an int is a harness error on both sides.
`test/joda-fields.test.ts` runs 1.5, 2^31, -2^31 - 1 and NaN through the replay, with both ends of the
int range as values. The oracle was run with throwaway scenarios: 1.5 and 2^31 stop it with
`call-oracle: Number argument ... is not an int`, and the int ends record the same message the replay
test expects. NaN has no JSON form, so it exists only on the replay side.

**Test doubles.** Some inputs the original accepts cannot be made from translated code yet. For example,
an imprecise `DurationField` comes only from chronologies. A `double` step (`{ double: "<name>", as: "d" }`)
makes one by name, recorded as `{"double": "<name>"}`. The oracle builds it with Nashorn's `Java.extend`
over the Joda class, implementing only the methods listed in `DOUBLES` (`oracle/call-oracle.js`).
`test/lib/doubles.ts` defines the same doubles. Two rules of `Java.extend` set what the TypeScript side
must do. A script function overrides every overload of its name, so a listed name answers the same from
each overload. Every abstract method the script leaves out throws a bare `UnsupportedOperationException`,
so each unlisted method of the translated class does the same. The doubles are checked through the
golden, not against a reading of `Java.extend`'s documentation: the joda-fields scenarios call fields built on the
`unitlessDateTimeField` double, whose `get`, `set`, `roundFloor` and `remainder` reach the double's
unlisted methods, and the JVM records `java.lang.UnsupportedOperationException` for each. A double stands
in only for an argument. The code under test is always the translation's own class. An unknown double
name is a harness error on both sides: the replay test runs one, and a throwaway oracle scenario stopped
with `double step: unknown double noSuchDouble`. Batch B has two doubles: `impreciseDurationField`, for the
constructors that refuse an imprecise unit or range, and `unitlessDateTimeField`, a supported field
without a duration field, for the `DividedDateTimeField` and `RemainderDateTimeField` branches that
then make no scaled field. A third, `w3cNode`, implements `org.w3c.dom.Node` with no methods at all, for
`MetadataData`, which stores its root LOM node and hands it back without calling it (on the
TypeScript side `src/java/dom.ts` has only a marker type for `Node`). A step that returns a double, as
`getRootLOMNode` does, records it as `{"double": "<name>"}` too, on both sides, since the adapter's class
name is Nashorn's and has no counterpart in the translation. A fourth, `packageChecker`, subclasses the
abstract `PackageChecker` with a `check()` that returns null, so its constructor and `mResult` field run
before any checker is translated.

The Xerces doubles (`xmlLocator`, `xmlErrorHandler`, `xmlComponentManager`, `inputStream`, `xmlEntityHandler`,
`xmlEntityResolver`) are interfaces or JDK streams, so the oracle's `Java.extend` adapter has every method its
script gives, and the options each takes are listed in the `oracle/call-oracle.js` header. Two of them, the entity
handler and the entity resolver, are also called directly by `call` steps: on the replay side their class carries
the interface's name as `$javaName` and maps its methods by descriptor in `$jdkMethods`, the way a JDK shim class
lists what a scenario may call. A scenario that gives `"userDir"` runs with `user.dir` set to it on both sides
(`${FILES}` in it is the scenario's folder). Without one the oracle's `user.dir` is its JVM's real working
folder, so call-oracle.js refuses to record a scenario whose records mention that folder, in either slash: a
scenario that reads it fails to record instead of writing the recording machine's path into a golden. A
throwaway scenario resolving a relative `java.io.File` stopped with `a record mentions this JVM's working folder`
and wrote no golden (#113).

Four argument and record forms came with the entity manager (#114), each the same on both sides:

- `{"intern": "<text>"}` passes the interned String to a `Ljava/lang/String;` parameter. call-oracle.js
  wraps every plain string argument in a new String, so two plain arguments are different objects to
  Java's `==`; the manager's recursion check compares entity names with `==` (they are symbol-table names,
  interned), so a scenario that means to reach it names the entities with `{intern}`. The replay, where
  strings have no identity, takes the text. Any other parameter type, or a non-text value, is refused.
- A number given for an `Ljava/lang/Object;` parameter is an Integer (setProperty's input buffer size),
  refused unless it is an int, as for `Ljava/lang/Number;`.
- A `[B` parameter takes an array of numbers, each -128 to 127 (refused otherwise): a Java byte[], an
  Int8Array in the translation.
- A returned `java.util.Hashtable` is recorded as `{"hashtable": <size>}`; a scenario reads its entries with
  `get`, which JavaHashtable lists in `$jdkMethods`.

The port's JDK streams model only what the suite reads. `io.javaInputStreamSkip` is Java 8's
`InputStream.skip` (a buffer of at most 2048 bytes, read until n bytes or the end) for a stream without a
skip of its own, which is what the oracle's `inputStream` double gets, since it does not override skip;
`JavaByteInputStream` and `JavaBufferedInputStream` refuse skip with a plain Error, because their Java classes
override it and the port has not modeled those. `io.javaInputStreamAvailable` refuses the same way for a
stream with no `available`. A nested class that reads its outer object's protected fields
(RewindableInputStream reads `fBufferSize` and `fCurrentEntity`) needs those fields public in TypeScript,
which has no package access; each such field says so where it is declared.

A scenario with `"archive": "lms"` loads the jars the LMS test applet loads (`TestSuite/LMSRTE/LMSControls.htm`:
debug, util, testsuiteutil, cmidatamodel, LMSTest and joda-time, in that order) instead of the SCO test
pages' list, so an LMS-side class is recorded with the classes it can reach in the LMS test, and a class
it cannot reach there does not load. The replay has one translation per class name and ignores it.

Four gates stand behind every translated class, and a class is not done until all four pass:

1. **Equivalence.** Its call scenarios replay equal to the golden records (`test/*.test.ts`).
2. **Coverage.** `npm run check` requires 100% line, branch and function coverage of `src/org`. A
   branch that is dead *in the original* (for instance a null test after a dereference that already
   threw) is exempted where it stands, with `/* node:coverage ignore next */` and a comment giving the
   reason. Anything else uncovered means the scenarios are missing inputs. The one other kind is a branch
   live in the original only through a second thread, which the port's single thread cannot be: marked
   `// Unreachable in the port: <reason>` and allowed only at the sites `test/exemptions.test.ts` lists
   (`UNREACHABLE`). Its first site (2026-12-08) is `SCORTEDriver.start()`'s spin
   `while (!AppletList.hasApplet("logInterface")) {}`: in the original it waits, with no sleep, for the log
   window's `LogManagerInterfaceApplet` (Log.htm) to register on its own thread; in the port it would never
   end. So the page host, when it is written, must register "logInterface" before it calls the driver's
   `start()`, which is one order the original could also run in. `ContentPackageDriver` has the same spin
   and will be listed the same way.
3. **Discrimination.** `npm run plant -- <test> oracle/plants/<group>.json` plants defects one at a time
   (each aimed at a JDK edge the class goes through) and requires the test to fail on each. Read the
   reported first mismatch: it must be the planted defect, not an incidental break. A mutant that cannot
   change behavior goes in the file's `equivalent` list with the reason, not silently left out.
4. **JDK surface.** Every JDK, plug-in or library member the class's bytecode refers to
   (`ledger/jdk-surface.json`, from the constant pools) is listed in `ledger/jdk-shims.json` with how it
   is ported and its evidence: `jdk-oracle:<fn>` (parity with Java 8), `native` (a JavaScript built-in,
   with the reason it is the same), or a replay. `test/jdk-surface.test.ts` enforces this, so a class
   cannot quietly approximate a JDK call. `npm run jdk-surface -- --report` lists the classes whose
   references are all covered and whose ADL dependencies are all translated: only those are handed out.

## 7. Resources, XSL, pages

- Jar resources (`messages.properties`, ...) are carried byte-for-byte as data in `port/src/resources/`.
  A test compares each one with the jar entry's SHA-256, and the unit is tagged `@port-resource`.
- XSL stylesheets are copied into log folders by the original (`LogFileGenerator.copyRequiredFiles`)
  and run by the browser, not by ADL code. They are carried unchanged as data, and their templates are
  accounted for by a tag that names the carried file.
- ADL's JavaScript is translated function by function into TypeScript modules that act on a page
  model. HTML structure the scripts rely on (element ids) is part of that model.
- **The user interface is the original's, 100%** (the user's requirement, 2026-12-05). Keeping the
  element ids is not enough: the port does not restyle, re-lay-out, reword or reorder anything a person
  sees. The SCORM 1.2 port is not a precedent here: its UI was found to differ from its original and
  is being fixed. Concretely:
  - the original's HTML, CSS, images and XSL are carried byte for byte, guarded by a SHA-256 test
    against the installer's files, as the jar resources are;
  - what ADL draws itself (an applet's panels, labels and dialogs) is translated so that it shows the
    same components, text, order and layout;
  - the proof is a side-by-side rendering of each screen against the original running in a browser and
    JRE of its era, and any visible difference fails it. How that rendering is captured and compared is
    still open; it follows whatever check the SCORM 1.2 port's UI fix adopts.
