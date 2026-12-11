/**
 * The original's JVM as a page sees it, for the parity document (web/parity/run.ts): served in place of
 * port/jvm.js, it gives web/host/page.ts the same interface the port's JVM gives it, and answers every call
 * from ADL's own classes on Java 8 (web/parity/java/parity/OriginalHost.java, through
 * web/parity/original-server.ts). Everything else a page loads is what the port's site serves.
 *
 * A call of an applet's method is a synchronous request: the page waits, as it waited on the plug-in, and
 * meanwhile performs what the applet asks of it (JSObject). What a thread of ADL's asks for outside any call
 * comes through a request left open (poll).
 *
 * A classic script with no imports; web/parity/original-server.ts strips its types and puts each applet class's
 * public method names (web/host/applet-methods.ts) in place of __METHODS__.
 */
declare const __METHODS__: Record<string, string[]>;
/** The run's secret, which the server asks of a call (web/parity/original-server.ts). */
declare const __SECRET__: string;
(() => {
  const RPC = `/__original/${__SECRET__}/rpc`;
  const POLL = `/__original/${__SECRET__}/poll`;
  type Any = Record<string, unknown>;
  type W = Window & Any;

  const escapeText = (s: string): string => s.replace(/[^A-Za-z0-9 ._-]/g, (c) => "%" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  const unescapeText = (s: string): string => s.replace(/%([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));

  function create(): unknown {
    // Every number this page hands out starts with its own name: Java outlives the page, and the next page counts
    // from 1 again.
    const me = crypto.randomUUID().slice(0, 8);
    const objects: unknown[] = [null]; // page objects by number, from 1
    const numberOf = (o: unknown): number => {
      const at = objects.indexOf(o);
      return at > 0 ? at : objects.push(o) - 1;
    };
    const object = (number: string): unknown => {
      const [page, n] = number.split("-");
      if (page !== me) throw new Error("the page has been left");
      return objects[Number(n)];
    };
    const encode = (v: unknown): string => {
      if (v === null || v === undefined) return "n";
      if (typeof v === "string") return "s" + escapeText(v);
      if (typeof v === "boolean") return v ? "b1" : "b0";
      if (typeof v === "number") return Number.isInteger(v) && Math.abs(v) < 2147483648 && !Object.is(v, -0) ? `i${v}` : `d${v}`;
      return `o${me}-${numberOf(v)}:${escapeText(String(v))}`;
    };
    const decode = (s: string): unknown => {
      if (s[0] === "s") return unescapeText(s.slice(1));
      if (s[0] === "b") return s === "b1";
      if (s[0] === "i" || s[0] === "d") return Number(s.slice(1));
      if (s[0] === "o") return object(s.slice(1, s.indexOf(":")));
      return s[0] === "v" ? undefined : null;
    };

    let nextId = 1;
    const seen = new Set<string>(); // the J lines this page has taken

    /**
     * Performs one J line on the page and gives the line that answers it. eval here is JSObject.eval, the plug-in's
     * own interface: the code is ADL's ("loadComplete()"), run in ADL's page, on this machine only.
     */
    function perform(f: string[]): string {
      try {
        const o = object(f[2]) as Any;
        const a = f.slice(4).map(decode);
        let v: unknown = null;
        if (f[3] === "call") {
          const fn = o[String(a[0])];
          if (typeof fn !== "function") throw new Error(`JSObject.call: ${String(a[0])} is not a function of the page`);
          v = (fn as (...x: unknown[]) => unknown).apply(o, a.slice(1));
        } else if (f[3] === "eval") v = (o as unknown as { eval(code: string): unknown }).eval(String(a[0]));
        else if (f[3] === "getMember" || f[3] === "getSlot") v = o[String(a[0])];
        else if (f[3] === "setMember" || f[3] === "setSlot") o[String(a[0])] = a[1];
        else if (f[3] === "removeMember") delete o[String(a[0])];
        return `A\t${f[1]}\t${encode(v)}`;
      } catch (e) {
        return `E\t${f[1]}\t${escapeText(String(e))}`;
      }
    }

    /** Sends a line and waits for the answer to call `id`, performing what the applet asks on the way. */
    function rpc(line: string, id: string): unknown {
      let send = line;
      for (;;) {
        const x = new XMLHttpRequest();
        x.open("POST", RPC, false);
        x.send(`${id}\t${[...seen].join(",")}\n${send}`);
        if (x.status !== 200) throw new Error(`the original's JVM: ${x.status} ${x.responseText}`);
        const f = x.responseText.split("\t");
        if (f[0] === "R") return decode(f[2]);
        if (f[0] === "F") throw new Error(unescapeText(f[2]));
        seen.add(f[1]);
        send = perform(f);
      }
    }
    const request = (op: string, ...rest: string[]): unknown => {
      const id = `${me}-${nextId++}`;
      return rpc([op, id, ...rest].join("\t"), id);
    };

    void (async () => {
      for (;;) {
        try {
          const r = await fetch(POLL, { method: "POST" });
          const text = await r.text();
          if (r.status !== 200) return;
          const f = text.split("\t");
          if (f[0] !== "J" || seen.has(f[1])) continue;
          seen.add(f[1]);
          // The answer goes the way a call's does; nothing more is waited for.
          await fetch(RPC, { method: "POST", body: `\t\n${perform(f)}` });
        } catch {
          return;
        }
      }
    })();

    const made: { id: string; javaName: string; win: Window; started: boolean }[] = [];
    const disk = new Map<string, Uint8Array>();
    const diskPathOf = (sitePath: string): string => {
      const [, drive, ...names] = sitePath.split("/");
      return `${drive}:\\${names.map(decodeURIComponent).join("\\")}`.toUpperCase();
    };
    return {
      made,
      messages: [],
      restored: Promise.resolve(),
      methodNames: (javaName: string): string[] => __METHODS__[javaName] ?? [],
      createApplet(javaName: string, win: Window): object {
        const entry = { id: `${me}-${made.length + 1}`, javaName, win, started: false };
        request("C", entry.id, javaName, `${me}-${numberOf(win)}`);
        made.push(entry);
        return entry;
      },
      call(applet: { id: string }, _javaName: string, name: string, args: unknown[]): unknown {
        return request("M", applet.id, name, ...args.map(encode));
      },
      parsed(win: Window): void {
        for (const m of made) {
          if (m.win !== win || m.started) continue;
          m.started = true;
          request("S", m.id);
        }
      },
      leave(win: Window): void {
        // A page being left may make no synchronous request.
        for (const m of made) if (m.win === win) navigator.sendBeacon(RPC, `\t\nX\t${me}-${nextId++}\t${m.id}`);
      },
      placeFile: (path: string, bytes: Uint8Array): void => void disk.set(path.toUpperCase(), bytes),
      readFile: (path: string): Uint8Array | null => disk.get(path.toUpperCase()) ?? null,
      serveDisk: (sitePath: string): Uint8Array | null => disk.get(diskPathOf(sitePath)) ?? null,
      servedPathOf: (picked: string): string | null => (disk.has(picked.toUpperCase()) ? picked : null),
      /** A file the page picked is this page's; any other is on the machine's disk, where ADL's classes wrote it. */
      diskSitePath(path: string): string | null {
        const m = /^([A-Za-z]):\\(.*)$/.exec(path);
        if (m === null) return null;
        const rest = m[2].split("\\").filter((n) => n !== "").map(encodeURIComponent);
        return (disk.has(path.toUpperCase()) ? "disk/" : "../__original/disk/") + [m[1].toUpperCase(), ...rest].join("/");
      },
    };
  }
  (window as unknown as W).__scorm2004PortCreateJvm = create;
})();
