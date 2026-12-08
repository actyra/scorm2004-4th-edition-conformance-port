/**
 * D8: the page host's disk kept in IndexedDB, so the files the JVM writes (a picked SCO, a log, a saved list)
 * outlive the window whose JVM wrote them. The JVM's disk stays in memory (web/host/jvm.ts HostDisk); each
 * change is written through to the store, in order, and a new JVM restores the store's files into its disk.
 *
 * The worker (web/sw.ts, a classic script with no imports) reads the same database when no page with a JVM
 * answers for a file; it carries its own copy of DISK_DB, DISK_DB_VERSION, DISK_STORE and the key rule, and
 * test/disk-store.test.ts requires the two to match.
 */

/** The database, its version and its one object store. */
export const DISK_DB = "scorm2004-port-disk";
export const DISK_DB_VERSION = 1;
export const DISK_STORE = "entries";

/**
 * Where the port's own SCO folders page (site/sco-folders.html, D9) puts each folder a tester gives it:
 * SCO_FOLDERS\\<folder>\\<its files and folders>, so a SCO's relative links resolve to its neighbours.
 */
export const SCO_FOLDERS = "C:\\SCOs";

/** The channel on which the SCO folders page says the kept disk has new files (D9): each JVM reads it again. */
export const DISK_CHANNEL = "scorm2004-port-disk";

/** A record's key: the path in capitals, so one file written again under other capitals replaces one record. */
export function diskKey(path: string): string {
  return path.toUpperCase();
}

/** A change to the disk, with the path spelled as on disk. */
export type DiskChange = { kind: "dir"; path: string } | { kind: "file"; path: string; bytes: Uint8Array } | { kind: "delete"; path: string };

/** A record of the store: a folder, or a file and its bytes. */
export type DiskRecord = { key: string; path: string; kind: "dir" } | { key: string; path: string; kind: "file"; bytes: Uint8Array };

/** Where the disk is kept: changes saved in the order given, every record loaded, and the moment the saves are done. */
export interface DiskStore {
  save(change: DiskChange): void;
  load(): Promise<DiskRecord[]>;
  /** Resolves when every change saved so far is written. */
  idle(): Promise<void>;
}

/** The record a change leaves, or null for a delete. */
export function recordOf(change: DiskChange): DiskRecord | null {
  if (change.kind === "delete") return null;
  if (change.kind === "dir") return { key: diskKey(change.path), path: change.path, kind: "dir" };
  return { key: diskKey(change.path), path: change.path, kind: "file", bytes: change.bytes };
}

/** Opens (and on first use makes) the database. */
export function openDiskDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = idb.open(DISK_DB, DISK_DB_VERSION);
    req.onupgradeneeded = (): void => {
      if (!req.result.objectStoreNames.contains(DISK_STORE)) req.result.createObjectStore(DISK_STORE, { keyPath: "key" });
    };
    req.onsuccess = (): void => resolve(req.result);
    req.onerror = (): void => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

/**
 * The browser's store: IndexedDB through one connection, each change a transaction of its own, run one after
 * another so a delete and a later write of the same path land in that order. A change that fails is reported
 * on the console and the queue goes on (the disk in memory still has it).
 */
export function indexedDbStore(idb: IDBFactory): DiskStore & { readonly failures: number } {
  const db = openDiskDb(idb);
  let queue: Promise<void> = Promise.resolve();
  let failures = 0;
  const run = (mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest): Promise<unknown> =>
    db.then(
      (d) =>
        new Promise((resolve, reject) => {
          const tx = d.transaction(DISK_STORE, mode);
          const req = act(tx.objectStore(DISK_STORE));
          tx.oncomplete = (): void => resolve(req.result);
          tx.onerror = (): void => reject(tx.error ?? new Error("IndexedDB transaction failed"));
          tx.onabort = (): void => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
        }),
    );
  return {
    /** How many changes failed to be written so far. */
    get failures() {
      return failures;
    },
    save(change) {
      const record = recordOf(change);
      queue = queue
        .then(() => run("readwrite", (s) => (record === null ? s.delete(diskKey(change.path)) : s.put(record))))
        .then(
          () => undefined,
          (e: unknown) => {
            failures++;
            console.warn(`page host: ${change.kind} ${change.path} not kept in IndexedDB: ${String(e)}`);
          },
        );
    },
    async load() {
      return (await run("readonly", (s) => s.getAll())) as DiskRecord[];
    },
    idle() {
      return queue;
    },
  };
}
