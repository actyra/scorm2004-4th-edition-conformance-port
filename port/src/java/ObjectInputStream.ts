/**
 * java.io.ObjectInputStream, as far as LMSInfo reads the carried LMSTestCases.obj (LMSInfo$PrivilegedReadFile:
 * new ObjectInputStream(getClass().getResourceAsStream("LMSTestCases.obj")).readObject()).
 *
 * The stream (2,356,510 bytes, protocol version 5) holds four classes: java.util.HashMap and
 * java.util.ArrayList, which write their own data (SC_SERIALIZABLE | SC_WRITE_METHOD), and ADL's LMSTestCase
 * and Activity (SC_SERIALIZABLE, default fields only), none with a serializable superclass. Their
 * serialVersionUIDs are pinned below as the stream gives them: the two ADL classes declare none, so theirs is
 * the JVM's computed default, and the original reading the same bytes without InvalidClassException (the
 * LMSInfo replay) is the evidence that the classes match. Read as the Java 8 ObjectInputStream reads it:
 * - Handles are numbered from 0x7e0000 in the order the reader assigns them: a class descriptor before its
 *   field type strings (readNonProxyDesc assigns, then reads the descriptor), an object before its field
 *   values (readOrdinaryObject), so a back reference to an object still being read is that same object.
 * - An ADL object is made without running any of its constructors, as deserialization runs only the no-arg
 *   constructor of the first non-serializable superclass (Object): a plain `new C()`, whose fields hold the
 *   Java defaults, then each field the descriptor lists is assigned, primitives first, then objects, in the
 *   descriptor's order, which is the order they were written in. A field the class does not have is refused.
 * - HashMap: its fields loadFactor and threshold, then block data holding the bucket count and the mapping
 *   count, then the keys and values, then TC_ENDBLOCKDATA; the map is rebuilt by JavaHashMap.fromStream,
 *   whose order follows the profile's HashMap.readObject. ArrayList: its field size, then block data holding
 *   the capacity (ignored), then size elements, then TC_ENDBLOCKDATA.
 * - Strings: TC_STRING and TC_LONGSTRING (a two-byte or an eight-byte length, then modified UTF-8); the
 *   stream holds some of more than 65,535 bytes.
 * Anything else a stream can hold (other classes or UIDs, proxies, enums, arrays, resets,
 * exceptions, class annotations, block data where an object is expected) is refused with a plain Error, not a
 * Java exception, so that no handler in the translated code can catch it and carry on as if the original
 * had failed the same way. So are a header other than AC ED 00 05 and a back reference to a collection still
 * being read, which the carried stream does not hold either.
 */
import { JavaArrayList } from "./collections.ts";
import { classForName } from "./classes.ts";
import { JavaHashMap } from "./HashMap.ts";
import { JavaDataInputStream } from "./io.ts";
import type { JavaInputStream } from "./io.ts";
import { deref } from "./runtime.ts";

const TC_NULL = 0x70;
const TC_REFERENCE = 0x71;
const TC_CLASSDESC = 0x72;
const TC_OBJECT = 0x73;
const TC_STRING = 0x74;
const TC_BLOCKDATA = 0x77;
const TC_ENDBLOCKDATA = 0x78;
const TC_LONGSTRING = 0x7c;
const BASE_WIRE_HANDLE = 0x7e0000;

/** The classes the carried stream holds: serialVersionUID and descriptor flags, as the stream gives them. */
const KNOWN: ReadonlyMap<string, { uid: bigint; flags: number }> = new Map([
  ["java.util.HashMap", { uid: 362498820763181265n, flags: 0x03 }],
  ["java.util.ArrayList", { uid: 8683452581122892189n, flags: 0x03 }],
  ["org.adl.testsuite.rte.lms.testcase.LMSTestCase", { uid: 5750222465605340649n, flags: 0x02 }],
  ["org.adl.testsuite.rte.lms.testcase.Activity", { uid: -5736243584321869773n, flags: 0x02 }],
]);

