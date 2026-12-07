/**
 * Object.wait() and Object.notify() in a port that runs on one thread (docs/design/translation-conventions.md
 * section 5).
 *
 * In ADL, wait() is only ever called by a log writer thread on an empty message queue
 * (ADLMessageCollection.hasMessages), and notify() by whoever adds the next message. Here there is no
 * other thread that could add a message while the caller is blocked, so blocking would never end. Instead
 * javaWait returns at once, and the waiting state the translated code keeps (mLogWriterIsWaiting) is what
 * carries over: when the next message arrives, javaNotify calls the waker the host registered for that
 * monitor, which schedules the writer's drain again. A writer's run() loop is therefore translated as a
 * scheduled drain (one pass of its inner loop per wake-up), never as a spinning while loop; that is decided
 * where DetailedLogWriter is translated.
 */

import { noteJavaWait } from "./threads.ts";

const wakers = new WeakMap<object, () => void>();

/** Registers (or with null, removes) what notify() on this monitor wakes: the host's drain scheduler. */
export function onJavaNotify(monitor: object, waker: (() => void) | null): void {
  if (waker === null) wakers.delete(monitor);
  else wakers.set(monitor, waker);
}

/** this.wait(): returns at once (see above), noting the monitor for the thread that waits (threads.ts). */
export function javaWait(monitor: object): void {
  noteJavaWait(monitor);
}

/** this.notify(): calls the registered waker, if any. */
export function javaNotify(monitor: object): void {
  wakers.get(monitor)?.();
}
