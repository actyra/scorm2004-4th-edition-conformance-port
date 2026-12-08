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
  interface WorkerScope {
    registration: { scope: string };
    clients: { claim(): Promise<void> };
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

  sw.addEventListener("fetch", (ev) => {
    const e = ev as unknown as FetchEventLike;
    const base = sw.registration.scope;
    const req = e.request;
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
