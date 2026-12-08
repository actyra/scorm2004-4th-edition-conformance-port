# The page host: running ADL's pages in today's browsers

Status: design, 2026-12-08. The decisions below were made by the builder under the user's standing instruction
("dont wait for my ok, i will check it all at the end"). Each is marked **FOR REVIEW** and listed in HANDOFF.md.

## 1. The problem

The site (`npm run build:web`, PR #61) serves the ADL SCORM 2004 4th Edition Test Suite's pages byte for byte,
and they show as the original shows them in a browser without Java: every test needs an applet, and today's
browsers load none. Three things the pages were written against are gone:

1. **The Java plug-in.** Pages find their applets with `document.getElementById("NNAPIImplementation")` (or
   `APIImplementation`, `logInterface`, ...) and call their public methods (LiveConnect); the applets call back
   into the page through `netscape.javascript.JSObject`.
2. **One JVM for the session.** The plug-in ran every applet of the session in one JVM, so static state
   (`AppletList`, `TestSubjectData`, the loggers) was shared between the instructions frame, the log frame and
   the windows they open. `SCORTEDriver.start()` spins until the log frame's applet has registered
   `"logInterface"` in `AppletList` (translation-conventions section 6, "Unreachable in the port").
3. **The local machine.** The applets read and write the local disk (logs, SCO lists), read the
   `SCORM4ED_TS10ST_HOME` environment variable through `cmd.exe /c echo %SCORM4ED_TS10ST_HOME%`
   (`CTSEnvironmentVariable`; `command.com` on Windows 95, 98 and Me), and the SCO test loads the SCO from a
   local path: `SCOWrapper.htm` navigates its stage frame to `"file://" + top.opener.scoToTest`, where
   `scoToTest` is what the page's `<input type="file">` reports. IE reported the full path; today's browsers
   report `C:\fakepath\<name>`, and no page served over http may navigate to a `file:` URL.

The port already has a seam for each piece of the machine (`src/java`): `setHostWindows` (JSObject),
`setHostFileSystem`, `setHostExec`, `setHostSchedule`, `setHostSleep`, `setHostClock`, `setHostZone`. The
replays fill them with doubles. The page host fills them with the browser.

## 2. Decisions

### D1. ADL's pages and scripts run unchanged; the host replaces only the plug-in and the machine. FOR REVIEW

The site keeps serving the installer's files byte for byte. Nothing ADL wrote is edited, restyled or
reordered, and ADL's JavaScript runs as ADL wrote it. That is the UI requirement (translation-conventions
section 7) taken literally: the screens are the original's because they are the original's files.

The host stands in for what the browser no longer has, in the original's terms: an applet element that
answers its methods, a `JSObject` that is the real page, a disk, an environment, a clock.

### D2. ADL's JavaScript is still translated, for the ledger and the non-browser uses. FOR REVIEW

Translation-conventions section 7 decided that ADL's JavaScript is translated function by function into
TypeScript over a page model. That stands: the 513 JavaScript members count toward 100%, and the course
checker and MCP server (design section 5.5, phase 1b) need the pages' logic without a browser (for
example, how `SCORTEInstructions.htm` builds the start-up data it hands `startTest`).

The proof is the same as for the Java: the original scripts run in `node:vm` over a page-model double, and
the translation runs over the same double; the call logs must be equal. The site does not run the
translation (D1), so the translation and the site are two consumers of one equivalence proof.

The alternative, marking the JavaScript units `host` with the served original as the target, would shrink
the open count (test:sco from 175 open members to 63: its 112 JavaScript members would leave the count) without translating anything. It was not taken, because it
would leave the non-browser uses without the pages' logic. That alternative is recorded here so it can be chosen
instead.

