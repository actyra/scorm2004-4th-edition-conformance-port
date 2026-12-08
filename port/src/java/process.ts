/**
 * java.lang.Runtime.exec(String) and java.lang.Process, and the java.io readers ADL reads a process's
 * output with (InputStreamReader, BufferedReader): the parts org.adl.testsuite.util.CTSEnvironmentVariable
 * and org.adl.util.EnvironmentVariable reach. Both run `cmd.exe /c echo %NAME%` (or `command.com` when
 * os.name names Windows 95, 98 or Me) and read the first line the command prints.
 *
 * The boundary is Runtime.exec: what a command prints is the host's, like the host's time zone
 * (src/java/TimeZone.ts setHostZone). The port does not reproduce cmd.exe (its %NAME% expansion, its
 * metacharacters, code pages): a host installs a runner with setHostExec, which is given the command string
 * exactly as ADL built it and returns what the process printed on its standard output, already decoded as
 * the JVM's default charset would decode it (InputStreamReader with no charset), or null when the program
 * cannot be started (Java's exec then throws IOException: "Cannot run program ..."). With no runner
 * installed, exec refuses: running a command is never something the port decides by itself.
 *
 * The test replay installs a runner from the scenario's environment (test/lib/call-replay.ts); its golden
 * is recorded from the real cmd.exe (oracle/run-oracle.ts runs one JVM per scenario environment), so the
 * replay holds that runner, and the port's handling of what it returns, to what the original saw.
 *
 * Process.waitFor returns the exit status the host gives (0 when it gives none); ADL ignores it. destroy and
 * close have nothing to release.
 */
import { throwJava } from "./runtime.ts";

/** What a host's runner returns: the decoded standard output and the exit status, or null (cannot start). */
export type HostExecResult = { stdout: string; exitValue?: number } | null;
export type HostExec = (command: string) => HostExecResult;

let hostExec: HostExec | null = null;

/** Installs the host's command runner (null removes it). */
export function setHostExec(runner: HostExec | null): void {
  hostExec = runner;
}

/** The decoded output of a process: what InputStreamReader over Process.getInputStream() reads. */
export class JavaProcessOutput {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}

/** java.lang.Process, as Runtime.exec gives it. */
export class JavaProcess {
  private readonly output: JavaProcessOutput;
  private readonly exitValue: number;
  constructor(stdout: string, exitValue: number) {
    this.output = new JavaProcessOutput(stdout);
    this.exitValue = exitValue;
  }
  /** Process.waitFor(): the exit status. Nothing interrupts the caller, so InterruptedException is never thrown. */
  waitFor(): number {
    return this.exitValue;
  }
  getInputStream(): JavaProcessOutput {
    return this.output;
  }
  destroy(): void {}
}

/** java.lang.Runtime: getRuntime() and exec(String). */
export class JavaRuntime {
  private static readonly instance = new JavaRuntime();
  private constructor() {}
  static getRuntime(): JavaRuntime {
    return JavaRuntime.instance;
  }
  /**
   * exec(String): ADL's two callers pass "cmd.exe /c echo %NAME%" or "command.com /c echo %NAME%", never
   * null or empty (Java's NullPointerException and IllegalArgumentException("Empty command") are not
   * reached, and are refused here rather than guessed).
   */
  exec(command: string): JavaProcess {
    if (command.trim() === "") throw new Error("Runtime.exec: an empty command is not supported by the port");
    if (hostExec === null) throw new Error("Runtime.exec: the host has not installed a command runner (setHostExec)");
    const r = hostExec(command);
    if (r === null) {
      const program = command.trim().split(/[ \t\n\r\f]+/)[0];
      throwJava("IOException", `Cannot run program "${program}": CreateProcess error=2, The system cannot find the file specified`);
    }
    return new JavaProcess(r.stdout, r.exitValue ?? 0);
  }
}

/** java.io.InputStreamReader(InputStream) over a process's output: the host has already decoded it. */
export class JavaInputStreamReader {
  readonly text: string;
  constructor(input: JavaProcessOutput) {
    this.text = input.text;
  }
}

/**
 * java.io.BufferedReader(Reader).readLine(), as Java 8 reads lines: a line ends at "\n", "\r" or "\r\n"
 * (one terminator), which is not returned; the last line needs no terminator; null once nothing is left.
 * jdk-oracle case "readLines" holds it to the JVM's. Also ready() and close() as SCORTEDriver's file input
 * uses them over a FileReader (chario.ts; jdk-oracle case "charIo"): ready() is whether any text is left
 * (Java's skips a "\n" left after a "\r" first, which this reader has already taken with the "\r"); close()
 * closes the reader under it once; readLine() and ready() after it are IOException "Stream closed".
 */
export class JavaBufferedReader {
  private readonly text: string;
  private pos = 0;
  private reader: { readonly text: string; close?(): void } | null;
  constructor(reader: JavaInputStreamReader | { readonly text: string; close?(): void } | null) {
    // Reader(Object lock) refuses a null lock.
    if (reader === null) throwJava("NullPointerException");
    this.reader = reader;
    this.text = reader.text;
  }
  private ensureOpen(): void {
    if (this.reader === null) throwJava("IOException", "Stream closed");
  }
  /** ready(): whether a read would find text without waiting; for a file, whether any is left. */
  ready(): boolean {
    this.ensureOpen();
    return this.pos < this.text.length;
  }
  readLine(): string | null {
    this.ensureOpen();
    if (this.pos >= this.text.length) return null;
    let i = this.pos;
    while (i < this.text.length && this.text[i] !== "\n" && this.text[i] !== "\r") i++;
    const line = this.text.slice(this.pos, i);
    if (i < this.text.length) {
      i += this.text[i] === "\r" && this.text[i + 1] === "\n" ? 2 : 1;
    }
    this.pos = i;
    return line;
  }
  /** close(): the reader under it closed, once (Java sets its reader to null in a finally). */
  close(): void {
    const r = this.reader;
    if (r === null) return;
    this.reader = null;
    r.close?.();
  }
}
