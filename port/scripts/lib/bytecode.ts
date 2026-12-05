/**
 * Minimal JVM instruction decoder (JVMS chapter 6): splits a Code attribute's code array into instructions
 * and gives the constant-pool index of those that carry one. Enough for reachability over the original
 * jars (scripts/joda-slice.ts); it does not interpret operands other than constant-pool indexes.
 */

export interface Insn {
  pc: number;
  op: number;
  /** Constant-pool index, for ldc/ldc_w/ldc2_w, field and method instructions, new, anewarray, checkcast, instanceof, multianewarray. */
  cp?: number;
}

export const OP = {
  ldc: 0x12,
  ldc_w: 0x13,
  ldc2_w: 0x14,
  getstatic: 0xb2,
  putstatic: 0xb3,
  getfield: 0xb4,
  putfield: 0xb5,
  invokevirtual: 0xb6,
  invokespecial: 0xb7,
  invokestatic: 0xb8,
  invokeinterface: 0xb9,
  invokedynamic: 0xba,
  new: 0xbb,
  anewarray: 0xbd,
  checkcast: 0xc0,
  instanceof: 0xc1,
  wide: 0xc4,
  multianewarray: 0xc5,
} as const;

/** Length of each fixed-length opcode (0 for the variable ones: tableswitch, lookupswitch, wide). */
const LENGTH: number[] = (() => {
  const t = new Array<number>(256).fill(-1);
  const set = (from: number, to: number, len: number) => {
    for (let o = from; o <= to; o++) t[o] = len;
  };
  set(0x00, 0x0f, 1); // nop .. dconst_1
  t[0x10] = 2; // bipush
  t[0x11] = 3; // sipush
  t[0x12] = 2; // ldc
  set(0x13, 0x14, 3); // ldc_w, ldc2_w
  set(0x15, 0x19, 2); // iload .. aload
  set(0x1a, 0x35, 1); // iload_0 .. saload
  set(0x36, 0x3a, 2); // istore .. astore
  set(0x3b, 0x83, 1); // istore_0 .. lxor
  t[0x84] = 3; // iinc
  set(0x85, 0x98, 1); // i2l .. dcmpg
  set(0x99, 0xa8, 3); // ifeq .. jsr
  t[0xa9] = 2; // ret
  t[0xaa] = 0; // tableswitch
  t[0xab] = 0; // lookupswitch
  set(0xac, 0xb1, 1); // ireturn .. return
  set(0xb2, 0xb8, 3); // getstatic .. invokestatic
  set(0xb9, 0xba, 5); // invokeinterface, invokedynamic
  t[0xbb] = 3; // new
  t[0xbc] = 2; // newarray
  t[0xbd] = 3; // anewarray
  set(0xbe, 0xbf, 1); // arraylength, athrow
  set(0xc0, 0xc1, 3); // checkcast, instanceof
  set(0xc2, 0xc3, 1); // monitorenter, monitorexit
  t[0xc4] = 0; // wide
  t[0xc5] = 4; // multianewarray
  set(0xc6, 0xc7, 3); // ifnull, ifnonnull
  set(0xc8, 0xc9, 5); // goto_w, jsr_w
  return t;
})();

const CP_OPS = new Set<number>([OP.ldc, OP.ldc_w, OP.ldc2_w, OP.getstatic, OP.putstatic, OP.getfield, OP.putfield, OP.invokevirtual, OP.invokespecial, OP.invokestatic, OP.invokeinterface, OP.invokedynamic, OP.new, OP.anewarray, OP.checkcast, OP.instanceof, OP.multianewarray]);

/** Decodes a whole code array; throws if an opcode is undefined or an instruction runs past the end. */
export function decode(code: Uint8Array): Insn[] {
  const v = new DataView(code.buffer, code.byteOffset, code.byteLength);
  const out: Insn[] = [];
  let pc = 0;
  while (pc < code.length) {
    const op = code[pc];
    let len = LENGTH[op];
    if (len === -1) throw new Error(`undefined opcode 0x${op.toString(16)} at pc ${pc}`);
    if (op === 0xaa || op === 0xab) {
      const base = pc + 1 + ((4 - ((pc + 1) % 4)) % 4); // operands start 4-byte aligned
      if (op === 0xaa) {
        const low = v.getInt32(base + 4);
        const high = v.getInt32(base + 8);
        len = base + 12 + (high - low + 1) * 4 - pc;
      } else {
        const pairs = v.getInt32(base + 4);
        len = base + 8 + pairs * 8 - pc;
      }
    } else if (op === OP.wide) {
      len = code[pc + 1] === 0x84 ? 6 : 4;
    }
    if (pc + len > code.length) throw new Error(`instruction 0x${op.toString(16)} at pc ${pc} runs past the end (${code.length})`);
    const insn: Insn = { pc, op };
    if (CP_OPS.has(op)) insn.cp = op === OP.ldc ? code[pc + 1] : v.getUint16(pc + 1);
    out.push(insn);
    pc += len;
  }
  return out;
}
