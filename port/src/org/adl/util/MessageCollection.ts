// @port java:org.adl.util.MessageCollection
// Translated from port/decompiled/cfr/util/org/adl/util/MessageCollection.java. Compared with Vineflower
// method by method (2026-12-06): the same statements; Vineflower writes hasMessages' handlers as two catch
// clauses, here one Exception catch dispatched with isJava (InterruptedException is an Exception, so the
// same handler runs). `synchronized` has no effect on one thread; wait() and notify() go through
// src/java/monitor.ts, as in ADLMessageCollection.
//
// What the Test Suite reaches: SCORM_2004_DM.confirmUniqueness calls pause(true) and pause(false), and
// SCORTETester reads size(), get(i) and clear(). Nothing in the jars calls add, addMessage, getMessage,
// hasMessages, getByType or setMessageTypeProperties, so mMessages is always empty there; the call
// scenarios (oracle/scenarios/scorm-2004-dm.ts) still drive every public method against the jar.
//
// Kept as the original has it: mMessageTypeProperties is never assigned (no constructor or method writes
// it), so add(Collection) while accepting, getByType() and setMessageTypeProperties() always throw
// NullPointerException at its first use; with mAccept false, add(Collection) returns false untouched.
// The constructor assigns the static mAllMessages, so the one instance <clinit> makes owns it.
import { JavaLinkedList } from "../../../java/collections.ts";
import { javaNotify, javaWait } from "../../../java/monitor.ts";
import { registerClass } from "../../../java/classes.ts";
import { JavaVector, caught, isJava } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import type { LogMessage } from "./LogMessage.ts";

/** A java.util.Collection as Vector(Collection) reads it: through toArray(). */
type JavaCollection = { toArray(): unknown[] };

export class MessageCollection {
  static readonly $javaName: string = "org.adl.util.MessageCollection";

  // @port java:org.adl.util.MessageCollection#mAllMessages:Ljava/util/LinkedList;
  private static mAllMessages: JavaLinkedList<LogMessage | null> | null = null;
  // @port java:org.adl.util.MessageCollection#mInstance:Lorg/adl/util/MessageCollection;
  private static mInstance: MessageCollection | null = null;
  // @port java:org.adl.util.MessageCollection#mAccept:Z
  private mAccept: boolean = false;
  // @port java:org.adl.util.MessageCollection#mDetailedLogWriterIsWaiting:Z
  private mDetailedLogWriterIsWaiting: boolean = false;
  // @port java:org.adl.util.MessageCollection#mMessages:Ljava/util/Vector;
  private mMessages: JavaVector<LogMessage | null> | null = null;
  // @port java:org.adl.util.MessageCollection#mMessageTypeProperties:Ljava/util/Vector;
  private mMessageTypeProperties: JavaVector<number | null> | null = null;

  // @port java:org.adl.util.MessageCollection#<clinit>()V
  static $clinit(): void {
    MessageCollection.mInstance = MessageCollection.new$();
  }