**Built so far (#75 and #76, 2026-12-08): the oracle, the three shared scripts** (BrowserDetect.js, About.js,
EmulationCode.js: 11 members, #75) **and the SCO's API functions** (API_13.js: 12 members, #76), **and the first pages** (SCORTEMain.htm,
SCORTETopframe.htm, aboutIntro.htm, SCOWrapper.htm: 12 members, #77), **and the three data-entry pages**
(ADL_Data_UI.htm, CommentsFromLMS_UI.htm, Objectives_UI.htm: 18 members, #78), **and the log page** (Log.htm:
12 members, #79), **and the instructions page** (SCORTEInstructions.htm: 47 members, #80). With #80 every
unit the ledger gives the SCO test (`test:sco`) is translated. The ledger tags pages by folder, so two pages a
SCO test run also reaches carry no test: main.htm, which opens the test, and LogEditor.htm, which Log.htm's
`editLog` opens. **Both are translated in #82** (6 members), so every page script a SCO test run reaches is
translated. The page model gained `document.forms`, and a textarea's value now drops the newline after its
start tag, as the HTML parser does: LogEditor.htm's untouched box sends 14 spaces, not a CR LF and 14 spaces.

- **Shape of a translated unit** (`port/src/pages/<legacy path>.ts`):
  - A page's scripts share one global object, the window, so each free name of the original is a
    property of the window `g` that every function takes first.
  - A call of another script function goes through `g`, so it binds late, as on the page (a scenario
    redefines one on the window and the translation calls the new one).
  - `install(g)` is the file's top level (the member `toplevel#N`): the function declarations, then the
    top-level statements in order. An `.htm` file will have one install per `<script>` block.
  - JavaScript's own semantics are kept where TypeScript would push to change them:
    - a string compared with a number by `<`, with a cast only for the compiler;
    - `==` where the original has it;
    - `substr` past the end;
    - `this` in the methods EmulationCode.js puts on `HTMLElement.prototype`.
  - The original's faults are kept, and a scenario reaches each one:
    - ExtractFullVersion takes a pattern at index 0 as absent;
    - it gathers every later digit and dot, so "Netscape/8.0.1 b2" gives "8.0.12";
    - EmulationCode.js matches 'BeforeEnd', not IE's 'beforeEnd'.
- **Pages (#77)**:
  - test/lib/page-html.ts cuts a page exactly as the ledger does:
    - its `<script>` blocks, numbered with the `src` ones counted;
    - each inline handler's text, with the attributes of its tag and character references decoded;
    - a `javascript:` scheme is dropped only from an href. In an `on*` attribute it is a statement
      label, and the label is kept.
  - A page loads block by block, each block a step of its own, so an error in one block does not stop the
    next, as in a browser. A `src` block runs the named file's original on one side and its install on the
    other.
  - A handler runs on an element double made from its tag's attributes:
    - On the original side, the code runs as a browser of the suite's era runs it: a function of `event`
      whose scope is the element, then its form, then the document, then the window (sloppy-mode `with`
      blocks in `node:vm`).
    - The translation reads its names on the window, so a name that resolved on the element would show as
      a difference.
    - The double always has a `document`, as a browser's window does.
  - In a translated page:
    - an inline block is `blockN(g)`, tagged `toplevel#N` when the ledger has that member (a block of
      function declarations only has none);
    - a handler is `<tag>_<attr>_<line>`, called on the element.
  - Constructors (SCOWrapper's `APIObject2004`, `APIObject12`) go on the window as functions `new` can
    call.
  - Script objects (an API object made with `new`) are shown by their own properties, so the snapshot
    compares their members. A page object is shown by the name it was first reached by.
- **Forms (#78)**: test/lib/page-model.ts makes a page's elements from its own HTML.
  - Every tag outside the scripts that has an id, a name or a handler becomes an element. Its properties
    come from its attributes, and its starting value is the one a browser gives:
    - an input's value attribute, or "on" for a checkbox;
    - a select's selected option, or its first;
    - a textarea's text.
  - A form exposes its controls by name and by id, the document finds elements by id, and the document holds
    each form under its name.
  - An element is named `#id` in the log.
  - A handler runs on its own element, with that element's form in its scope.
  - Shown red by hand: a form given a `done` property makes the original call the form's `done`, while
    the translation calls the window's, and the logs differ.
- **The log page (#79)**:
  - A unit can give its elements members by id, made fresh for each side. Log.htm's are:
    - the log applet's methods, with the names src/org/adl/logging/LogManagerInterfaceApplet.ts gives them;
    - the log div's `insertAdjacentHTML`, `insertAdjacentText` and `scrollIntoView`, and an `innerHTML`
      that holds what was written.
  - A page's `setTimeout` keeps the text it is given. A "timer fires" step runs that text in the window's
    scope on both sides, so each side's own `displayInterface` is the one called.
  - A page constructor is logged when `new` calls it, and what it makes is a page object. Log.htm's
    `new Date()` finds the window's `Date`, a fixed clock, so the default file name is known
    (`TestLog_4_7_105` at 10:05: the minutes are not padded, as in the original).
  - The model keeps a `style` attribute as declarations by their script names, and skips tags in comments.
  - **Declarations.** In a browser, a script's `var` names exist on the window before its first statement
    runs. Two things follow:
    - A translated block calls `declare` (src/pages/declare.ts) first when its script declares a name
      without a value, or when one of its statements can throw before a declared name has its value
      (API_13.js, Log.htm, SCORTEInstructions.htm). A name the window already has keeps its value, as
      Log.htm's `browserOK` keeps BrowserDetect.js's. In the other blocks each declared name is assigned
      by a statement that cannot throw (About.js's constants; BrowserDetect.js's false, null and 0; the
      data-entry pages' ""), which makes the name as the declaration would. Checked in #81 for every
      translated block.
    - In `node:vm`, a `var` with no value, or one whose script threw before reaching it, is on the
      context's global but not on the window object. The oracle now copies such names onto the window
      after each script.

    This exposed a fault in #76: when API_13.js's first statement threw for want of an opener, the
    translation lacked `logWindow` and `mCalledOnce`, which a browser has. The fix is in API_13.ts's
    install.
- **The instructions page (#80)**:
  - The SCORTEDriver applet's stand-in has the methods the page calls, named as in
    src/org/adl/testsuite/rte/sco/SCORTEDriver.ts. Its duration and time checks answer as the data model's
    would for the values the scenarios type, and its file input is a saved list.
  - `scoLocDiv`'s `innerHTML` setter empties `#fileLoc`, as a browser's new input is empty. A unit's
    `elements` factory is given the model's `byId` for this.
  - The scenarios follow a tester through all four steps for several SCOs, each check refusing before it
    accepts. The driver's calls back (launchSCO, writeLogEntry, terminateTest, loadComplete) and the
    endTest timers are included. There is an IE run, and runs before onload and with a frameset that has no
    frames.
  - Faults the scenarios show, kept:
    - a three-letter name such as "txt" passes the `.txt` check (`lastIndexOf` gives -1, and so does
      `length - 4`), so the saved list is loaded again;
    - only the first "," of an address becomes "|", and only the first "|" comes back;
    - `endTest("true")` takes the no-compliance branch, because `"true" == true` is false;
    - scoToTest and stringHolder land on the window.
- **The oracle** (test/lib/page-double.ts, test/page-scripts.test.ts):
  - The double is a window of recording page objects: navigator, document, elements, alert and so on.
  - The original runs in `node:vm` on a context made from it, so its declarations land on it as a
    browser's land on window. The translation's `install` runs on another double built from the same page.
  - Both sides log, in order:
    - every read, write and call on a page object;
    - each step's value, or the name of the error it threw;
    - the script globals after each step.

    The logs must be equal.
  - Reads and writes of the script globals are compared through that snapshot, not one by one. V8
    reports a declaration as a set, a descriptor lookup and a define, in the engine's order, not ADL's.
  - Two things are shown alike, as a browser treats them alike:
    - a window function called bare (`alert(m)`, no receiver) and one called on the window (`g.alert(m)`);
    - the `node:vm` context's global proxy, which a script reaches as `window`, and the window object.
  - **Throws are counted (#81).** When both sides throw at the same point, the logs compare equal and
    nothing after the throw is compared. So each scenario names how many of its steps throw, and any other
    throw fails it. An audit of every throw found one unplanned: SCOWrapper's stand-in opener lacked the
    driver's `doWriteLogEntry`, so in five cases the SCORM 1.2 call stopped before its log message was
    compared. Removing that member again fails those cases with "the steps that throw are the ones the
    scenario means". API_13.js's argument sweeps now run twice against offset answers, so the driver's null
    answer no longer always lands on the "" arguments.
  - **What the oracle cannot see (#81, test/handler-scope.test.ts).** The original and the translation run
    in the same double. Suppose a browser resolves a name on something the double lacks: an inline handler's
    bare `close()` on the document, a control's name on its form, or an element id on IE's window. Then both
    sides read the same undefined and agree, and the translation is still wrong. The test lists every bare name
    in the suite pages' 109 handlers that matches a document, form or control member, or an id or name in the
    page's markup. It requires each to be in a reviewed list, and it pins the `document.` members the pages
    read against what the page model gives. There are four hits: LMSControls.htm's retry, save and abort
    buttons and LoadData.htm's newTest. Each is an `<input id="X" onclick="X()">` on a page that declares
    `function X()`, so it reaches the page's function in a browser too. The pages read `document.getElementById`
    and, in CPImportStep.htm and LogEditor.htm, `document.forms`, which the page model gives since #82. The LMS
    test packages' resources are not scanned yet.
  - The double cannot pass by answering nothing: the scenarios supply real user agents, nodes and offsets,
    and assert things the page must show, such as the alert text or the scroll position 16, 29.
- **Gate:**
  - `src/pages/**` is in the 100% coverage gate.
  - 403 plants (`oracle/plants/page-scripts.json`, from `scripts/plants-page-scripts.mjs` and
    `scripts/plants-page-scripts-instructions.mjs`): 398 caught. The
    other five are equivalent, each with its reason in the file:
    - `Number(v) < 6` against `v < 6`, where both convert by ToNumber;
    - `g.opener` against `g.window.opener`, the same property of the same object;
    - SCOWrapper making its two API objects in the other order, where no page object is touched between;
    - its `LMSInitialize` given `version12APICP`, a copy of `version12APISCO` that shares its flag;
    - LogEditor.htm's IE test inverted, where the two branches differ only in `window.opener` against
      `opener`.
  - API_13.js's scenarios call each function with the arguments a SCO may pass: none, null, "", text, 0,
    false, String objects, an object with no `toString`, a `length` of "0" (which `!= 0` takes as 0), and
    an object whose `toString` and `Symbol.toPrimitive` differ. The driver answers with Java strings,
    booleans, null and numbers.
  - A window with no opener throws at load and again at the call, on both sides. A window holding its own
    `API_1484_11` shows that the opener's API object is the one called.
- **Next:**
  - The Content Package and LMS tests' page scripts, on the same oracle.

### D3. A service worker puts one script tag into each page it delivers. FOR REVIEW

The site's root page (`site/index.html`, the port's own page, not ADL's) registers a service worker scoped
to the site, waits until it controls the page, and then sends the browser to `TestSuite/main.htm`, as now.

The worker serves every file as built. Into each HTML document under `TestSuite/` it inserts one element,
`<script src="<site>/port/host.js"></script>`, as the first child of `<head>`, before ADL's own scripts.
The stored files stay byte-identical (build-web's SHA-256 check is unchanged); the delivered document
differs from the file by that tag only. The tag adds no visible element.

Rejected:
- **Editing the pages**: breaks byte-for-byte.
- **Wrapping ADL's pages in a port frame**: ADL's scripts address `top.frames[2]` (the log frame) and
  `top.opener` (SCOWrapper's way back), which a wrapper frame would change.
- **Binding from a parent window after a frame loads**: races the page's own scripts.

A page opened before the worker is installed (a deep link on a first visit) shows as the original does
without Java, the state it shows today. Reloading after the root page has run fixes it.

### D4. One JVM, kept on the session's first top-level window. FOR REVIEW

The host script in each document looks for the JVM on its top-level window, then along the `opener` chain
(`top.opener.top`, ...), all same-origin. If it finds none, it makes one on its own top-level window: it
imports the port's modules in that realm and installs the host seams there.

Every applet element in every frame and window is then bound to an instance made in that one realm, so
`AppletList`, `TestSubjectData` and the loggers are shared as the plug-in shared them. A frame must not
import the port itself: each realm would get its own copy of every static, and `SCORTEDriver.start()` would
never see the log frame's `"logInterface"`.

Known divergence (H1): the plug-in's JVM outlived the pages; it kept the static state of a page after the
browser left it, and the plug-in reused class loaders between pages of the same code base. The host's JVM
lives as long as the top-level page that made it. Navigating the top window (for example from `main.htm` to
`scoRTE/SCORTEMain.htm`) starts a new JVM. The effect is visible only when the original would have carried
something over, such as a stale `AppletList` registration from a page already left.

### D5. Applet lifecycle: init on binding, start once its preconditions hold. FOR REVIEW

When an applet element (`<object classid="java:...">` or `type="application/x-java-applet"`) appears in a
document, the host reads its `code` and `<param>`s, makes the applet through the port's `new$` factory,
calls `init()`, and puts the applet's public methods on the element (D6). The host script runs first in
`<head>`, and a `MutationObserver` binds each element as it is parsed. ADL's pages first call their applets
from `onload` handlers and timers, after parsing.

`start()` is called after `init()`, except where the original's `start()` waits for another applet:
`SCORTEDriver.start()` and `ContentPackageDriver.start()` spin until `"logInterface"` is registered. In the
plug-in, that spin ran on the applet's own thread while the page went on. The host calls those `start()`s
when `AppletList` holds `"logInterface"`, so the spin's loop condition is false on entry. This is the
precondition the "Unreachable in the port" exemption names.

Every `start()` also waits until the applet's own document is parsed (`DOMContentLoaded`). The plug-in
started an applet on the applet's thread, seconds after the page had parsed while the JVM loaded, and
`SCORTEDriver.start()` calls the page's `loadComplete()`, which enables the button `continue1`, parsed after
the applet's element. Added by the spike (2026-12-08).

`stop()` and `destroy()` are called on `pagehide`, in that order, as the plug-in did when a page was left.

A bound element is drawn as the plug-in drew it: its own box, sized by its `width` and `height` attributes (0
by 0 on every ADL page), with none of its fallback content (H5).

### D6. LiveConnect conversions follow each method's Java signature. FOR REVIEW

The element's methods are the applet class's public methods, by their Java names: `web/host/applet-methods.ts`,
generated from ADL's jars by `scripts/applet-methods.ts` (113 methods of the four classes the pages name;
`test/applet-methods.test.ts` checks it is current and that each ported class has every method). A call goes
to `web/host/liveconnect.ts`, a translation of the plug-in's own code, plugin.jar of JRE 8u491 decompiled with
CFR 0.152:

- `sun.plugin2.liveconnect.JavaClass`: the method by its name, else by the name in lower case
  (`NoSuchMethodException: <name> in class: <class>`); among those, the ones with as many parameters as
  arguments, then the least total conversion cost (`IllegalArgumentException: No method found matching name
  <first method's name> and arguments [<argument classes>]`).
- `sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo$DefaultConversionDelegate`: each argument's cost
  and conversion. It is an applet's one conversion delegate; no ADL class registers another.

The equivalence evidence is the plug-in itself. `oracle/liveconnect-oracle.js` runs the plug-in's `JavaClass`
and delegate on Java 8 against a probe class, `portoracle.LiveConnectProbe`, with one method per parameter
shape the page applets have, and one taking `Boolean`, the box, which the port models although no page applet
has it. The golden, `oracle/golden/liveconnect.json`, holds 158 calls in 10 scenarios, recorded twice byte for
byte. `test/liveconnect.test.ts` replays it on a mirror of the probe, and the 38 plants in
`oracle/plants/liveconnect.json` are all caught. The gate's coverage includes `web/host/liveconnect.ts`, at
100% (since #70).

What the golden shows, for the types ADL's applets have (all of their parameters are `String`, `boolean` or
`File`), and for the box:

- **To `String`.** A string is kept as it is, and a Boolean becomes `"true"` or `"false"`. A number becomes
  `NumberFormat.getNumberInstance().parse(n.toString()).toString()`, as follows:
  - an integer up to 2^53 becomes its digits, so 85.0 is `"85"`;
  - -0 becomes `"-0.0"`;
  - NaN, Infinity and -Infinity become `"NaN"`, `"Infinity"` and `"-Infinity"`.

  A page object becomes the page's `String(value)`, and null stays null.
- **To `boolean`.** A Boolean is kept as it is. A number is false for 0, -0 and NaN. A string is false only
  when empty, so `"false"` is **true**: `ContentPackageInstructions.htm`'s End Test button passes `'true'`,
  which comes through, and the same path would make `'false'` true. null and page objects fit no `boolean`
  parameter: "No method found".
- **To `Boolean`, the box.** As to `boolean`, except that null fits and stays null.
- **To `File`.** Only null fits. The one `File` parameter is `ContentPackageDriver.deleteDir`, which no page
  calls.
- **Results.** A String comes back as a string or null, a boolean as a boolean, and void as `undefined`.

Refused rather than guessed (an error naming `web/host/liveconnect.ts`):

- Every other parameter or result type. In the table that is two array results no page calls:
  `LMSTestApplet.getPackageArray` and `SCORTEDriver.getParameterInfo`.
- A number whose text needs Java 8's `Double.toString`: one that is not an integer, or one beyond 2^53.
  Java 8's digits are not always the shortest; the golden shows 2e23 as `"1.9999999999999998E23"` and 2^62 as
  `"4611686018427387900"`.
- Two methods at the same least cost. The plug-in's message lists them in reflection's order, which was not
  recorded, and no page applet has two methods of one name (the generator fails on two names that differ only
  in case).

The number text reads the default locale: under de_DE, "85.5" would come back as "855". The host's machine is
en_US, as the oracle pins it.

**Open: the browser's side.** Which Java value the browser hands over for each JavaScript value is not in the
plug-in's Java code. `fromJs` assumes the following: a string becomes a String; a boolean a Boolean; an
integer in int's range other than -0 an Integer, any other number a Double; null and undefined become null;
an object or function becomes a page object. These cases remain to be recorded:

1. `undefined` into a `String` parameter. `API_13.js` passes it when a SCO calls `Initialize()` with no
   argument; the assumption is null.
2. `undefined` into a `boolean` parameter; the assumption is null, which fits no method.
3. -0 into a `String` parameter; the assumption is a Double, giving `"-0.0"`.
4. Whether an integer arrives as an Integer or a Double. This shows only in a "No method found" message's
   class names.
5. A JavaScript object or array into a `String` parameter; the assumption is `String(value)`.
6. What the page sees of a Java exception: the plug-in's own (no method, wrong count) and one the method
   throws. The assumption is an `Error` with `Throwable.toString()`'s text; the port's own exception passes
   as it is.

The reference for these is the original in Edge IE mode with the Java 8 plug-in (design section 5.4,
item 3). The plug-in is installed on the recording machine (JRE 8u491's `jp2iexp.dll` is registered for IE),
so no installer is needed. It does need Edge's IE mode and Java's exception site list set up, which waits
for the owner's OK (HANDOFF.md).

### D7. JSObject is the real page.

`JSObject.getWindow(applet)` answers a `JSObject` over the window of the document holding the applet's
element. `call`, `eval`, `getMember`, `setMember`, `removeMember`, `getSlot` and `setSlot` act on that
window with D6's conversions in the other direction (a Java `String` becomes a JavaScript string, a Java
`null` becomes `null`, a page object comes back as a `JSObject`).

### D8. The machine: a virtual disk, a virtual environment, downloads. FOR REVIEW

- **Disk**: `setHostFileSystem` gets an in-memory disk with Windows paths (`C:\...`), kept in IndexedDB so
  that logs and saved SCO lists survive a reload. It starts with the files the installer would have put on
  disk that the applets read (`SCORM4ED_TS10ST_HOME` holds the suite folder: the XSL and CSS that
  `LogFileGenerator.copyRequiredFiles` copies, from the built site).
- **Environment**: `setHostExec` answers `cmd.exe /c echo %SCORM4ED_TS10ST_HOME%` with
  `C:\ADL\SCORM_2004_4th_Ed_TS_V1.0_ST` and any other `%NAME%` with `%NAME%` unchanged, as `cmd` echoes a
  variable that is not set (the folder under the readme's recommended root, `C:\ADL`; CTS_Readme/installInstructions.html), and `os.name` is `Windows XP` (the readme supports Windows XP SP3 and Vista SP1).
- **The machine's other properties** (web/host/jvm.ts `HOST_PROPERTIES`, decided 2026-12-08 without asking,
  for review): `sun.os.patch.level` is `Service Pack 3` and `java.version` is `1.6.0_07`, the newest machine
  the readme supports (Java 5.0 u10+ or Java 6 u1-7) and the port's reference profile (Java 6). The log's
  environment lines then read "Operating  System: Windows XP - SP 3" and "Java Run-Time Environment:
  1.6.0_07", both as supported (SupportVerifier, LogManagerInterfaceApplet.writeEnvInfo; test/page-host-
  jvm.test.ts). `user.dir` is the suite's home. `swing.systemlaf` is unset, so the system look is the Windows
  one, which the port accepts and draws nothing for.
- **Leaving the browser**: a file the applet writes, and a log the user saves, can be downloaded. The worker
  also serves the disk under `<site>/disk/C/...`, so the log folders' HTML opens in the browser as it opened
  from the disk.
- **Swing dialogs**: `LogManagerInterfaceApplet.saveLog` opens a `JFileChooser` save dialog
  (`UIManager.setLookAndFeel` first). That dialog is the JRE's, not ADL's, so it is a host divergence (H2):
  `showSaveDialog` answers APPROVE with the suggested name and the file is downloaded under that name.
  The contract (src/java/swing.ts `setHostSaveDialog`, #67): the host decides the option and, for an
  approve, the folder and a plain file name; the port applies them as Swing's approve does. The page host
  approves the offered name in `C:\Downloads` on the disk, and a file closed in that folder is handed to the
  browser as a download (web/host/jvm.ts, #68). An offered name that is not a plain file name (the empty one
  `saveLogContentIE` makes of null) is cancelled, as Swing's approve does nothing without a name. ADL appends
  ".htm" itself, so Log.htm's `TestLog_<m>_<d>_<h><mm>` arrives as `TestLog_<m>_<d>_<h><mm>.htm`.

**Built (#72, 2026-12-08): the disk kept in IndexedDB.** Seeded with the suite's own files since #73.

- **Seeded (#73)**: the disk starts with the files the ported applets read from the suite's home, as the
  installer left them (web/host/jvm.ts `SEEDED`). Today these are the 6 files of `TestSuite\images` and
  the 2 of `TestSuite\xsl` that `LogFileGenerator.copyRequiredFiles` copies into each new log folder's
  `util` folder.
  - Each file is fetched from the built site at the JVM's start and put under
    `C:\ADL\SCORM_2004_4th_Ed_TS_V1.0_ST` the quiet way restore puts files.
  - Seeded files are not kept in IndexedDB, since they are the site's, and never replace a path the JVM
    wrote first.
  - A file the site will not give is reported on the console and left out. The applet then finds it
    missing, as on a damaged install: ADL's code makes the log folder without `util`.
  - `jvm.restored` covers the seeding.

  The checks:
  - test/disk-seed.test.ts:
    - the list is the installer's own folder listing;
    - the seeded bytes are the installer's;
    - ADL's `LogFileGenerator.getLogName("SCO", "sco", true)` on the seeded disk leaves the 8 files in
      the new log folder's `util` folder, and on an unseeded disk leaves no `util` folder.
  - web/verify/disk-store-e2e.ts:
    - in the browser, the JVM's copy is the file the site serves;
    - with no page open, a seeded file's disk URL is a 404;
    - seen red with seeding removed from the built bundle.

- **Written through** (web/host/jvm.ts `HostDisk`, web/host/disk-store.ts): the JVM's disk stays in memory,
  and each change is saved to IndexedDB (database `scorm2004-port-disk`, store `entries`, one record per
  path, keyed by the path in capitals). The changes saved are a folder made, a file closed after writing
  (`createNew` and `openForAppend` write through `openForWrite` and `close`), and a file deleted. They
  are saved in order, each in its own transaction, with each path spelled as on disk (the drive letter in
  capitals). A file in `C:\Downloads` is not kept: it was handed to the browser.
- **Restored**: a new JVM reads the store and puts its records on its disk quietly, so nothing is saved
  again and nothing is downloaded. Folders go first, shortest path first, so each keeps its spelling. A
  path the JVM already changed or opened for writing before the read finished is left as the JVM has it.
  `jvm.restored` resolves when that is done; a page answers the worker's disk reads, and completes the
  stage frame's navigation (D9), only after it.
- **The worker** serves `<site>/disk/...` from the session's pages first. A page with a JVM that does not
  have the file is final (404): a file just deleted may still be in the store. With no page that has a JVM,
  or none answering within 5 s, the worker reads IndexedDB itself, so a disk URL opens with no ADL page
  open. The worker's copy of the schema and of `diskPathOf` is required to match web/host's
  (test/disk-store.test.ts).
- **The checks**: test/disk-store.test.ts covers, with a stand-in store:
  - the changes saved, in order;
  - recasing;
  - downloads not kept;
  - a quiet restore;
  - what the JVM wrote first winning;
  - a record the disk will not take;
  - a store that cannot be read.

  web/verify/disk-store-e2e.ts (`npm run verify:disk-store`, in CI) covers, in headless Chrome:
  - a picked SCO comes back after the session's window is reloaded, and the worker serves it;
  - no download begins again;
  - with no ADL page open, the worker serves the SCO from IndexedDB;
  - a file never written is a 404.

  It was seen red twice. With restore removed from the built bundle, both reload assertions fail, and the
  worker answers 404 because the live JVM says the file is absent. With the worker's IndexedDB read
  removed, the no-page route fails.
- **One disk for every session** of the browser (H12).

### D9. The SCO under test is the file the tester picks, served from the disk. FOR REVIEW

`SCORTEInstructions.htm`'s `<input type="file">` reports `C:\fakepath\<name>` today, and the page and its
log keep that text: it is what today's browser gives ADL's unchanged page. The host keeps the picked file
on the disk at `C:\fakepath\<name>` and the worker serves it.

`SCOWrapper.htm` then asks for `file://C:/fakepath\<name>`, which the browser refuses, leaving the stage
frame blank. The host completes that navigation: in SCOWrapper's window, after `launchSCO()` has run, a
stage frame still at `about:blank` while `top.opener.scoToTest` names a file on the disk is sent to that
file's `<site>/disk/...` URL. That is the browser's half of `file:` support, done by the host.

A SCO made of more than one file needs its folder: a page of the port's own (`sco-folders.html`) puts a
folder on the disk, and a picked file found in a folder already there is served from
that folder, so its relative links resolve. That control is on the port's page, not ADL's.

**Built (#74, 2026-12-08): SCOs of more than one file.**

- **Where the folder control is**: a page of the port's own, `<site>/sco-folders.html`
  (web/sco-folders.ts, bundled into `port/sco-folders.js`). It is not on the root page, because that page
  goes straight on to `TestSuite/main.htm` as the installer's shortcut did, so a control there would never
  stay on screen; for the same reason the root page carries no link to it. A tester reaches it by its URL,
  given in the repo's README. No ADL page is changed.
- **Its link on to the suite goes through the root page** (`./`), the only page that registers the worker.
  A link straight to `TestSuite/main.htm` would leave a tester who opened the folders page first with the
  suite's pages and no page host.
- **Giving it a folder**: the tester chooses the SCO's folder (an `<input type="file" webkitdirectory>`).
  The page refuses the whole folder, writing nothing, if any path cannot be a Windows path. Otherwise it
  writes each folder and file to the kept disk (D8) at `C:\SCOs\<folder>\...`.
  - It says "Put N files on the disk at C:\SCOs\<folder>.", or how many changes were not kept.
  - It lists the folders under `C:\SCOs` with their file counts.
  - It posts news on the `scorm2004-port-disk` BroadcastChannel. The page has no JVM; each open session's
    JVM reads the kept disk again on that news (`jvm.refresh`), so a folder given while a test is open
    is served without a reload.
- **Serving from the folder** (`jvm.servedPathOf`): the tester picks the SCO's launch file in ADL's own
  input as before, and it goes on the disk at `C:\fakepath\<name>`. When exactly one file under
  `C:\SCOs` has the same name (in any case) and the same bytes, the stage frame is sent to that file's
  disk URL, and the SCO's relative links resolve to its neighbours. With no such file, or with more than
  one (which folder the tester meant cannot be told), the picked copy at `C:\fakepath` is served, as for
  a one-file SCO. `scoToTest` and ADL's log keep `C:\fakepath\<name>`.
- **The checks**:
  - test/sco-folders.test.ts covers:
    - the plan, folders first;
    - the refusals;
    - the folder list;
    - the refresh on news;
    - the match: one, none, other bytes, two folders.
  - web/verify/sco-folder-e2e.ts (`npm run verify:sco-folder`, in CI):
    - with a session open, the folders page is given a three-file SCO's folder, named "multi file sco" so
      the URL needs escapes;
    - the session's JVM gets the files from the news;
    - the SCO's launch file, picked in ADL's input, runs from `<site>/disk/C/SCOs/multi%20file%20sco/index.htm`;
    - its style sheet and its script load by relative links, and its calls get the driver's answers;
    - in a fresh browser context, the folders page is the first page opened: the folder is given, its link
      on to the suite is followed, and the SCO is launched the same way.
  - Seen red with `servedPathOf` always answering the picked path (the stage loads `C:\fakepath`'s copy,
    whose script is a 404, so the SCO makes no calls), and with the JVM not listening for the news (the
    session never gets the files), and with the folders page linking straight to `TestSuite/main.htm` (the
    fresh context's suite pages get no worker).
- **Not built**: removing a folder from the disk (giving the same folder again replaces its files, but a
  file deleted from the folder stays on the disk).

**Built (#71, 2026-12-08), for one-file SCOs only:**

- **Picking** (web/host/page.ts): a `change` on any `<input type="file">` of a page (listened for on the
  document, as ADL's `buildList` and `saveTheList` replace the input with `innerHTML`) reads each picked file
  and puts it on the JVM's disk at `C:\fakepath\<name>` (`PICKED`, `placeFile`), making the folder. Reading
  takes the browser a moment; the page's count of reads not yet on the disk is
  `window.__scorm2004PortPicks.pending`. A tester who clicks Add and Begin Test within that moment would
  launch before the file is there, and the stage frame would stay blank; a person's clicks are slower than
  the read of a SCO's page, but this race is not closed.
- **Serving** (web/sw.ts): a request under `<site>/disk/` asks each ADL page of the session the worker
  controls, each on its own `MessageChannel`, for the file; a page answers from its session's JVM (`serveDisk`),
  found or not, and the first file found is served with a content type from its extension. Nothing found, or
  no answer within 5 s, is a 404. The path is `disk/<drive>/<each name, percent-encoded>`
  (`diskSitePath`, `diskPathOf`), so a name with a space, `#` or `%` round-trips and a relative link resolves
  to its neighbour; `.`, `..`, an empty name and a backslash in a name name nothing. Names match without
  regard to case, as the disk does.
- **The stage frame** (web/host/page.ts, H3): as above. Nothing is done when `scoToTest` is empty (ADL's own
  alert "There is no SCO selected to test" stands), names no file on the disk, or the frame has left
  `about:blank`.
- **The disk is kept** in IndexedDB since #72 (D8): a picked file outlives a reload of the session's first
  window.

**The check** (web/verify/sco-launch-e2e.ts, `npm run verify:sco-launch`, in CI): on the built site in
headless Chrome, the instructions are filled in, a test SCO written for the check
(web/verify/fixtures/one-file-sco.htm, copied as `test sco #1 100%.htm`) is picked in the page's own input
as a person picks it, Add, the two Continues, and Begin Test clicked with a user gesture. The port's
SCORTEDriver opens `SCOWrapper.htm`; its stage frame loads `<site>/disk/C/fakepath/test%20sco%20%231%20100%25.htm`;
and the SCO's own calls get `Initialize("")` "true" with error 0, `cmi.learner_id` the value step 3 gave,
`cmi.completion_status` "unknown", and `SetValue`/`Commit` "true". It also requires that a `SCOWrapper.htm`
whose `scoToTest` names a missing file, or is empty, keeps a blank stage (the empty one with ADL's alert), and
that a disk URL for a missing file is a 404. With the host's redirect removed from the built `host.js`, the
check fails on the launch route, with the stage frame at `about:blank` (seen 2026-12-08). This is D9's check
against what D9 says, not section 4's item 4, which compares with a recording of the original.

**The popup blocker**: `SCOWrapper.htm` is opened by `window.open` in `SCORTEInstructions.htm`'s `launchSCO`,
which the port's driver reaches from the Begin Test click through LiveConnect, synchronously: the window is
open when the click returns (the check requires that), so it is inside the click's user activation however
slow the machine, and Chrome lets it through. The same click made without a gesture, after the activation of
the earlier clicks has run out, is blocked (the check's second session requires that). So a person's click
launches the SCO; a script that clicks Begin Test does not.

**Not built, and reachable by a tester:**

- A `.txt` list of SCOs (`buildList` calls `loadTheList`, which calls `API_1484_11.doFileInput` on it): a
  picked list is put on the disk at `C:\fakepath\<name>.txt`, where the driver's `File` read should find it
  (not yet checked in a browser), but the paths it names (`C:\Courses\...`) are not on the disk, so those
  SCOs would not load.
- Save list (`saveTheList`, `doFileOutput`) writes the `.txt` to `C:\fakepath\` on the disk; only a file
  closed in `C:\Downloads` is handed to the browser (D8), so the tester gets no file.
- A SCO typed in as an `http://` address (from reading the code, not checked in a browser): today's browser
  takes `SCOWrapper.htm`'s Netscape branch, which sends the stage frame to `"file://" + ` the address, and the
  browser refuses it. The address names no file on the disk, so the host does not redirect and the stage
  stays blank. That is ADL's own branch doing what it did in a Netscape browser, kept as it is.

### D10. Dialogs stay the original's.

ADL's pages call `alert()` and `confirm()` (BrowserDetect.js, SCORTEInstructions.htm, the three `*_UI.htm`
pages). They run unchanged (D1). The global rule against `alert()`/`confirm()` governs code Actyra writes; the
host adds no dialog of its own.

ADL's Java code also shows Swing message boxes (org.adl.util.MessageBox, through
`JOptionPane.showMessageDialog`). Those are the JRE's windows, so the host draws them (H6): a box over the
JVM's page with the title, the kind (Error, Information, Warning, Question), the message and OK, built as
DOM elements (no `alert()`). The applet does not wait for OK. A severe box then calls `System.exit`, which
ends the JVM (H7). No page path reaches a message box today (SupportVerifier.verifyEnvironmentVariable,
the one ported caller, is not called from an applet); LmsLogger and LMSTestApplet will. A confirm dialog
(LMSTestCaseInterface.askAboutSequencingStuff, translated in #69) also needs the answer back, which this
box cannot give: H8, open.

### D11. The log view: the worker runs a log's stylesheet (#85).

Every log the suite writes (DetailedLogWriter, SummaryLogWriter, the LMS writers) starts with
`<?xml-stylesheet type="text/xsl" href="util/LogMessageTranslater{Detailed,Summary}.xsl"?>`, and
LogFileGenerator.copyRequiredFiles copies `TestSuite\xsl` and `TestSuite\images` into the log folder's `util\`.
IE ran the stylesheet (MSXML) and showed the HTML it makes. Current Chrome has no XSLT: on 2026-12-08, headless
Chrome 158.0.8127.88 showed a log, served as `text/xml` with its stylesheet beside it, as the raw tree under
"This document cannot be formatted as intended. It uses XSLT, which the browser does not support.", with
`typeof XSLTProcessor === "undefined"`.

So the worker does it. For a disk `.xml` file it calls `web/log-view` (bundled as `port/log-view.js`, loaded with
`importScripts`). That parses the file, reads the stylesheet its xml-stylesheet instruction names from the disk
(the `util\` copy beside the log, as IE read it), runs it, and the worker answers `text/html`. The engine
implements XSLT 1.0 and XPath only as far as the two stylesheets use them (a test pins their constructs, parsed,
and another shows everything else is refused). The worker serves the file as it is, which Chrome shows as XML or
as its XML error, when:
- the bytes are not valid in their encoding, or the file is not well-formed. The encoding is detected as XML 1.0
  Appendix F does: a UTF-16 byte order mark (the writers' `OutputStreamWriter(.., "UTF-16")` writes FE FF and
  big-endian units, as the port's `src/java/io.ts` does), a UTF-8 one, or none, which is UTF-8; a declared
  encoding must agree. The not-well-formed case covers a log still being written, which has no end tag yet, and
  the four logs in the recorded runs that the original wrote with an unescaped `&` or with markup after the root
  element. IE showed an error for those too.
- it names no stylesheet on the disk;
- the stylesheet uses anything else.

The tests' own pages reach a log through a `file:` URL (#86). HTMLMessageFormatter's `ahrefElement`,
`<a href="file:///p1" target="_blank">`, with p1 the log's drive path and its `\` written as `/`, is how Log.htm's
log links to the SCO, MD, CP, Manifest and LMS test logs (message types 17, 18, 19, 20 and 24; each link's text names its log so); Log.htm puts it in the
log with `insertAdjacentHTML`. A page served over http may not open a `file:` URL. The host script's click
listener in each page (`web/host/page.ts`), for a first-button click on such a link that no page handler has
cancelled, cancels it and opens the file's disk URL (`diskSitePath`) in the link's target. The click's user
gesture carries the new window past the popup blocker. Decisions:
- **The link is left as it is.** The host does not rewrite the href: Log.htm's `saveLog` writes the log from
  `#logText`'s `innerHTML`, which must stay the original's.
- **The href is read as written, not parsed as a URL.** A log's name can hold a test's resource ID
  (LogFileGenerator.getLogName uses it when the file name is changed by URL-encoding), and a `#` or `%` there is
  part of the name. What IE did with a `#` in a `file:` link was not checked.
- **Only drive paths.** A `file:` URL with no drive letter (`file://server/share/...`), and every other link, are
  left to the browser.
- **The LMS test's `viewLog`** (`window.open(lmsApplet.viewLog())`, "file:///" plus the path) waits for
  LMSTestApplet (H8): nothing calls it yet, so no route can be driven.

Proof:
- **Oracles.** Two processors, each given every log as the writers' UTF-16 bytes (`scripts/log-view-golden.ts`,
  `oracle/golden/log-view.json`), over the 180 finished logs the recorded runs of the original wrote plus
  `oracle/log-view-cases.ts`, which reaches every branch of both stylesheets:
  - **MSXML 3.0, the reference**: what IE's XML viewer ran, through COM (`oracle/log-view-msxml.ps1`:
    `Msxml2.DOMDocument.3.0`, async off, the parser's defaults, `transformNode` with the `util\` stylesheet
    beside the log). MSXML 6.0 is run too and recorded per case; it differs from 3.0 on 15 logs, all 15 the same
    once white space is collapsed (the first: `<td>\r\n</td>` against `<td></td>`), which renders the same.
  - **XSLTC**, the JDK's own, named explicitly (with ADL's class path, services would find saxon8.jar's
    XSLT 2.0): a second processor.

  MSXML 3.0 and XSLTC refuse the same four logs.
- **Node test** (`test/log-view.test.ts`). Every log MSXML renders, the port renders the same, compared after
  normalizing what renders the same (references decoded, white space collapsed). Every log it refuses, the port
  refuses. Against XSLTC the same, with its %-escaped control characters in `href` and `src` put back. The
  writers' bytes, UTF-16 little-endian, and UTF-8 with or without a byte order mark render one page. 58 plants,
  all caught; 2 equivalent, with reasons.
- **Real build** (`web/verify/log-view-e2e.ts`, headless Chrome). A recorded run's summary and detailed logs, put
  on the disk as the writers' UTF-16 bytes with `util\` copied from the JVM's seeded files, render with the same
  DOM as MSXML 3.0's output parsed by Chrome, and the detailed log's icons load. The summary's link opens the
  detailed log. A log still being written stays XML. With no ADL page open, the kept disk answers both files.
  Seen red with the engine not loaded, with literal attributes dropped, and with the UTF-16 byte order mark not
  read.
- **The route from the test's own page** (`web/verify/sco-launch-e2e.ts`, section 6, #86). After a real SCO run
  (the picked SCO launched and answered by the port's driver), Complete Test runs ADL's `endTest`, and the port's
  LogFileGenerator and writers write the logs. The log's "Click here to view detailed SCO test log", clicked
  with real mouse events, opens a window at the log's disk URL: `text/html`, no XSLT banner, this run's product
  name, its icons loaded. The log's HTML still holds the `file:///` link afterwards. A `file:///` link to a file
  not on the disk, with `#`, `%` and a space in its name, opens that name's disk URL, a 404. A click on an
  ordinary link reaches the window uncancelled. The page from a fresh run is not compared with MSXML (its
  timestamps are in no golden, and CI has no MSXML); the recorded logs above are. Seen red with the listener
  not added, every link click cancelled, the href parsed as a URL, the href rewritten in the page, and the window
  opened in the frame, not the link's target.

Where MSXML and XSLTC differ, checked on 2026-12-08 through COM (msxml3.dll and msxml6.dll, the same output), and
what the port does:
- **URI attributes.** Both %-escape non-ASCII characters in `href` and `src` as UTF-8 (`caf%C3%A9`); the port
  does too. XSLTC also escapes control characters (XSLT 1.0 section 16.2 says "should"), which turns the newline
  starting the stylesheets' link href (`"\n    ./"` and the file name) into `%0A`, so the summary log's
  "Click here to view detailed ... log" names no file. MSXML keeps the newline, and spaces, as they are; so does
  the port, and the link opens the detailed log.
- **Source white space.** MSXML loads with `preserveWhiteSpace` false (its default, read through COM).
  White-space-only text in a log never reaches the output: the only `apply-templates` without a select is at the
  root, whose children are the instruction and the element.
- **Encoding.** MSXML refuses a log of cp1252 bytes with no declaration ("An invalid character was found in text
  content"); the port refuses it too. The suite never writes one: its writers write UTF-16.
- **Output bytes.** XSLTC indents and writes entity names (`&reg;`); MSXML writes CRLF between elements. The port
  writes neither, and the pages are compared as rendered. `xsl:output encoding="UTF-16"` is not followed: the
  worker sends UTF-8 and says so in the content type. With no `<head>` in the result, html output adds no meta
  tag on any side.

## 3. Proof

1. **Spike (first)**: D3 to D5 in headless Chrome on the built site, using `web/verify/site-e2e.ts`'s
   exact-case server:
   - the worker inserts the tag;
   - Log.htm's `logInterface` binds to a JVM on the top window, and SCORTEInstructions.htm's
     `NNAPIImplementation` binds to `SCORTEDriver` in the same realm;
   - `beginTest()`'s `window.setTimeout("API_1484_11.setIsBrowserNetscape(Netscape)", 20)` reaches the
     port's `SCORTEDriver.setIsBrowserNetscape` with the page's boolean.

   The spike stubs what is not yet ported (the log applet) and says so.

   **Result (2026-12-08): passed.** `web/verify/host-spike-e2e.ts` (`npm run verify:host-spike`, in CI) runs
   it twice: as today's Chrome, which BrowserDetect.js takes for no browser it knows (`Netscape` false), and
   with a Netscape 8 user agent (`Netscape` true), so the boolean the port receives is shown to be the page's
   and not the field's default. Planted faults, each seen red, then restored:
   - the worker inserts no tag: no JVM, the Continue button is never enabled;
   - `setIsBrowserNetscape` left off the element: the element lacks it, and the port keeps `false` under
     Netscape;
   - a JVM per window: the top window's JVM holds only the driver, the log applet is in another realm;
   - the fallback not hidden: the two "This browser does not have a Java Plug-in" texts show.

   D5's two waits cannot be forced on `SCORTEMain.htm`: its log frame binds before the frameset's `onload`
   loads the instructions frame, and a page's applets are bound when the parser yields, which for a page this
   small is after it is parsed. Both plants passed the browser check. They are proven on the JVM instead
   (`test/page-host-jvm.test.ts`), where the order is forced: without the `logInterface` wait the driver's
   `start()` spins forever (the test is killed); without the parse wait both tests fail.

   Not yet the full host: the disk is in memory only, with the suite's home as the working directory.
   Arguments and results passed unconverted until #70, which put D6's conversions in; with the element's
   methods withheld, the check fails (`api.getAppletInfo is not a function`, checked by hand in #70). The spike's log
   applet stand-in, which answered empty strings, was replaced by the port's LogManagerInterfaceApplet in
   #68, and the check now also asserts the log's titles and a save reaching the browser as a download.
2. **End to end, SCO test**: a scripted tester runs a test SCO through the live site, and every log line
   the page shows, the Summary and Detailed logs on the disk, and the API results the SCO sees are compared
   with a recording of the original running in Edge IE mode with the Java 8 plug-in (design section 5.4,
   item 3; `re/live/`).
3. **Planted differences**: each check is seen red with a planted change in the host (a wrong conversion, a
   second JVM, `start()` before `logInterface`).

## 4. Order

1. Spike (this note's section 3.1).
2. `SupportVerifier` and `LogManagerInterfaceApplet` (the log window, now in test:sco and test:cp after #62),
   with oracle goldens and plants as before. Done: #66 and #67 (the classes), #68 (the page host makes the
   real log applet; the message box, exit and save seams; the machine's properties; a check that the host
   imports every translated applet a page names).
3. The host: worker, JVM, binding, conversions, JSObject, disk, environment, downloads. Done so far: the
   conversions (D6, #70), the picked SCO served from the disk and run (D9: one file in #71, a folder in #74),
   and the disk kept in IndexedDB and seeded with the suite's own files (D8, #72 and #73). Left: D6's six
   browser-side cases (waiting on the IE-mode recording).
4. The SCO end-to-end check against the original.
5. ADL's JavaScript translated (D2), with the `node:vm` oracle. Done so far: the oracle and the three shared
   scripts (#75), API_13.js (#76), the first four
   pages (#77), the three data-entry pages (#78), Log.htm (#79), SCORTEInstructions.htm (#80): every unit of
   the ledger's `test:sco`; main.htm and LogEditor.htm (#82), which a SCO run reaches but the ledger tags with
   no test.
6. Content Package, then LMS, on the same host.

## 5. Divergences the host introduces (kept in this list)

| Id | What | Why |
|---|---|---|
| H1 | The JVM lives as long as the top-level page that made it | A browser realm ends when its page does; the plug-in's JVM did not |
| H2 | `JFileChooser.showSaveDialog` answers APPROVE with the suggested file, which is downloaded | The JRE's Swing dialog is not ADL's UI and has no browser equivalent |
| H3 | A `file:` navigation the browser refuses is completed by the host from the disk (D9, D11): `SCOWrapper.htm`'s stage frame, sent to the picked file's `<site>/disk/...` URL; and a click on a `file:///` link to a drive path (Log.htm's links to the logs, #86), opened at the file's disk URL in the link's target, the link itself unchanged | Pages served over http may not load `file:` URLs |
| H4 | One `<script>` tag in each delivered page (D3); two in a window's page (the bundle, then the host script) | The only way to give an unchanged page its applets before its scripts run |
| H5 | A bound applet element gets an inline `display`, `width` and `height`, and its document an adopted style sheet hiding the element's children | The plug-in drew a 0 by 0 applet and no fallback; a browser without it draws the fallback text |
| H6 | A Swing message box is a box the host draws over the JVM's page, and the applet carries on without waiting for OK (D10) | The JRE's window has no browser equivalent, and the port's thread cannot block in a page |
| H7 | `System.exit` stops and destroys the JVM's applets and refuses any later one; the pages stay open | The plug-in's JVM ended with the browser's Java; a page cannot end its own browser |
| H8 | OPEN (2026-12-08): a Swing confirm dialog (`JOptionPane.showConfirmDialog`, LMSTestCaseInterface.askAboutSequencingStuff) needs the person's answer before the call returns. H6's box returns at once, which is right only for a method that returns nothing; `window.confirm()` blocks but is ruled out for code Actyra writes. The page host installs no confirm dialog yet, so the call is refused. Candidates, to decide when LMSTestApplet is ported: run the JVM's calls off the page's thread and block it on the answer (a worker waiting with Atomics.wait, which needs cross-origin isolation; the service worker could add the COOP and COEP headers GitHub Pages does not send), or make the calls that can reach a dialog resumable | The JRE's modal box blocks the applet's thread; a page's script cannot block for a person without `alert`-family dialogs |
| H9 | An applet element answers only its class's own public methods (and those of ADL superclasses), each by its exact Java name. The plug-in also found a method named in any other case (`GETPATH` for `getPath`) and offered every public method inherited from `java.applet.Applet` and up (`sun.plugin.javascript.ReflectUtil.getJScriptMethods`). No page of the suite does either: `port/scripts/survey-h9.mjs` (run from port/, after `npm run build:web`) found no call in another case of the table's 98 names, and no call of the 216 inherited names on an applet (`toString` and `removeAll` appear, on an array, a frame and a returned string). The SCO under test does not reach an element either: its API is `SCOWrapper.htm`'s `API_1484_11 = new APIObject2004()`, a JavaScript object in its own window whose methods are `API_13.js`'s functions, which call the element by exact name (and the same in `CP_SCOWrapper.htm`). The JVM's own `call` keeps the lower-case lookup | An element answers only the property names defined on it; a host object cannot be a Proxy that answers any name. The port's JDK classes do not have all of `Applet`'s and `Component`'s methods |
| H10 | The disk is one JVM's, in the memory of its session's first window (D8, D9). The worker asks every ADL page it controls for a `<site>/disk/...` file and serves the first found, so with two sessions open in one browser (two JVMs, two disks), a path both disks hold is served from whichever session answers first. Since #72 both disks are also kept in the one IndexedDB store (H12) | The plug-in's JVM had one disk, the machine's; a browser's sessions do not share memory, and the worker cannot tell which session a frame's request belongs to |
| H11 | A file served from the disk gets its content type from its extension (web/sw.ts `TYPES`; anything else `application/octet-stream`). Since #85 a `.xml` file whose stylesheet the log view runs is served as `text/html` instead (H13) | A `file:` URL had no server; the browser typed the file from its extension in the same way |
| H12 | Every session of a browser keeps its disk in the same IndexedDB store (D8, #72): a new session's JVM restores the files every earlier session kept, and the last write of a path wins. A page with a JVM that does not have a file answers 404 even when the store has it. Since #74 a live JVM also reads the store again whenever the SCO folders page posts news (D9), so it then takes every file other sessions kept by then, not only the new folder; a path this JVM itself wrote or opened is not replaced. A disk URL asked for while the open JVMs are still reading the store can be a 404; a SCO is launched only after its file is picked, by when the read has finished | The plug-in's JVMs all used the one machine's disk, which this is closer to than H10's separate disks; a page's JVM cannot read another window's memory |
| H13 | A log file of the disk is shown as the HTML the port's own XSLT makes of it with the stylesheet beside it (D11, #85), sent as UTF-8 `text/html`; the browser's address is still the `.xml` file's | IE ran the log's stylesheet itself; current Chrome has no XSLT |
