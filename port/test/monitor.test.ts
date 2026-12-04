/**
 * Object.wait() / notify() as src/java/monitor.ts carries them, through the one ADL class that uses them,
 * ADLMessageCollection. The JVM oracle cannot record this path: hasMessages() on an empty queue blocks in
 * wait() until another thread adds a message, so the call scenarios never make that call. What is checked
 * here is the host contract the translation relies on instead (translation-conventions.md section 5):
 * the waiting state is kept, the next addMessage() wakes the registered waker exactly once, and only
 * while someone is waiting.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { javaNotify, javaWait, onJavaNotify } from "../src/java/monitor.ts";
import { ADLMessageCollection } from "../src/org/adl/logging/ADLMessageCollection.ts";
import { DetailedLogMessageCollection } from "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import { LogMessage } from "../src/org/adl/util/LogMessage.ts";
import { reinitializeClasses } from "../src/java/classes.ts";

test("hasMessages() on an empty queue returns false at once and leaves the writer marked as waiting", () => {
  const q = ADLMessageCollection.new$();
  let woken = 0;
  onJavaNotify(q, () => woken++);
  assert.equal(q.hasMessages(), false);
  assert.equal((q as unknown as { mLogWriterIsWaiting: boolean }).mLogWriterIsWaiting, true);
  assert.equal(woken, 0, "waiting wakes nobody");
});

test("the next addMessage() wakes the waker once and clears the flag; later ones do not wake it", () => {
  const q = ADLMessageCollection.new$();
  const wakes: number[] = [];
  onJavaNotify(q, () => wakes.push(q.getSize()));
  q.hasMessages();
  q.addMessage(LogMessage.new$IS(1, "first"));
  assert.deepEqual(wakes, [1], "woken after the message is in the queue, as notify() follows add()");
  assert.equal((q as unknown as { mLogWriterIsWaiting: boolean }).mLogWriterIsWaiting, false);
  q.addMessage(LogMessage.new$IS(1, "second"));
  assert.deepEqual(wakes, [1], "no writer waiting: no wake-up");
  assert.equal(q.hasMessages(), true);
  assert.equal(q.getMessage()!.getMessageText(), "first");
  assert.equal(q.getMessage()!.getMessageText(), "second");
  assert.equal(q.hasMessages(), false);
  q.addMessage(null);
  assert.deepEqual(wakes, [1, 1], "waiting again after the queue ran dry: woken again");
});

test("a monitor with no waker, or one whose waker was removed, is notified without effect", () => {
  const q = ADLMessageCollection.new$();
  let woken = 0;
  onJavaNotify(q, () => woken++);
  onJavaNotify(q, null);
  q.hasMessages();
  q.addMessage(LogMessage.new$IS(0, "x"));
  assert.equal(woken, 0);
  javaWait(q);
  javaNotify({});
  assert.equal(q.getSize(), 1);
});

test("wakers belong to one monitor: the singleton log's waker is not the plain collection's", () => {
  reinitializeClasses();
  const log = DetailedLogMessageCollection.getInstance();
  assert.equal(DetailedLogMessageCollection.getInstance(), log);
  const other = ADLMessageCollection.new$();
  const seen: string[] = [];
  onJavaNotify(log, () => seen.push("log"));
  onJavaNotify(other, () => seen.push("other"));
  log.hasMessages();
  other.hasMessages();
  other.addMessage(LogMessage.new$IS(0, "o"));
  log.addMessage(LogMessage.new$IS(0, "l"));
  assert.deepEqual(seen, ["other", "log"]);
  reinitializeClasses();
  assert.notEqual(DetailedLogMessageCollection.getInstance(), log, "fresh statics: a new singleton, as a new class loader gives");
});
