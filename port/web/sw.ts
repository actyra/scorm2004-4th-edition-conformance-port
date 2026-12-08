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
   * A file of the disk (D8, D9), from the session's pages: each window the worker controls is asked on its own
   * channel, and the first that has the file answers it. The disk is the JVM's, in the memory of the session's
   * first window; any page of the session reaches that JVM, and a page with none answers "not found". A page
   * that does not answer (still loading its host script) ends the wait after DISK_WAIT_MS. With two sessions
   * open (two JVMs), the first to answer is served (H10).
   */
  async function fromDisk(sitePath: string): Promise<Uint8Array | null> {
    // Only ADL's pages carry the host script that answers (the root page and served disk files do not).
    const windows = (await sw.clients.matchAll({ type: "window", includeUncontrolled: false })).filter((w) => w.url.startsWith(sw.registration.scope + "TestSuite/"));
    if (windows.length === 0) return null;
    return new Promise((resolve) => {
      let open = windows.length;
      const done = (bytes: Uint8Array | null): void => {
        if (bytes !== null) {
          open = -1;
          resolve(bytes);
        } else if (--open === 0) resolve(null);
      };
      const timer = setTimeout(() => {
        if (open > 0) {
          open = -1;
          resolve(null);
        }
      }, DISK_WAIT_MS);
      for (const w of windows) {
        const ch = new MessageChannel();
        ch.port1.onmessage = (m: MessageEvent): void => {
          if (open < 0) return;
          const d = m.data as { found?: boolean; bytes?: Uint8Array };
          done(d.found === true && d.bytes instanceof Uint8Array ? d.bytes : null);
          if (open < 0) clearTimeout(timer);
        };
        w.postMessage({ type: "scorm2004-disk-read", sitePath }, [ch.port2]);
      }
    });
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
