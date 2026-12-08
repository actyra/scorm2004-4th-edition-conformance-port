/**
 * java.lang.Thread for ADL's log writer threads (translation-conventions.md section 5).
 *
 * The port runs on one thread. new Thread(runnable, name).start() hands the thread's work to the host
 * (setHostSchedule), which runs it later, never inside the call that started it: on the JVM the writer runs
 * beside the caller, so its records belong after the caller's call returns. While a task runs, the current
 * thread is that thread, so java.util.logging records and the like can be told apart by thread name, as the
 * oracle records them ("main", "DetailedLogWriter", ...).
 *
 * A writer's run() blocks in ADLMessageCollection.hasMessages() (wait() on the empty queue). Here wait()
 * returns at once (src/java/monitor.ts) after noting which monitor the current thread waits on; the
 * translated run() then parks the thread (parkCurrentJavaThread) with the code that continues it. The next
 * notify() on that monitor schedules that continuation, which goes on where Java's wait() returns.
 */
import { onJavaNotify } from "./monitor.ts";
import { JavaException, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

/** java.lang.Runnable. */
export interface JavaRunnable {
  run(): void;
}

type Schedule = (task: () => void) => void;
/** Ends a sleep: the host calls wake once, when it lets the sleeping thread go on. */
type Sleep = (millis: bigint, wake: () => void) => void;

let hostSchedule: Schedule | null = null;
let hostSleep: Sleep | null = null;
let current: JavaRunnableThread | null = null;

/** Installs (or with null, removes) what runs a thread's work later. With none, Thread.start refuses. */
export function setHostSchedule(schedule: Schedule | null): void {
  hostSchedule = schedule;
}

/**
 * Installs (or with null, removes) what ends a started thread's Thread.sleep: the host is handed the time
 * asked for and a wake, which schedules the rest of the thread's work. A browser can call wake after that
 * many milliseconds; the replays call each pending wake once after a step (test/lib/call-replay.ts), as the
 * oracle lets a sleeping thread make one more pass. With none, Thread.sleep refuses.
 */
export function setHostSleep(sleep: Sleep | null): void {
  hostSleep = sleep;
}

/** Thread.currentThread().getName(): "main" outside a started thread's work. */
export function currentJavaThreadName(): string {
  return current === null ? "main" : current.name;
}

/** java.lang.Thread, made with a Runnable and a name. */
export class JavaRunnableThread {
  readonly name: string;
  private readonly target: JavaRunnable | null;
  private started = false;
  /** The monitor whose wait() the thread made last, while it has not been woken. */
  private waitingOn: object | null = null;

  private constructor(target: JavaRunnable | null, name: string) {
    this.target = target;
    this.name = name;
  }

  /** new Thread(Runnable, String): Thread.init throws NullPointerException "name cannot be null". */
  static new$RunnableS(target: JavaRunnable | null, name: string | null): JavaRunnableThread {
    if (name === null) throwJava("NullPointerException", "name cannot be null");
    return new JavaRunnableThread(target, name);
  }

  /** start(): the thread's run() goes to the host's schedule. */
  start(): void {
    // ADL starts each writer thread once, guarded by its static (DetailedLogWriterThread == null).
    if (this.started) throw new Error(`Thread.start on the started thread ${this.name} is not supported by the port: ADL starts each writer once`);
    this.started = true;
    this.schedule(() => {
      if (this.target !== null) this.target.run();
    });
  }

  private schedule(task: () => void): void {
    if (hostSchedule === null) throw new Error(`Thread ${this.name} cannot run: the host has not installed a schedule (setHostSchedule)`);
    hostSchedule(() => this.runAs(task));
  }

  /**
   * Runs task as this thread. An exception that leaves it ends the thread, as the JVM's default handler
   * does: "Exception in thread "<name>" " and the trace on System.err.
   */
  private runAs(task: () => void): void {
    const outer = current;
    current = this;
    try {
      task();
    } catch (e) {
      if (!(e instanceof JavaException)) throw e;
      System.err.print(`Exception in thread "${this.name}" `);
      e.printStackTrace();
    } finally {
      current = outer;
    }
  }

  /** @internal monitor.ts: this thread's wait() on monitor returned at once. */
  noteWait(monitor: object): void {
    this.waitingOn = monitor;
  }

  /** @internal sleepCurrentJavaThread. */
  sleep(millis: bigint, resume: () => void): void {
    if (hostSleep === null) throw new Error(`Thread ${this.name} cannot sleep: the host has not installed a sleep (setHostSleep)`);
    let woken = false;
    hostSleep(millis, () => {
      if (woken) throw new Error(`thread ${this.name} was woken twice from one sleep`);
      woken = true;
      this.schedule(resume);
    });
  }

  /** @internal parkCurrentJavaThread. */
  park(resume: () => void): void {
    const monitor = this.waitingOn;
    if (monitor === null) throw new Error(`thread ${this.name} parks without having waited`);
    onJavaNotify(monitor, () => {
      onJavaNotify(monitor, null);
      this.waitingOn = null;
      this.schedule(resume);
    });
  }
}

/** Called by javaWait: the current thread (if a started one) now waits on monitor. */
export function noteJavaWait(monitor: object): void {
  if (current !== null) current.noteWait(monitor);
}

/**
 * Ends the current task as the JVM's thread stays blocked in the wait() it just made: the next notify() on
 * that monitor schedules resume, as this thread.
 */
export function parkCurrentJavaThread(resume: () => void): void {
  if (current === null) throw new Error("the main thread cannot park: only a started thread's work waits");
  current.park(resume);
}

/**
 * Thread.sleep(millis) in a started thread: ends the current task, and the host's wake (setHostSleep)
 * schedules resume, as this thread, where Java's sleep returns. The one translated caller is SCORTETester's
 * Timer thread, which sleeps 1000 ms per pass of its loop (the LMS socket classes, Phase 3, also sleep, 1
 * ms at a time, and are not translated). A sleep outside a started thread's work is refused, as is a
 * negative time (Java throws IllegalArgumentException; the callers pass constants). No ADL class calls
 * Thread.interrupt() (decompiled/cfr searched 2026-12-07), so a sleep never ends in InterruptedException.
 */
export function sleepCurrentJavaThread(millis: bigint, resume: () => void): void {
  if (current === null) throw new Error("Thread.sleep outside a started thread is not supported by the port: only SCORTETester's Timer thread sleeps so far");
  if (millis < 0n) throw new Error(`Thread.sleep(${millis}) is not supported by the port: the callers pass constants`);
  current.sleep(millis, resume);
}
