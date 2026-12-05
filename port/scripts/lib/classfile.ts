/**
 * Minimal Java class-file reader (JVMS chapter 4) for the ledger: class name, super class, interfaces,
 * access flags, fields, methods (with descriptors and synthetic status) and every class referenced from
 * the constant pool or from descriptors. Enough for classes compiled for Java 1.2 (major 46) and later.
 */

export interface MemberInfo {
  name: string;
  descriptor: string;
  access: number;
  synthetic: boolean;
  /**
   * The method's exception table (Code attribute), in table order: one entry per protected range, so a
   * catch clause javac split around a jump has several entries with the same handlerPc. catchType is
   * the caught class with slashes, or null for an "any" entry (finally, synchronized). Empty for fields
   * and for methods without code.
   */
  handlers: { startPc: number; endPc: number; handlerPc: number; catchType: string | null }[];
  /** The method's bytecode (the Code attribute's code array), or null for fields and methods without code. */
  code: Uint8Array | null;
}

/** Resolves the constant-pool indexes that instructions carry (see scripts/lib/bytecode.ts). */
export interface ConstantPool {
  /** Fieldref / Methodref / InterfaceMethodref at index i. */
  memberRef(i: number): MemberRef | undefined;
  /** Class constant at index i: its name with slashes (an array descriptor for array classes). */
  className(i: number): string | undefined;
  /** String constant at index i: its value. */
  string(i: number): string | undefined;
}

export interface ClassInfo {
  name: string; // binary name with dots: org.adl.x.Y$Z
  superName: string | null;
  interfaces: string[];
  access: number;
  synthetic: boolean;
  major: number;
  minor: number;
  sourceFile: string | null;
  fields: MemberInfo[];
  methods: MemberInfo[];
  /** Classes named anywhere in the constant pool or in field/method descriptors (dots, no arrays). */
  references: string[];
  /** Values of the String constants (CONSTANT_String), sorted, unique. */
  strings: string[];
  /**
   * Every field and method the class's code refers to (CONSTANT_Fieldref / Methodref /
   * InterfaceMethodref), sorted, unique. javac emits one only for a member the code actually uses.
   */
  memberRefs: MemberRef[];
  pool: ConstantPool;
}

export interface MemberRef {
  kind: "field" | "method" | "imethod";
  /** Owner as the bytecode names it, slashes: java/lang/String (an array type for e.g. clone()). */
  owner: string;
  name: string;
  descriptor: string;
}

/** "java/lang/String.indexOf:(I)I" (methods) or "java/lang/System.out:Ljava/io/PrintStream;" (fields). */
export function memberRefKey(r: MemberRef): string {
  return `${r.owner}.${r.name}:${r.descriptor}`;
}

export const ACC_SYNTHETIC = 0x1000;

/** Decodes JVM "modified UTF-8" (JVMS 4.4.7). */
function modifiedUtf8(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; ) {
    const x = b[i++];
    if ((x & 0x80) === 0) s += String.fromCharCode(x);
    else if ((x & 0xe0) === 0xc0) s += String.fromCharCode(((x & 0x1f) << 6) | (b[i++] & 0x3f));
    else {
      const y = b[i++];
      const z = b[i++];
      s += String.fromCharCode(((x & 0x0f) << 12) | ((y & 0x3f) << 6) | (z & 0x3f));
    }
  }
  return s;
}

