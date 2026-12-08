/**
 * MessageCollection.hasMessages() and addMessage() through Object.wait()/notify() as src/java/monitor.ts
 * carries them (translation-conventions.md section 5). The JVM oracle cannot record this path:
 * hasMessages() on an empty queue blocks in wait() until another thread adds a message, so the call
 * scenarios (oracle/scenarios/scorm-2004-dm.ts) call it only with a message queued. What is checked here is
 * the host contract the translation relies on, as test/monitor.test.ts checks it for ADLMessageCollection:
 * the waiting state is kept, the next addMessage() wakes the registered waker exactly once, and only while
 * someone is waiting.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { onJavaNotify } from "../src/java/monitor.ts";
import { reinitializeClasses } from "../src/java/classes.ts";
import { MessageCollection } from "../src/org/adl/util/MessageCollection.ts";
import { LogMessage } from "../src/org/adl/util/LogMessage.ts";

const waiting = (mc: MessageCollection): boolean => (mc as unknown as { mDetailedLogWriterIsWaiting: boolean }).mDetailedLogWriterIsWaiting;

test("hasMessages() on an empty queue returns false at once and leaves the writer marked as waiting", () => {
  reinitializeClasses();
  const mc = MessageCollection.getInstance()!;
  let woken = 0;
  onJavaNotify(mc, () => woken++);
  assert.equal(waiting(mc), false);
  assert.equal(mc.hasMessages(), false);
  assert.equal(waiting(mc), true);
  assert.equal(woken, 0, "waiting wakes nobody");
  onJavaNotify(mc, null);
});

test("the next addMessage() wakes the waker once, after the message is queued, and clears the flag", () => {
  reinitializeClasses();
  const mc = MessageCollection.getInstance()!;
  const wakes: boolean[] = [];
  onJavaNotify(mc, () => wakes.push(mc.hasMessages()));
  assert.equal(mc.hasMessages(), false);
  mc.addMessage(LogMessage.new$IS(1, "first"));
  assert.deepEqual(wakes, [true], "woken with the message already in the queue, as notify() follows add()");
  assert.equal(waiting(mc), false);
  mc.addMessage(LogMessage.new$IS(1, "second"));
  assert.deepEqual(wakes, [true], "no writer waiting: no wake-up");
  assert.equal(mc.getMessage()!.getMessageText(), "first");
  assert.equal(mc.getMessage()!.getMessageText(), "second");
  assert.equal(mc.hasMessages(), false);
  mc.addMessage(null);
  assert.deepEqual(wakes, [true, true], "waiting again after the queue ran dry: woken again");
  onJavaNotify(mc, null);
});

test("a fresh class initialization gives a new singleton with a new, empty queue", () => {
  reinitializeClasses();
  const a = MessageCollection.getInstance()!;
  a.addMessage(LogMessage.new$IS(0, "x"));
  assert.equal(a.hasMessages(), true);
  reinitializeClasses();
  const b = MessageCollection.getInstance()!;
  assert.notEqual(a, b);
  assert.equal(b.hasMessages(), false, "the constructor replaces the static queue");
});