interface FieldDesc {
  code: string;
  name: string;
}
class ClassDesc {
  readonly name: string;
  readonly fields: readonly FieldDesc[];
  constructor(name: string, fields: readonly FieldDesc[]) {
    this.name = name;
    this.fields = fields;
  }
}
/** The handle of a HashMap or ArrayList whose data is still being read. */
const INCOMPLETE: unique symbol = Symbol("incomplete");

function refuse(what: string): never {
  throw new Error(`ObjectInputStream: ${what} is not supported by the port (LMSTestCases.obj holds none)`);
}

export class JavaObjectInputStream {
  private readonly in: JavaDataInputStream;
  private readonly handles: unknown[] = [];
  /** Bytes left in the current block data record. */
  private blockLeft = 0;

  private constructor(input: JavaInputStream) {
    this.in = JavaDataInputStream.new$O(input);
  }

  /** new ObjectInputStream(in): reads the stream header; a null stream is a NullPointerException there. */
  static new$O(input: JavaInputStream | null): JavaObjectInputStream {
    const s = new JavaObjectInputStream(deref(input));
    const magic = s.in.readUnsignedShort();
    const version = s.in.readUnsignedShort();
    if (magic !== 0xaced || version !== 5) refuse(`the stream header ${magic.toString(16)} ${version}`);
    return s;
  }

  /** readObject(): the next object in the stream. */
  readObject(): unknown {
    if (this.blockLeft !== 0) refuse("block data where an object is expected");
    const tc = this.in.readUnsignedByte();
    if (tc === TC_NULL) return null;
    if (tc === TC_REFERENCE) return this.reference();
    if (tc === TC_STRING) return this.string();
    if (tc === TC_LONGSTRING) return this.longString();
    if (tc === TC_OBJECT) return this.ordinaryObject();
    return refuse(`type code 0x${tc.toString(16)}`);
  }

  /** TC_LONGSTRING: an eight-byte length, then modified UTF-8 (a string of more than 65,535 bytes). */
  private longString(): string {
    const utflen = this.in.readLong();
    if (utflen > 0x7fffffffn) refuse(`a string of ${utflen} bytes`);
    const s = this.in.readUTFBody(Number(utflen));
    this.handles.push(s);
    return s;
  }

  private reference(): unknown {
    const h = this.handles[this.in.readInt() - BASE_WIRE_HANDLE];
    if (h === INCOMPLETE) refuse("a back reference to a collection still being read");
    return h;
  }

  private string(): string {
    const s = this.in.readUTF();
    this.handles.push(s);
    return s;
  }

  /** A field's type string: TC_STRING or a back reference to one (readTypeString). */
  private typeString(): string {
    const tc = this.in.readUnsignedByte();
    if (tc === TC_STRING) return this.string();
    const h = tc === TC_REFERENCE ? this.reference() : refuse(`type code 0x${tc.toString(16)} for a field type`);
    return typeof h === "string" ? h : refuse("a field type that is not a string");
  }

  private classDesc(): ClassDesc | null {
    const tc = this.in.readUnsignedByte();
    if (tc === TC_NULL) return null;
    if (tc === TC_REFERENCE) {
      const h = this.reference();
      return h instanceof ClassDesc ? h : refuse("a class descriptor reference to something else");
    }
    if (tc !== TC_CLASSDESC) refuse(`type code 0x${tc.toString(16)} for a class descriptor`);
    const handle = this.handles.length;
    this.handles.push(null);
    const name = this.in.readUTF();
    const uid = this.in.readLong();
    const flags = this.in.readUnsignedByte();
    const known = KNOWN.get(name);
    if (known === undefined || known.uid !== uid || known.flags !== flags) refuse(`the class ${name} (serialVersionUID ${uid}, flags ${flags})`);
    const fields: FieldDesc[] = [];
    const n = this.in.readUnsignedShort();
    for (let i = 0; i < n; i++) {
      const code = String.fromCharCode(this.in.readUnsignedByte());
      const fieldName = this.in.readUTF();
      if (code === "L" || code === "[") this.typeString();
      fields.push({ code, name: fieldName });
    }
    if (this.in.readUnsignedByte() !== TC_ENDBLOCKDATA) refuse(`a class annotation on ${name}`);
    if (this.classDesc() !== null) refuse(`a serializable superclass of ${name}`);
    const desc = new ClassDesc(name, fields);
    this.handles[handle] = desc;
    return desc;
  }

