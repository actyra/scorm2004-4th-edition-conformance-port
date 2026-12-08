/**
 * The site's service worker (docs/design/page-host.md, D3), served as site/sw.js and registered by the site's
 * root page with the site as its scope. It serves every file as built. Into each HTML document it delivers
 * from TestSuite/, it puts the page host's script tags right after the page's first <head ...> tag, before ADL's
 * own scripts, and changes nothing else: the bytes before and after the insertion are the file's.
 *
 * A top-level document (a window's page: destination "document") gets the bundle, which can make the session's
 * JVM, then the host script; a frame's document gets the host script only, which uses the JVM of its window.
 * A classic worker script with no imports.
 */
(() => {
  interface FetchEventLike extends Event {
    request: Request;
    respondWith(r: Promise<Response>): void;
  }
  interface ClientLike {
    readonly url: string;
    postMessage(message: unknown, transfer: Transferable[]): void;
  }
  interface WorkerScope {
    registration: { scope: string };
    clients: { claim(): Promise<void>; matchAll(options: { type: string; includeUncontrolled: boolean }): Promise<ClientLike[]> };
    skipWaiting(): Promise<void>;
    addEventListener(type: string, listener: (e: Event & { waitUntil(p: Promise<unknown>): void }) => void): void;
    location: { origin: string };
  }
  const sw = self as unknown as WorkerScope;

  /**
   * The log view (web/log-view, built as port/log-view.js): current browsers have no XSLT, so a log file of the
   * disk is answered with the HTML its stylesheet makes, as IE showed it. Loaded when the worker starts.
   */
  interface LogViewScope {
    importScripts(...urls: string[]): void;
    __scorm2004PortLogView?: { renderLog(bytes: Uint8Array, sitePath: string, read: (sitePath: string) => Promise<Uint8Array | null>): Promise<string | null> };
  }
  const logScope = self as unknown as LogViewScope;
  logScope.importScripts("port/log-view.js");

  sw.addEventListener("install", (e) => e.waitUntil(sw.skipWaiting()));
  sw.addEventListener("activate", (e) => e.waitUntil(sw.clients.claim()));

  /** The index just after the '>' of the first <head> start tag (any case, with or without attributes), or -1. */
  function afterHeadTag(b: Uint8Array): number {
    const lower = (c: number): number => (c >= 65 && c <= 90 ? c + 32 : c);
    for (let i = 0; i + 5 < b.length; i++) {
      if (b[i] !== 60 || lower(b[i + 1]) !== 104 || lower(b[i + 2]) !== 101 || lower(b[i + 3]) !== 97 || lower(b[i + 4]) !== 100) continue; // "<head"
      const next = b[i + 5];
      if (next !== 62 && next !== 32 && next !== 9 && next !== 10 && next !== 13 && next !== 47) continue; // not "<header"
      for (let j = i + 5; j < b.length; j++) if (b[j] === 62) return j + 1;
      return -1;
    }
    return -1;
  }

  /** How long the worker waits for the session's pages to answer for a file of the disk. */
  const DISK_WAIT_MS = 5000;

  /** Content types by extension for files served from the disk (a file: URL's type came from its extension). */
  const TYPES: Readonly<Record<string, string>> = {
    htm: "text/html", html: "text/html", js: "text/javascript", css: "text/css", txt: "text/plain", xml: "text/xml", xsd: "text/xml", xsl: "text/xml",
    json: "application/json", png: "image/png", gif: "image/gif", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", swf: "application/x-shockwave-flash",
    mp3: "audio/mpeg", mp4: "video/mp4", pdf: "application/pdf",
  };

  /**
   * A file of the disk from the session's pages (D8, D9): each window the worker controls is asked on its own
   * channel. The disk is a JVM's, in the memory of its session's first window; any page of the session reaches
   * that JVM. The first page that has the file answers it ("found"); a page with a JVM that has not is final
   * ("absent": a file just deleted may still be in the kept disk); with no page that has a JVM, or none
   * answering within DISK_WAIT_MS (a page still loading its host script), the answer is "unknown". With two
   * sessions open (two JVMs), the first to answer is served (H10).
   */
  async function fromPages(sitePath: string): Promise<Uint8Array | "absent" | "unknown"> {
    // Only ADL's pages carry the host script that answers (the root page and served disk files do not).
    const windows = (await sw.clients.matchAll({ type: "window", includeUncontrolled: false })).filter((w) => w.url.startsWith(sw.registration.scope + "TestSuite/"));
    if (windows.length === 0) return "unknown";
    return new Promise((resolve) => {
      let open = windows.length;
      let absent = false;
      const settle = (v: Uint8Array | "absent" | "unknown"): void => {
        open = -1;
        clearTimeout(timer);
        resolve(v);
      };
      const timer = setTimeout(() => {
        if (open > 0) settle(absent ? "absent" : "unknown");
      }, DISK_WAIT_MS);
      for (const w of windows) {
        const ch = new MessageChannel();
        ch.port1.onmessage = (m: MessageEvent): void => {
          if (open < 0) return;
          const d = m.data as { found?: boolean; jvm?: boolean; bytes?: Uint8Array };
          if (d.found === true && d.bytes instanceof Uint8Array) return settle(d.bytes);
          if (d.jvm === true) absent = true;
          if (--open === 0) settle(absent ? "absent" : "unknown");
        };
        w.postMessage({ type: "scorm2004-disk-read", sitePath }, [ch.port2]);
      }
    });
  }

  // The kept disk (D8), as web/host/disk-store.ts keeps it: test/disk-store.test.ts requires these to match.
  const DISK_DB = "scorm2004-port-disk";
  const DISK_DB_VERSION = 1;
  const DISK_STORE = "entries";

  /** The drive path a site path "disk/<drive>/<names>" names, as web/host/jvm.ts diskPathOf reads it, or null. */
  function diskPathOf(sitePath: string): string | null {
    const m = /^disk\/([A-Za-z])\/(.+)$/.exec(sitePath);
    if (m === null) return null;
    let names: string[];
    try {
      names = m[2].split("/").map((n) => decodeURIComponent(n));
    } catch {
      return null;
    }
    if (names.some((n) => n === "" || n === "." || n === ".." || n.includes("\\"))) return null;
    return `${m[1].toUpperCase()}:\\${names.join("\\")}`;
  }

  /** A file of the kept disk (D8), or null: what no open page has to say about it. */
  function fromKeptDisk(sitePath: string): Promise<Uint8Array | null> {
    const path = diskPathOf(sitePath);
    if (path === null) return Promise.resolve(null);
    return new Promise((resolve) => {
      const req = indexedDB.open(DISK_DB, DISK_DB_VERSION);
      req.onupgradeneeded = (): void => {
        if (!req.result.objectStoreNames.contains(DISK_STORE)) req.result.createObjectStore(DISK_STORE, { keyPath: "key" });
      };
      req.onerror = (): void => resolve(null);
      req.onsuccess = (): void => {
        const db = req.result;
        const get = db.transaction(DISK_STORE, "readonly").objectStore(DISK_STORE).get(path.toUpperCase());
        get.onsuccess = (): void => {
          const rec = get.result as { kind?: string; bytes?: Uint8Array } | undefined;
          db.close();
          resolve(rec?.kind === "file" && rec.bytes instanceof Uint8Array ? rec.bytes : null);
        };
        get.onerror = (): void => {
          db.close();
          resolve(null);
        };
      };
    });
  }

  /** A file of the disk: the session's pages first, then the kept disk when no page with a JVM has an answer. */
  async function fromDisk(sitePath: string): Promise<Uint8Array | null> {
    const live = await fromPages(sitePath);
    if (live instanceof Uint8Array) return live;
    if (live === "absent") return null;
    return fromKeptDisk(sitePath);
  }

  sw.addEventListener("fetch", (ev) => {
    const e = ev as unknown as FetchEventLike;
    const base = sw.registration.scope;
    const req = e.request;
    if (req.url.startsWith(base + "disk/")) {
      const sitePath = new URL(req.url).pathname.slice(new URL(base).pathname.length);
      e.respondWith(
        (async (): Promise<Response> => {
          const bytes = await fromDisk(sitePath);
          if (bytes === null) return new Response("Not on the disk", { status: 404, headers: { "content-type": "text/plain" } });
          const ext = /\.([A-Za-z0-9]+)$/.exec(sitePath)?.[1].toLowerCase() ?? "";
          if (ext === "xml") {
            // A log with its stylesheet beside it (util/), as the log view renders it; otherwise the file as it is.
            const html = await logScope.__scorm2004PortLogView?.renderLog(bytes, sitePath, fromDisk);
            if (typeof html === "string") return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
          }
          return new Response(bytes as BodyInit, { status: 200, headers: { "content-type": TYPES[ext] ?? "application/octet-stream" } });
        })(),
      );
      return;
    }
    if (!req.url.startsWith(base + "TestSuite/")) return;
    const dest = req.destination;
    if (dest !== "document" && dest !== "iframe" && dest !== "frame") return;
    e.respondWith(
      (async (): Promise<Response> => {
        const res = await fetch(req);
        if (!res.ok || !/text\/html/i.test(res.headers.get("content-type") ?? "")) return res;
        const bytes = new Uint8Array(await res.arrayBuffer());
        const headers = new Headers(res.headers);
        headers.delete("content-length");
        const at = afterHeadTag(bytes);
        if (at < 0) return new Response(bytes, { status: res.status, statusText: res.statusText, headers });
        const root = new URL(base).pathname; // the site's path, so the tags hold no host name
        const tags = (dest === "document" ? `<script src="${root}port/jvm.js"></script>` : "") + `<script src="${root}port/host.js"></script>`;
        const insert = new TextEncoder().encode(tags);
        const out = new Uint8Array(bytes.length + insert.length);
        out.set(bytes.subarray(0, at), 0);
        out.set(insert, at);
        out.set(bytes.subarray(at), at + insert.length);
        return new Response(out, { status: res.status, statusText: res.statusText, headers });
      })(),
    );
  });
})();
