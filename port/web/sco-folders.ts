/**
 * The port's own SCO folders page (site/sco-folders.html; docs/design/page-host.md D9), not one of ADL's: it
 * puts a folder the tester gives it on the page host's kept disk (D8), at SCO_FOLDERS\<folder>\..., so a SCO of
 * more than one file can be served with its neighbours. The tester then picks the SCO's launch file on ADL's
 * SCORTEInstructions.htm as before; the host finds the same file in its folder and serves it from there.
 *
 * The page has no JVM: it writes to IndexedDB itself, then says so on DISK_CHANNEL, and every open session's
 * JVM reads the kept disk again. Built into site/port/sco-folders.js by scripts/build-port-bundle.ts.
 */
import { DISK_CHANNEL, indexedDbStore, SCO_FOLDERS, type DiskChange, type DiskRecord } from "./host/disk-store.ts";

/** A file of a picked folder: its path inside the folder's parent ("MySCO/a/b.htm") and its bytes. */
export interface PickedFile {
  rel: string;
  bytes: Uint8Array;
}

/**
 * The changes that put picked files on the disk: each folder first (shortest first), then each file, under
 * SCO_FOLDERS. A path that cannot be a Windows path (an empty name, "." or "..", or a character Windows does not
 * allow in a name) is refused, with nothing written: the whole folder or none of it.
 */
export function planFolder(files: PickedFile[]): DiskChange[] {
  if (files.length === 0) throw new Error("SCO folders: no files were picked");
  const dirs = new Set<string>();
  const out: DiskChange[] = [];
  for (const f of files) {
    const names = f.rel.split("/");
    if (names.length < 2) throw new Error(`SCO folders: ${f.rel} is not in a folder`);
    for (const n of names) {
      if (n === "" || n === "." || n === ".." || /[\\:*?"<>|\u0000-\u001f]/.test(n) || /[. ]$/.test(n)) throw new Error(`SCO folders: ${f.rel} cannot be a Windows path`);
    }
    let folder = SCO_FOLDERS;
    for (const n of names.slice(0, -1)) {
      folder += "\\" + n;
      dirs.add(folder);
    }
    out.push({ kind: "file", path: SCO_FOLDERS + "\\" + names.join("\\"), bytes: f.bytes });
  }
  const dirChanges: DiskChange[] = [SCO_FOLDERS, ...[...dirs].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))].map((path) => ({ kind: "dir", path }));
  return [...dirChanges, ...out];
}

/** The folders directly under SCO_FOLDERS in the kept disk, by name, with how many files each holds. */
export function foldersOn(records: DiskRecord[]): { name: string; files: number }[] {
  const under = SCO_FOLDERS.toUpperCase() + "\\";
  const counts = new Map<string, { name: string; files: number }>();
  for (const r of records) {
    if (!r.path.toUpperCase().startsWith(under)) continue;
    const name = r.path.slice(under.length).split("\\")[0];
    const k = name.toUpperCase();
    const c = counts.get(k) ?? { name, files: 0 };
    if (r.kind === "file") c.files++;
    counts.set(k, c);
  }
  return [...counts.values()].sort((a, b) => (a.name.toUpperCase() < b.name.toUpperCase() ? -1 : 1));
}

/** Wires the page: the folder input, the status line and the list of folders on the disk. */
export function start(doc: Document): void {
  const input = doc.getElementById("folder") as HTMLInputElement;
  const status = doc.getElementById("status") as HTMLElement;
  const list = doc.getElementById("folders") as HTMLElement;
  const store = indexedDbStore(indexedDB);
  const say = (state: string, text: string): void => {
    status.dataset.state = state;
    status.textContent = text;
  };
  const showFolders = async (): Promise<void> => {
    const folders = foldersOn(await store.load());
    list.replaceChildren(
      ...folders.map((f) => {
        const li = doc.createElement("li");
        li.textContent = `${SCO_FOLDERS}\\${f.name} (${f.files} file${f.files === 1 ? "" : "s"})`;
        return li;
      }),
    );
    if (folders.length === 0) {
      const li = doc.createElement("li");
      li.textContent = "None yet.";
      list.append(li);
    }
  };
  input.addEventListener("change", () => {
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;
    say("working", `Reading ${files.length} file${files.length === 1 ? "" : "s"}...`);
    void Promise.all(files.map(async (f) => ({ rel: f.webkitRelativePath || f.name, bytes: new Uint8Array(await f.arrayBuffer()) })))
      .then(async (picked) => {
        const changes = planFolder(picked);
        const failedBefore = store.failures;
        for (const c of changes) store.save(c);
        await store.idle();
        new BroadcastChannel(DISK_CHANNEL).postMessage("new files");
        const top = picked[0].rel.split("/")[0];
        const failed = store.failures - failedBefore;
        if (failed > 0) {
          say("failed", `${failed} of ${changes.length} changes for ${SCO_FOLDERS}\\${top} were not kept (see the console).`);
          await showFolders();
          return;
        }
        say("done", `Put ${picked.length} file${picked.length === 1 ? "" : "s"} on the disk at ${SCO_FOLDERS}\\${top}.`);
        await showFolders();
      })
      .catch((e: unknown) => say("failed", e instanceof Error ? e.message : String(e)));
  });
  say("ready", "");
  void showFolders();
}