  // @port java:org.adl.util.MessageCollection#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mAccept = true;
    this.mDetailedLogWriterIsWaiting = false;
    this.mMessages = new JavaVector<LogMessage | null>();
    MessageCollection.mAllMessages = new JavaLinkedList<LogMessage | null>();
  }
  private static new$(): MessageCollection {
    const o = new MessageCollection();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.MessageCollection#getInstance()Lorg/adl/util/MessageCollection;
  static getInstance(): MessageCollection | null {
    return MessageCollection.mInstance;
  }

  // @port java:org.adl.util.MessageCollection#add(Ljava/util/Collection;)Z
  add$Collection(collection: JavaCollection | null): boolean {
    let bl = false;
    if (this.mAccept) {
      bl = true;
      const vector = JavaVector.new$Collection<LogMessage | null>(collection as { toArray(): (LogMessage | null)[] } | null);
      const n = vector.size();
      const n2 = this.mMessageTypeProperties!.size();
      // Dead in the original: mMessageTypeProperties is never assigned (see the header), so the line above has already thrown NullPointerException.
      /* node:coverage ignore next */
      block0: for (let i = 0; i < n; ++i) { const logMessage = vector.get(i)!; const n3 = logMessage.getMessageType(); for (let j = 0; j < n2; ++j) { const n4 = this.mMessageTypeProperties!.get(j)!; if (n3 !== n4) continue; bl = vector.add(logMessage) && bl; continue block0; } } }
    return bl;
  }

  // @port java:org.adl.util.MessageCollection#add(Lorg/adl/util/LogMessage;)V
  add$LogMessage(logMessage: LogMessage | null): void {
    this.mMessages!.add(logMessage);
  }

  // @port java:org.adl.util.MessageCollection#addMessage(Lorg/adl/util/LogMessage;)V
  addMessage(logMessage: LogMessage | null): void {
    MessageCollection.mAllMessages!.add(logMessage);
    if (this.mDetailedLogWriterIsWaiting) {
      javaNotify(this); // this.notify()
      this.mDetailedLogWriterIsWaiting = false;
    }
  }

  // @port java:org.adl.util.MessageCollection#clear()V
  clear(): void {
    this.mAccept = true;
    this.mMessages!.clear();
  }

  // @port java:org.adl.util.MessageCollection#get(I)Lorg/adl/util/LogMessage;
  get(n: number): LogMessage | null {
    return this.mMessages!.get(n); // (LogMessage): mMessages is private and filled only by add(LogMessage), translation-conventions.md section 4 "Casts", site C19
  }

  // @port java:org.adl.util.MessageCollection#getByType()Ljava/util/Collection;
  getByType(): JavaVector<LogMessage | null> {
    const vector = new JavaVector<LogMessage | null>();
    const n = this.mMessages!.size();
    const n2 = this.mMessageTypeProperties!.size();
    // Dead in the original: mMessageTypeProperties is never assigned (see the header), so the line above has already thrown NullPointerException.
    /* node:coverage ignore next */
    let bl = true; block0: for (let i = 0; i < n; ++i) { const logMessage = this.mMessages!.get(i)!; const n3 = logMessage.getMessageType(); for (let j = 0; j < n2; ++j) { const n4 = this.mMessageTypeProperties!.get(j)!; if (n3 !== n4) continue; bl = vector.add(logMessage) && bl; continue block0; } } if (bl) { this.clearMessageTypeProperties(); } return vector; }

  // @port java:org.adl.util.MessageCollection#getMessage()Lorg/adl/util/LogMessage;
  getMessage(): LogMessage | null {
    return MessageCollection.mAllMessages!.removeFirst(); // (LogMessage): mAllMessages is private and filled only by addMessage, site C19
  }

  // @port java:org.adl.util.MessageCollection#hasMessages()Z
  hasMessages(): boolean {
    if (MessageCollection.mAllMessages!.size() <= 0) {
      try {
        this.mDetailedLogWriterIsWaiting = true;
        javaWait(this);
        // Dead in the original: both handlers. hasMessages() is synchronized, so wait() cannot throw IllegalMonitorStateException, and no thread interrupts the caller (javaWait returns at once and throws nothing).
        /* node:coverage ignore next */
      } catch ($e) { const e = caught($e, "Exception"); if (isJava($e, "InterruptedException")) { System.out.println("InterruptedException in MessageCollection.hasMessages(): " + e.toString()); } else { System.out.println("Exception in MessageCollection.hasMessages():" + e.toString()); } }
    }
    return MessageCollection.mAllMessages!.size() > 0;
  }

  // @port java:org.adl.util.MessageCollection#isEmpty()Z
  isEmpty(): boolean {
    return this.mMessages!.isEmpty();
  }

  // @port java:org.adl.util.MessageCollection#pause(Z)V
  pause(bl: boolean): void {
    this.mAccept = !bl;
  }

  // @port java:org.adl.util.MessageCollection#setMessageTypeProperties(I)Z
  setMessageTypeProperties(n: number): boolean {
    return this.mMessageTypeProperties!.add(n); // new Integer(n)
  }

  // @port java:org.adl.util.MessageCollection#size()I
  size(): number {
    return this.mMessages!.size();
  }

  // @port java:org.adl.util.MessageCollection#clearMessageTypeProperties()V
  // Dead in the original: its only caller, getByType(), throws before the call (see the header).
  /* node:coverage ignore next */
  private clearMessageTypeProperties(): void { this.mMessageTypeProperties!.clear(); }
}

registerClass(MessageCollection);
