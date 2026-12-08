/**
 * Thread.sleep(long) as src/java/threads.ts carries it (translation-conventions.md section 5): a started
 * thread's sleep ends its task and hands the host the time asked for and a wake; the wake schedules the rest
 * of the thread's work, as that thread. The one translated caller is SCORTETester's Timer, whose recordings
 * check the effect (oracle/golden/scorte-tester.json, phase1/sco-rte-tester); this checks the host contract
 * the translation relies on: the time passed, nothing run before the wake, the rest run once and as the
 * sleeping thread, a second wake refused, and the refusals outside a started thread.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JavaRunnableThread, currentJavaThreadName, setHostSchedule, setHostSleep, sleepCurrentJavaThread } from "../src/java/threads.ts";

/** A host schedule that queues tasks, and runs them when asked. */
function host(): { tasks: (() => void)[]; drain(): void } {
  const tasks: (() => void)[] = [];
  setHostSchedule((t) => tasks.push(t));
  return {
    tasks,
    drain() {
      while (tasks.length > 0) tasks.shift()!();
    },
  };
}

test("a started thread's sleep hands the host the time and a wake; the rest runs only after the wake, as that thread", () => {
  const h = host();
  const sleeps: [bigint, () => void][] = [];
  setHostSleep((ms, wake) => sleeps.push([ms, wake]));
  const seen: string[] = [];
  try {
    JavaRunnableThread.new$RunnableS(
      {
        run() {
          seen.push(`before ${currentJavaThreadName()}`);
          sleepCurrentJavaThread(1000n, () => seen.push(`after ${currentJavaThreadName()}`));
          seen.push("the task ends at the sleep");
        },
      },
      "Timer",
    ).start();
    assert.deepEqual(seen, [], "start() runs nothing itself");
    h.drain();
    assert.deepEqual(seen, ["before Timer", "the task ends at the sleep"]);
    assert.equal(sleeps.length, 1);
    assert.equal(sleeps[0][0], 1000n);
    assert.equal(currentJavaThreadName(), "main");
    h.drain();
    assert.deepEqual(seen, ["before Timer", "the task ends at the sleep"], "nothing runs until the host wakes it");
    sleeps[0][1]();
    assert.deepEqual(seen, ["before Timer", "the task ends at the sleep"], "the wake schedules, it does not run");
    h.drain();
    assert.deepEqual(seen, ["before Timer", "the task ends at the sleep", "after Timer"]);
    assert.throws(() => sleeps[0][1](), /thread Timer was woken twice from one sleep/);
  } finally {
    setHostSleep(null);
    setHostSchedule(null);
  }
});

test("Thread.sleep is refused on the main thread, for a negative time, and without a host sleep", () => {
  assert.throws(() => sleepCurrentJavaThread(1000n, () => {}), /Thread.sleep outside a started thread is not supported by the port/);
  const h = host();
  const errors: string[] = [];
  const attempt = (ms: bigint): void => {
    JavaRunnableThread.new$RunnableS(
      {
        run() {
          try {
            sleepCurrentJavaThread(ms, () => {});
          } catch (e) {
            errors.push((e as Error).message);
          }
        },
      },
      "Timer",
    ).start();
    h.drain();
  };
  try {
    setHostSleep(() => {});
    attempt(-1n);
    setHostSleep(null);
    attempt(1000n);
    assert.deepEqual(errors, [
      "Thread.sleep(-1) is not supported by the port: the callers pass constants",
      "Thread Timer cannot sleep: the host has not installed a sleep (setHostSleep)",
    ]);
  } finally {
    setHostSleep(null);
    setHostSchedule(null);
  }
});