/** Class names inside a field or method descriptor, e.g. "(Ljava/lang/String;[I)Lorg/adl/X;". */
export function descriptorClasses(desc: string): string[] {
  const out: string[] = [];
  const re = /L([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(desc)) !== null) out.push(m[1].replace(/\//g, "."));
  return out;
}

export function parseClass(bytes: Uint8Array): ClassInfo {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0;
  const u1 = () => bytes[p++];
  const u2 = () => {
    const r = v.getUint16(p);
    p += 2;
    return r;
  };
  const u4 = () => {
    const r = v.getUint32(p);
    p += 4;
    return r;
  };
  if (u4() !== 0xcafebabe) throw new Error("not a class file");
  const minor = u2();
  const major = u2();
  const n = u2();
  const utf8: (string | undefined)[] = new Array(n);
  const classIdx: number[] = [];
  const nameAndTypeDesc: number[] = [];
  const methodTypeDesc: number[] = [];
  const stringIdx: number[] = [];
  /** Fieldref / Methodref / InterfaceMethodref: [tag, class index, name-and-type index]. */
  const memberRefIdx: [number, number, number][] = [];
  /** The constant-pool index of each memberRefIdx entry, in the same order. */
  const memberRefSelf: number[] = [];
  /** String constants by their own index -> Utf8 index. */
  const stringSelf = new Map<number, number>();
  /** NameAndType constants by their own index: [name index, descriptor index]. */
  const nameAndType = new Map<number, [number, number]>();
  for (let i = 1; i < n; i++) {
    const tag = u1();
    switch (tag) {
      case 1: {
        const len = u2();
        utf8[i] = modifiedUtf8(bytes.subarray(p, p + len));
        p += len;
        break;
      }
      case 3:
      case 4:
        p += 4;
        break;
      case 5:
      case 6:
        p += 8;
        i++; // long and double take two slots
        break;
      case 7:
        classIdx.push(u2());
        break;
      case 8: {
        const s8 = u2();
        stringIdx.push(s8);
        stringSelf.set(i, s8);
        break;
      }
      case 16:
        methodTypeDesc.push(u2());
        break;
      case 9:
      case 10:
      case 11: {
        const cls = u2();
        memberRefIdx.push([tag, cls, u2()]);
        memberRefSelf.push(i);
        break;
      }
      case 12: {
        const name = u2();
        const desc = u2();
        nameAndTypeDesc.push(desc);
        nameAndType.set(i, [name, desc]);
        break;
      }
      case 15:
        p += 3;
        break;
      case 17:
      case 18:
        p += 4;
        break;
      case 19:
      case 20:
        p += 2;
        break;
      default:
        throw new Error(`unknown constant pool tag ${tag} at index ${i}`);
    }
  }
  const str = (i: number): string => {
    const s = utf8[i];
    if (s === undefined) throw new Error(`constant #${i} is not Utf8`);
    return s;
  };
  // Class constants point at Utf8 entries; resolve after the pool is fully read.
  const cpClassName = new Map<number, string>();
  {
    // re-walk to map each Class constant's own index -> name
    let q = 10;
    for (let i = 1; i < n; i++) {
      const tag = bytes[q++];
      if (tag === 1) {
        q += 2 + v.getUint16(q);
      } else if (tag === 7) {
        cpClassName.set(i, str(v.getUint16(q)));
        q += 2;
      } else if (tag === 3 || tag === 4 || tag === 9 || tag === 10 || tag === 11 || tag === 12 || tag === 17 || tag === 18) q += 4;
      else if (tag === 5 || tag === 6) {
        q += 8;
        i++;
      } else if (tag === 8 || tag === 16 || tag === 19 || tag === 20) q += 2;
      else if (tag === 15) q += 3;
    }
  }
  const access = u2();
  const thisName = cpClassName.get(u2())!;
  const superIdx = u2();
  const superName = superIdx === 0 ? null : cpClassName.get(superIdx)!;
  const ifaceCount = u2();
  const interfaces: string[] = [];
  for (let i = 0; i < ifaceCount; i++) interfaces.push(cpClassName.get(u2())!.replace(/\//g, "."));

  const readAttrs = (onAttr?: (name: string, start: number, len: number) => void): boolean => {
    let synthetic = false;
    const count = u2();
    for (let i = 0; i < count; i++) {
      const name = str(u2());
      const len = u4();
      if (name === "Synthetic") synthetic = true;
      onAttr?.(name, p, len);
      p += len;
    }
    return synthetic;
  };
  const readMembers = (): MemberInfo[] => {
    const count = u2();
    const out: MemberInfo[] = [];
    for (let i = 0; i < count; i++) {
      const acc = u2();
      const name = str(u2());
      const descriptor = str(u2());
      const handlers: MemberInfo["handlers"] = [];
      let code: Uint8Array | null = null;
      const synAttr = readAttrs((attr, start) => {
        if (attr !== "Code") return;
        // Code: max_stack u2, max_locals u2, code_length u4, code, exception_table_length u2, then
        // {start_pc, end_pc, handler_pc, catch_type} u2 each (JVMS 4.7.3).
        let q = start + 4;
        code = bytes.subarray(q + 4, q + 4 + v.getUint32(q));
        q += 4 + v.getUint32(q);
        const n = v.getUint16(q);
        q += 2;
        for (let k = 0; k < n; k++, q += 8) {
          const ct = v.getUint16(q + 6);
          handlers.push({ startPc: v.getUint16(q), endPc: v.getUint16(q + 2), handlerPc: v.getUint16(q + 4), catchType: ct === 0 ? null : cpClassName.get(ct)! });
        }
      });
      out.push({ name, descriptor, access: acc, synthetic: synAttr || (acc & ACC_SYNTHETIC) !== 0, handlers, code });
    }
    return out;
  };
  const fields = readMembers();
  const methods = readMembers();
  let sourceFile: string | null = null;
  const classSynthetic = readAttrs((name, start) => {
    if (name === "SourceFile") sourceFile = str(v.getUint16(start));
  });

  const refs = new Set<string>();
  for (const idx of classIdx) {
    const nm = str(idx);
    if (nm.startsWith("[")) {
      for (const c of descriptorClasses(nm)) refs.add(c);
      continue;
    }
    refs.add(nm.replace(/\//g, "."));
  }
  for (const idx of [...nameAndTypeDesc, ...methodTypeDesc]) for (const c of descriptorClasses(str(idx))) refs.add(c);
  for (const m of [...fields, ...methods]) for (const c of descriptorClasses(m.descriptor)) refs.add(c);
  const self = thisName.replace(/\//g, ".");
  refs.delete(self);

  const memberRefs = new Map<string, MemberRef>();
  const memberRefAt = new Map<number, MemberRef>();
  for (const [k, [tag, clsIdx, natIdx]] of memberRefIdx.entries()) {
    const owner = cpClassName.get(clsIdx);
    const nat = nameAndType.get(natIdx);
    if (owner === undefined || nat === undefined) throw new Error(`member reference with a bad class or name-and-type index`);
    const r: MemberRef = { kind: tag === 9 ? "field" : tag === 10 ? "method" : "imethod", owner, name: str(nat[0]), descriptor: str(nat[1]) };
    memberRefs.set(`${r.kind} ${memberRefKey(r)}`, r);
    memberRefAt.set(memberRefSelf[k], r);
  }
  const pool: ConstantPool = {
    memberRef: (i) => memberRefAt.get(i),
    className: (i) => cpClassName.get(i),
    string: (i) => (stringSelf.has(i) ? str(stringSelf.get(i)!) : undefined),
  };

  return {
    name: self,
    superName: superName === null ? null : superName.replace(/\//g, "."),
    interfaces,
    access,
    synthetic: classSynthetic || (access & ACC_SYNTHETIC) !== 0,
    major,
    minor,
    sourceFile,
    fields,
    methods,
    references: [...refs].sort(),
    strings: [...new Set(stringIdx.map(str))].sort(),
    memberRefs: [...memberRefs.keys()].sort().map((k) => memberRefs.get(k)!),
    pool,
  };
}
