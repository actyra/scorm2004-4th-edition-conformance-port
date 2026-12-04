// @port java:org.adl.logging.ADLMessageCollection
// Translated from port/decompiled/cfr/util/org/adl/logging/ADLMessageCollection.java (identical in the
// testsuiteutil jar). `synchronized` has no effect on one thread; wait() and notify() go through
// src/java/monitor.ts, which says how the waiting writer is woken.
import { JavaLinkedList } from "../../../java/collections.ts";
import { javaNotify, javaWait } from "../../../java/monitor.ts";
import { registerClass } from "../../../java/classes.ts";
import { caught } from "../../../java/runtime.ts";
import type { LogMessage } from "../util/LogMessage.ts";

export class ADLMessageCollection {
  static readonly $javaName: string = "org.adl.logging.ADLMessageCollection";

  // @port java:org.adl.logging.ADLMessageCollection#mMessages:Ljava/util/LinkedList;
  private mMessages: JavaLinkedList<LogMessage | null> | null = null;
  // @port java:org.adl.logging.ADLMessageCollection#mLogWriterIsWaiting:Z
  private mLogWriterIsWaiting: boolean = false;

  // @port java:org.adl.logging.ADLMessageCollection#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mMessages = new JavaLinkedList<LogMessage | null>();
    this.mLogWriterIsWaiting = false;
  }
  static new$(): ADLMessageCollection {
    const o = new ADLMessageCollection();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.ADLMessageCollection#addMessage(Lorg/adl/util/LogMessage;)V
  addMessage(logMessage: LogMessage | null): void {
    this.mMessages!.add(logMessage);
    if (this.mLogWriterIsWaiting) {
      javaNotify(this); // this.notify()
      this.mLogWriterIsWaiting = false;
    }
  }

  // @port java:org.adl.logging.ADLMessageCollection#getMessage()Lorg/adl/util/LogMessage;
  getMessage(): LogMessage | null {
    return this.mMessages!.removeFirst(); // (LogMessage): cannot fail, translation-conventions.md section 4 "Casts", site C2
  }

  // @port java:org.adl.logging.ADLMessageCollection#hasMessages()Z
  hasMessages(): boolean {
    if (this.mMessages!.size() <= 0) {
      try {
        this.mLogWriterIsWaiting = true;
        javaWait(this);
        // Dead in the original: the empty InterruptedException handler. ADL never interrupts its log writer thread, and javaWait here returns at once and throws nothing.
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "InterruptedException"); }
    }
    return this.mMessages!.size() > 0;
  }

  // @port java:org.adl.logging.ADLMessageCollection#getSize()I
  getSize(): number {
    return this.mMessages!.size();
  }
}

registerClass(ADLMessageCollection);
