/**
 * The page host's script in each of ADL's pages (docs/design/page-host.md, D3 to D6), served as site/port/host.js
 * and put first in the page's <head> by the service worker (web/sw.ts). A classic script with no imports: it
 * runs before ADL's scripts and before the page's applet elements are parsed.
 *
 * It finds the session's JVM (web/host/jvm.ts): the one on the outermost same-origin top-level window along
 * this window's opener chain (the session's first window). If none is made yet, it has that window make it:
 * every applet of every frame and window then lives in that window's realm, as the plug-in's applets lived in
 * one JVM. A page with no JVM to reach (opened before the bundle was served) is left as it is: the page shows
 * as it does without Java.
 *
 * Each applet element (an <object> or <applet> naming a Java class, not inside another one) is bound once: the
 * JVM makes the applet and runs init() (and start() when it may), and the element gets the class's public
 * methods by their Java names (D6). A call goes to the JVM, which picks the method and converts the page's
 * arguments and the result as the plug-in did (web/host/liveconnect.ts). The plug-in also found a method named
 * in another case ("GETPATH" for getPath) and offered the methods the class inherits from the JDK: an element
 * answers neither (H9).
 */
(() => {
  interface PageJvm {
    createApplet(javaName: string, win: Window): object;
    methodNames(javaName: string): string[];
    call(applet: object, javaName: string, name: string, args: unknown[]): unknown;
    parsed(win: Window): void;
    leave(win: Window): void;
    placeFile(path: string, bytes: Uint8Array): void;
    readFile(path: string): Uint8Array | null;
    diskSitePath(path: string): string | null;
    serveDisk(sitePath: string): Uint8Array | null;
    readonly restored: Promise<void>;
    servedPathOf(picked: string): string | null;
  }
  type HostWindow = Window & { __scorm2004Jvm?: PageJvm; __scorm2004PortCreateJvm?: () => PageJvm };

  /** The JVM on the session's first window, made there if it is not yet; null when no window can make one. */
  function sessionJvm(): PageJvm | null {
    let withJvm: HostWindow | null = null;
    let withFactory: HostWindow | null = null;
    let t: HostWindow | null = window.top as HostWindow | null;
    for (let i = 0; t !== null && i < 100; i++) {
      try {
        if (t.__scorm2004Jvm !== undefined) withJvm = t;
        if (typeof t.__scorm2004PortCreateJvm === "function") withFactory = t;
        const o = t.opener as HostWindow | null;
        t = o === null ? null : (o.top as HostWindow | null);
      } catch {
        break; // another origin: the session's windows end here
      }
    }
    if (withJvm !== null) return withJvm.__scorm2004Jvm!;
    if (withFactory === null) return null;
    withFactory.__scorm2004Jvm = withFactory.__scorm2004PortCreateJvm!();
    return withFactory.__scorm2004Jvm;
  }

  /** The Java binary name an applet element names, or null when it names none. */
  function appletClass(el: Element): string | null {
    const binary = (s: string): string => s.trim().replace(/\.class$/i, "").replace(/\//g, ".");
    const classid = el.getAttribute("classid");
    if (el.tagName === "OBJECT" && classid !== null && /^java:/i.test(classid)) return binary(classid.slice(5));
    if (el.tagName === "OBJECT" && (el.getAttribute("type") ?? "").toLowerCase() === "application/x-java-applet") {
      for (const p of Array.from(el.children)) {
        if (p.tagName === "PARAM" && (p.getAttribute("name") ?? "").toLowerCase() === "code") return binary(p.getAttribute("value") ?? "");
      }
    }
    if (el.tagName === "APPLET" && el.getAttribute("code") !== null) return binary(el.getAttribute("code")!);
    return null;
  }

  const bound = new WeakSet<Element>();
  const hidden = new Set<string>();
  let sheet: CSSStyleSheet | null = null;
  function hideFallback(selector: string): void {
    if (hidden.has(selector)) return;
    hidden.add(selector);
    if (sheet === null) {
      sheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    sheet.insertRule(`${selector} { display: none !important; }`, sheet.cssRules.length);
  }
  let jvm: PageJvm | null | undefined;

  function bind(el: Element): void {
    if (bound.has(el)) return;
    const javaName = appletClass(el);
    if (javaName === null) return;
    for (let a = el.parentElement; a !== null; a = a.parentElement) if (bound.has(a)) return; // an inner fallback
    if (jvm === undefined) jvm = sessionJvm();
    if (jvm === null) return;
    let applet: object;
    try {
      applet = jvm.createApplet(javaName, window);
    } catch (e) {
      // Not ported yet: the element is left as it is, and the page shows what it shows without Java.
      console.warn(`page host: ${javaName} not bound: ${String(e)}`);
      return;
    }
    bound.add(el);
    // The plug-in drew the applet in the element's own box (0 by 0 on every ADL page) and none of the element's
    // fallback content ("This browser does not have a Java Plug-in"): the host shows the same.
    // The element is sized as its attributes say; its children (the fallback, parsed after this runs) are hidden
    // by a rule of this document's own adopted style sheet, which adds no node to the page, for the elements that
    // name this class in the same attribute (only bound classes: an unported applet keeps its fallback).
    const html = el as HTMLElement;
    const px = (a: string): string => (/^\d+$/.test(el.getAttribute(a) ?? "") ? `${el.getAttribute(a)}px` : "auto");
    html.style.setProperty("display", "inline-block");
    html.style.setProperty("width", px("width"));
    html.style.setProperty("height", px("height"));
    const attr = el.getAttribute("classid") !== null ? "classid" : el.tagName === "APPLET" ? "code" : null;
    if (attr !== null) hideFallback(`${el.tagName.toLowerCase()}[${attr}="${el.getAttribute(attr)!.replace(/["\\]/g, "\\$&")}"] > *`);
    const pageJvm = jvm;
    for (const n of pageJvm.methodNames(javaName)) {
      Object.defineProperty(el, n, {
        configurable: true,
        value: (...args: unknown[]): unknown => pageJvm.call(applet, javaName, n, args),
      });
    }
  }

  function scan(root: ParentNode): void {
    for (const el of Array.from(root.querySelectorAll("object, applet"))) bind(el);
  }

  new MutationObserver((records) => {
    for (const r of records) {
      for (const n of Array.from(r.addedNodes)) {
        if (n.nodeType !== 1) continue;
        bind(n as Element);
        scan(n as Element);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", () => {
    scan(document);
    if (jvm) jvm.parsed(window);
  });
  window.addEventListener("pagehide", () => {
    if (jvm) jvm.leave(window);
  });

  /** The JVM this page uses: its applets' if it has any, else the session's (null when there is none). */
  function pageJvm(): PageJvm | null {
    if (jvm === undefined) jvm = sessionJvm();
    return jvm;
  }

  // The site's root path: this script is served from <root>port/host.js (web/sw.ts).
  const script = document.currentScript as HTMLScriptElement | null;
  const siteRoot = script === null ? null : new URL(script.src).pathname.replace(/port\/host\.js$/, "");

  // D9: a file the tester picks in any <input type="file"> of the page (ADL's pages make a new one with innerHTML
  // after each pick, so the listener is the document's) goes on the disk where today's browser says it is,
  // C:\fakepath\<name>. Reading a picked file takes the browser a moment: the page's count of reads not yet
  // on the disk is window.__scorm2004PortPicks.pending, which the checks wait on.
  const picks = { pending: 0, placed: [] as string[] };
  (window as unknown as { __scorm2004PortPicks: typeof picks }).__scorm2004PortPicks = picks;
  document.addEventListener(
    "change",
    (e) => {
      const input = e.target as HTMLInputElement | null;
      if (input === null || input.tagName !== "INPUT" || input.type !== "file" || input.files === null) return;
      const j = pageJvm();
      if (j === null) return;
      for (const file of Array.from(input.files)) {
        const path = "C:\\fakepath\\" + file.name;
        picks.pending++;
        file
          .arrayBuffer()
          .then((b) => {
            j.placeFile(path, new Uint8Array(b));
            picks.placed.push(path);
          })
          .catch((err: unknown) => console.warn(`page host: ${path} not put on the disk: ${String(err)}`))
          .finally(() => picks.pending--);
      }
    },
    true,
  );

  // D8, D9: the worker asks the session's pages for a file of the disk ("disk/..." under the site). A page answers
  // on the request's port: with a JVM, once the JVM's disk has its kept files back, found or not ("jvm": true,
  // and "not found" is final); with none, "jvm": false, and the worker reads the kept disk itself.
  const container = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  if (container !== undefined) {
    container.addEventListener("message", (e: MessageEvent) => {
      const d = e.data as { type?: string; sitePath?: string } | null;
      if (d === null || d.type !== "scorm2004-disk-read" || typeof d.sitePath !== "string" || e.ports.length === 0) return;
      const port = e.ports[0];
      const sitePath = d.sitePath;
      const j = pageJvm();
      if (j === null) {
        port.postMessage({ found: false, jvm: false });
        return;
      }
      void j.restored.then(() => {
        const bytes = j.serveDisk(sitePath);
        port.postMessage(bytes === null ? { found: false, jvm: true } : { found: true, jvm: true, bytes });
      });
    });
    container.startMessages();
  }

  // D11 (H13): the tests' own pages link to their logs with file: URLs. HTMLMessageFormatter's ahrefElement,
  // <a href="file:///p1" target="_blank">, with p1 the log's drive path and its "\" as "/" (the links to the SCO,
  // MD, CP, Manifest and LMS test logs), is put in Log.htm's log with insertAdjacentHTML. An http page may
  // not open a file: URL, so a click on such a link opens the file's disk URL in the link's target instead,
  // where the worker serves it (a log through the log view). The link itself is left as it is: Log.htm saves
  // its log from the log's innerHTML. The href is read as written, not parsed as a URL: a log's name can hold
  // a test's resource ID, and "#" or "%" there is part of the name. Nothing is done for a link to anything
  // else, a file: URL that names no drive path, a click a page's handler has already cancelled, or a button
  // other than the first; nor in a page with no JVM.
  document.addEventListener("click", (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || siteRoot === null) return;
    const target = e.target as Element | null;
    const a = target !== null && typeof target.closest === "function" ? target.closest("a[href]") : null;
    if (a === null) return;
    const m = /^file:\/\/\/([A-Za-z]:\/.*)$/i.exec(a.getAttribute("href") ?? "");
    if (m === null) return;
    const j = pageJvm();
    if (j === null) return;
    const sitePath = j.diskSitePath(m[1].replace(/\//g, "\\"));
    if (sitePath === null) return;
    e.preventDefault();
    window.open(siteRoot + sitePath, a.getAttribute("target") || "_self");
  });

  // D11 (H13): the same log's icons. HTMLMessageFormatter writes each message's as <img src="file:///p1" />, with
  // p1 the suite's folder and /TestSuite/images/<icon>.gif; an http page may not load it, and the browser shows
  // a broken image. When one fails, the page is given a style rule that shows the site's copy of that image in
  // its place. The markup is left as it is, as a link's is above: Log.htm saves its log from the log's innerHTML,
  // and a rule in the page's head is no part of that.
  const shownIcons = new Set<string>();
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target as Element | null;
      if (img === null || img.tagName !== "IMG" || siteRoot === null) return;
      const src = img.getAttribute("src") ?? "";
      const m = /^file:\/\/\/[A-Za-z]:\/.*\/(TestSuite\/images\/[^/]+)$/i.exec(src);
      if (m === null || shownIcons.has(src)) return;
      shownIcons.add(src);
      const style = document.createElement("style");
      style.textContent = `img[src=${JSON.stringify(src)}] { content: url(${JSON.stringify(siteRoot + m[1])}); }`;
      document.head.appendChild(style);
    },
    true,
  );

  // D9 (H3): SCOWrapper.htm's launchSCO() sends its stage frame to "file://" + the picked path, which a page
  // served over http may not load, so the frame stays blank. Once the page's onload has run launchSCO(), a stage
  // frame still at about:blank, while the opener's scoToTest names a file on the disk, is sent to that file's
  // disk URL, or to the one file of the SCO folders with its name and bytes (jvm.servedPathOf). Nothing is done
  // when scoToTest is empty (ADL alerts), names no file on the disk, or the frame has left about:blank (a
  // browser that loaded the file: URL itself).
  if (/\/TestSuite\/scoRTE\/SCOWrapper\.htm$/i.test(location.pathname)) {
    window.addEventListener("load", () =>
      setTimeout(() => {
        let picked: unknown;
        try {
          picked = (window.top?.opener as (Window & { scoToTest?: unknown }) | null)?.scoToTest;
        } catch {
          return; // an opener of another origin
        }
        if (typeof picked !== "string" || picked === "" || siteRoot === null) return;
        const root = siteRoot;
        const j = pageJvm();
        if (j === null) return;
        // The kept disk's files are back in the JVM first (D8): a SCO picked before a reload is still there.
        void j.restored.then(() => {
          const stage = (window as unknown as { frames: Record<string, Window | undefined> }).frames["stagearea"];
          if (stage === undefined || stage.location.href !== "about:blank") return;
          // A SCO of more than one file is served from its folder on the disk, so its relative links resolve.
          const served = j.servedPathOf(picked);
          if (served === null) return;
          const sitePath = j.diskSitePath(served);
          if (sitePath === null) return;
          stage.location.href = root + sitePath;
        });
      }, 0),
    );
  }
})();