  private ordinaryObject(): unknown {
    const desc = this.classDesc() ?? refuse("an object without a class descriptor");
    if (desc.name === "java.util.HashMap") return this.hashMap(desc);
    if (desc.name === "java.util.ArrayList") return this.arrayList(desc);
    const c = (classForName(desc.name) ?? refuse(`the class ${desc.name}, not loaded,`)) as unknown as new () => Record<string, unknown>;
    const o = new c();
    this.handles.push(o);
    const values = this.fieldValues(desc);
    for (const f of desc.fields) {
      if (!Object.prototype.hasOwnProperty.call(o, f.name)) refuse(`the field ${desc.name}.${f.name}, which the class does not have,`);
      o[f.name] = values.get(f.name);
    }
    return o;
  }

  /** defaultReadFields: the primitive values in descriptor order, then the objects in descriptor order. */
  private fieldValues(desc: ClassDesc): Map<string, unknown> {
    const values = new Map<string, unknown>();
    for (const f of desc.fields) {
      if (f.code === "Z") values.set(f.name, this.in.readBoolean());
      else if (f.code === "I") values.set(f.name, this.in.readInt());
      else if (f.code === "F") values.set(f.name, new DataView(Int32Array.of(this.in.readInt()).buffer).getFloat32(0, true));
      else if (f.code !== "L" && f.code !== "[") refuse(`a field of type ${f.code}`);
    }
    for (const f of desc.fields) if (f.code === "L" || f.code === "[") values.set(f.name, this.readObject());
    return values;
  }

  /** readInt() in block data mode: from the current TC_BLOCKDATA record, reading its header when one is due. */
  private blockInt(): number {
    if (this.blockLeft === 0) {
      if (this.in.readUnsignedByte() !== TC_BLOCKDATA) refuse("custom data other than a short block data record");
      this.blockLeft = this.in.readUnsignedByte();
    }
    if (this.blockLeft < 4) refuse("an int split across block data records");
    this.blockLeft -= 4;
    return this.in.readInt();
  }

  /** The end of a class's custom data: TC_ENDBLOCKDATA, with nothing of the block left unread. */
  private endBlock(): void {
    if (this.blockLeft !== 0 || this.in.readUnsignedByte() !== TC_ENDBLOCKDATA) refuse("unread custom data");
  }

  private hashMap(desc: ClassDesc): JavaHashMap<unknown, unknown> {
    const handle = this.handles.length;
    this.handles.push(INCOMPLETE);
    const fields = this.fieldValues(desc);
    const buckets = this.blockInt();
    const mappings = this.blockInt();
    const entries: [unknown, unknown][] = [];
    for (let i = 0; i < mappings; i++) {
      const k = this.readObject();
      entries.push([k, this.readObject()]);
    }
    this.endBlock();
    const m = JavaHashMap.fromStream(fields.get("loadFactor") as number, fields.get("threshold") as number, buckets, entries);
    this.handles[handle] = m;
    return m;
  }

  private arrayList(desc: ClassDesc): JavaArrayList<unknown> {
    const handle = this.handles.length;
    this.handles.push(INCOMPLETE);
    const size = this.fieldValues(desc).get("size") as number;
    this.blockInt();
    const list = JavaArrayList.new$<unknown>();
    for (let i = 0; i < size; i++) list.add(this.readObject());
    this.endBlock();
    this.handles[handle] = list;
    return list;
  }
}
