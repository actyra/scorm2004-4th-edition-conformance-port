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

The element's methods are the applet class's public methods. Each converts its JavaScript arguments to
the Java parameter types of the method's JVM descriptor (ledger `java:<class>#<name><descriptor>`), by the
Java Plug-in 2 LiveConnect rules, and converts the result back. Overloads are chosen as the plug-in chose
them: by argument count, then by conversion cost.

The conversions ADL's pages exercise are few: strings, JavaScript booleans to `boolean`, numbers to `int`,
and `null`/`undefined`. The equivalence reference is the original running in Edge IE mode with the Java 8
plug-in (design section 5.4, item 3), recorded once per conversion the pages make.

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

### D9. The SCO under test is the file the tester picks, served from the disk. FOR REVIEW

`SCORTEInstructions.htm`'s `<input type="file">` reports `C:\fakepath\<name>` today, and the page and its
log keep that text: it is what today's browser gives ADL's unchanged page. The host keeps the picked file
on the disk at `C:\fakepath\<name>` and the worker serves it.

`SCOWrapper.htm` then asks for `file://C:/fakepath\<name>`, which the browser refuses, leaving the stage
frame blank. The host completes that navigation: in SCOWrapper's window, after `launchSCO()` has run, a
stage frame still at `about:blank` while `top.opener.scoToTest` names a file on the disk is sent to that
file's `<site>/disk/...` URL. That is the browser's half of `file:` support, done by the host.

A SCO made of more than one file needs its folder: the port's root page offers a way to put a folder on the
disk, and a picked file found in a folder already there is served from that folder, so its relative links
resolve. That control is on the port's page, not ADL's.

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

   Not yet the full host: arguments and results pass unconverted (D6), with a Java `long` given as a
   number; the disk is in memory only, with the suite's home as the working directory. The spike's log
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
3. The host: worker, JVM, binding, conversions, JSObject, disk, environment, downloads.
4. The SCO end-to-end check against the original.
5. ADL's JavaScript translated (D2), with the `node:vm` oracle.
6. Content Package, then LMS, on the same host.

## 5. Divergences the host introduces (kept in this list)

| Id | What | Why |
|---|---|---|
| H1 | The JVM lives as long as the top-level page that made it | A browser realm ends when its page does; the plug-in's JVM did not |
| H2 | `JFileChooser.showSaveDialog` answers APPROVE with the suggested file, which is downloaded | The JRE's Swing dialog is not ADL's UI and has no browser equivalent |
| H3 | A `file:` navigation the browser refuses is completed by the host from the disk (D9) | Pages served over http may not load `file:` URLs |
| H4 | One `<script>` tag in each delivered page (D3); two in a window's page (the bundle, then the host script) | The only way to give an unchanged page its applets before its scripts run |
| H5 | A bound applet element gets an inline `display`, `width` and `height`, and its document an adopted style sheet hiding the element's children | The plug-in drew a 0 by 0 applet and no fallback; a browser without it draws the fallback text |
| H6 | A Swing message box is a box the host draws over the JVM's page, and the applet carries on without waiting for OK (D10) | The JRE's window has no browser equivalent, and the port's thread cannot block in a page |
| H7 | `System.exit` stops and destroys the JVM's applets and refuses any later one; the pages stay open | The plug-in's JVM ended with the browser's Java; a page cannot end its own browser |
| H8 | OPEN (2026-12-08): a Swing confirm dialog (`JOptionPane.showConfirmDialog`, LMSTestCaseInterface.askAboutSequencingStuff) needs the person's answer before the call returns. H6's box returns at once, which is right only for a method that returns nothing; `window.confirm()` blocks but is ruled out for code Actyra writes. The page host installs no confirm dialog yet, so the call is refused. Candidates, to decide when LMSTestApplet is ported: run the JVM's calls off the page's thread and block it on the answer (a worker waiting with Atomics.wait, which needs cross-origin isolation; the service worker could add the COOP and COEP headers GitHub Pages does not send), or make the calls that can reach a dialog resumable | The JRE's modal box blocks the applet's thread; a page's script cannot block for a person without `alert`-family dialogs |
