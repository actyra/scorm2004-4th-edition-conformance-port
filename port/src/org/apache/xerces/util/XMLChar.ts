/*
 * The Apache Software License, Version 1.1
 *
 *
 * Copyright (c) 1999-2002 The Apache Software Foundation.  All rights 
 * reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions
 * are met:
 *
 * 1. Redistributions of source code must retain the above copyright
 *    notice, this list of conditions and the following disclaimer. 
 *
 * 2. Redistributions in binary form must reproduce the above copyright
 *    notice, this list of conditions and the following disclaimer in
 *    the documentation and/or other materials provided with the
 *    distribution.
 *
 * 3. The end-user documentation included with the redistribution,
 *    if any, must include the following acknowledgment:  
 *       "This product includes software developed by the
 *        Apache Software Foundation (http://www.apache.org/)."
 *    Alternately, this acknowledgment may appear in the software itself,
 *    if and wherever such third-party acknowledgments normally appear.
 *
 * 4. The names "Xerces" and "Apache Software Foundation" must
 *    not be used to endorse or promote products derived from this
 *    software without prior written permission. For written 
 *    permission, please contact apache@apache.org.
 *
 * 5. Products derived from this software may not be called "Apache",
 *    nor may "Apache" appear in their name, without prior written
 *    permission of the Apache Software Foundation.
 *
 * THIS SOFTWARE IS PROVIDED ``AS IS'' AND ANY EXPRESSED OR IMPLIED
 * WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
 * OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED.  IN NO EVENT SHALL THE APACHE SOFTWARE FOUNDATION OR
 * ITS CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
 * SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
 * LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF
 * USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
 * ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT
 * OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF
 * SUCH DAMAGE.
 * ====================================================================
 *
 * This software consists of voluntary contributions made by many
 * individuals on behalf of the Apache Software Foundation and was
 * originally based on software copyright (c) 1999, International
 * Business Machines, Inc., http://www.ibm.com.  For more
 * information on the Apache Software Foundation, please see
 * <http://www.apache.org/>.
 */
// Derived from Apache Xerces-J 2.1.0, under the license above: translated to TypeScript, so changed from
// the original. License: third-party/xerces-j-2.1.0/LICENSE; see NOTICE.
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/XMLChar.java (Vineflower's text is the
// same).
//
// Split (translation-conventions.md section 2): the members step 2 needs, as scripts/sax-frontier.ts computes
// them (test/xerces-split.test.ts): the methods the SAX parse runs (oracle/sax-touched.json, #93) and what
// translated methods call, the encoding-name tests (#109) and the surrogate, markup, public id and name tests
// (#117); the static initializer and the CHARS table it builds. The slice's other three (isNCNameStart,
// isNCName, isValidNCName) wait for the schema validation of steps 6 and 7; until then the file has member
// tags only.
//
// CHARS is a Java byte[]: an Int8Array keeps the bytes signed, as (byte) casts them (MASK_NCNAME is the sign
// bit), and a read goes through at(), so a negative code point throws ArrayIndexOutOfBoundsException as the
// JVM's array read did. The MASK_ constants are folded by javac into every use, so the predicates use their
// values, as the bytecode does.
import { registerClass } from "../../../../java/classes.ts";
import { charCode } from "../../../../java/chars.ts";
import { at, deref } from "../../../../java/runtime.ts";

/** Valid characters: ranges, flagged MASK_VALID | MASK_CONTENT (nArray in CFR's text). */
const VALID: readonly number[] = [
  9, 10, 13, 13, 32, 55295, 57344, 65533,
];

/** Space characters, flagged MASK_SPACE (nArray2 in CFR's text). */
const SPACE: readonly number[] = [
  32, 9, 13, 10,
];

/** Name characters that do not start a name: '-' and '.' (nArray3 in CFR's text). */
const NAME: readonly number[] = [
  45, 46,
];

/** Name start characters outside the letter tables: ':' and '_' (nArray4 in CFR's text). */
const NAME_START: readonly number[] = [
  58, 95,
];

/** Public id characters, single (nArray5 in CFR's text). */
const PUBID: readonly number[] = [
  10, 13, 32, 33, 35, 36, 37, 61, 95,
];

/** Public id characters, ranges (nArray6 in CFR's text). */
const PUBID_RANGES: readonly number[] = [
  39, 59, 63, 90, 97, 122,
];

/** Letters, ranges (nArray7 in CFR's text). */
const LETTERS: readonly number[] = [
  65, 90, 97, 122, 192, 214, 216, 246, 248, 305, 308, 318, 321, 328, 330, 382, 384, 451, 461, 496, 500, 501, 506,
  535, 592, 680, 699, 705, 904, 906, 910, 929, 931, 974, 976, 982, 994, 1011, 1025, 1036, 1038, 1103, 1105, 1116,
  1118, 1153, 1168, 1220, 1223, 1224, 1227, 1228, 1232, 1259, 1262, 1269, 1272, 1273, 1329, 1366, 1377, 1414, 1488,
  1514, 1520, 1522, 1569, 1594, 1601, 1610, 1649, 1719, 1722, 1726, 1728, 1742, 1744, 1747, 1765, 1766, 2309, 2361,
  2392, 2401, 2437, 2444, 2447, 2448, 2451, 2472, 2474, 2480, 2486, 2489, 2524, 2525, 2527, 2529, 2544, 2545, 2565,
  2570, 2575, 2576, 2579, 2600, 2602, 2608, 2610, 2611, 2613, 2614, 2616, 2617, 2649, 2652, 2674, 2676, 2693, 2699,
  2703, 2705, 2707, 2728, 2730, 2736, 2738, 2739, 2741, 2745, 2821, 2828, 2831, 2832, 2835, 2856, 2858, 2864, 2866,
  2867, 2870, 2873, 2908, 2909, 2911, 2913, 2949, 2954, 2958, 2960, 2962, 2965, 2969, 2970, 2974, 2975, 2979, 2980,
  2984, 2986, 2990, 2997, 2999, 3001, 3077, 3084, 3086, 3088, 3090, 3112, 3114, 3123, 3125, 3129, 3168, 3169, 3205,
  3212, 3214, 3216, 3218, 3240, 3242, 3251, 3253, 3257, 3296, 3297, 3333, 3340, 3342, 3344, 3346, 3368, 3370, 3385,
  3424, 3425, 3585, 3630, 3634, 3635, 3648, 3653, 3713, 3714, 3719, 3720, 3732, 3735, 3737, 3743, 3745, 3747, 3754,
  3755, 3757, 3758, 3762, 3763, 3776, 3780, 3904, 3911, 3913, 3945, 4256, 4293, 4304, 4342, 4354, 4355, 4357, 4359,
  4363, 4364, 4366, 4370, 4436, 4437, 4447, 4449, 4461, 4462, 4466, 4467, 4526, 4527, 4535, 4536, 4540, 4546, 7680,
  7835, 7840, 7929, 7936, 7957, 7960, 7965, 7968, 8005, 8008, 8013, 8016, 8023, 8031, 8061, 8064, 8116, 8118, 8124,
  8130, 8132, 8134, 8140, 8144, 8147, 8150, 8155, 8160, 8172, 8178, 8180, 8182, 8188, 8490, 8491, 8576, 8578, 12353,
  12436, 12449, 12538, 12549, 12588, 44032, 55203, 12321, 12329, 19968, 40869,
];

/** Letters, single (nArray8 in CFR's text). */
const LETTERS_SINGLE: readonly number[] = [
  902, 908, 986, 988, 990, 992, 1369, 1749, 2365, 2482, 2654, 2701, 2749, 2784, 2877, 2972, 3294, 3632, 3716, 3722,
  3725, 3749, 3751, 3760, 3773, 4352, 4361, 4412, 4414, 4416, 4428, 4430, 4432, 4441, 4451, 4453, 4455, 4457, 4469,
  4510, 4520, 4523, 4538, 4587, 4592, 4601, 8025, 8027, 8029, 8126, 8486, 8494, 12295,
];

/** Combining characters, ranges (nArray9 in CFR's text). */
const COMBINING: readonly number[] = [
  768, 837, 864, 865, 1155, 1158, 1425, 1441, 1443, 1465, 1467, 1469, 1473, 1474, 1611, 1618, 1750, 1756, 1757,
  1759, 1760, 1764, 1767, 1768, 1770, 1773, 2305, 2307, 2366, 2380, 2385, 2388, 2402, 2403, 2433, 2435, 2496, 2500,
  2503, 2504, 2507, 2509, 2530, 2531, 2624, 2626, 2631, 2632, 2635, 2637, 2672, 2673, 2689, 2691, 2750, 2757, 2759,
  2761, 2763, 2765, 2817, 2819, 2878, 2883, 2887, 2888, 2891, 2893, 2902, 2903, 2946, 2947, 3006, 3010, 3014, 3016,
  3018, 3021, 3073, 3075, 3134, 3140, 3142, 3144, 3146, 3149, 3157, 3158, 3202, 3203, 3262, 3268, 3270, 3272, 3274,
  3277, 3285, 3286, 3330, 3331, 3390, 3395, 3398, 3400, 3402, 3405, 3636, 3642, 3655, 3662, 3764, 3769, 3771, 3772,
  3784, 3789, 3864, 3865, 3953, 3972, 3974, 3979, 3984, 3989, 3993, 4013, 4017, 4023, 8400, 8412, 12330, 12335,
];

/** Combining characters, single (nArray10 in CFR's text). */
const COMBINING_SINGLE: readonly number[] = [
  1471, 1476, 1648, 2364, 2381, 2492, 2494, 2495, 2519, 2562, 2620, 2622, 2623, 2748, 2876, 3031, 3415, 3633, 3761,
  3893, 3895, 3897, 3902, 3903, 3991, 4025, 8417, 12441, 12442,
];

/** Digits, ranges (nArray11 in CFR's text). */
const DIGITS: readonly number[] = [
  48, 57, 1632, 1641, 1776, 1785, 2406, 2415, 2534, 2543, 2662, 2671, 2790, 2799, 2918, 2927, 3047, 3055, 3174,
  3183, 3302, 3311, 3430, 3439, 3664, 3673, 3792, 3801, 3872, 3881,
];

/** Extenders, ranges (nArray12 in CFR's text). */
const EXTENDERS: readonly number[] = [
  12337, 12341, 12445, 12446, 12540, 12542,
];

/** Extenders, single (nArray13 in CFR's text). */
const EXTENDERS_SINGLE: readonly number[] = [
  183, 720, 721, 903, 1600, 3654, 3782, 12293,
];

/** Valid characters that are not content: '<', '&', LF, CR and ']' (nArray14 in CFR's text). */
const SPECIAL: readonly number[] = [
  60, 38, 10, 13, 93,
];

export class XMLChar {
  static readonly $javaName: string = "org.apache.xerces.util.XMLChar";

  // @port java:org.apache.xerces.util.XMLChar#CHARS:[B
  static CHARS: Int8Array | null = null;

  // @port java:org.apache.xerces.util.XMLChar#<clinit>()V
  static $clinit(): void {
    const CHARS = new Int8Array(65536);
    XMLChar.CHARS = CHARS;
    for (let i = 0; i < VALID.length; i += 2) {
      for (let c = VALID[i]; c <= VALID[i + 1]; c++) CHARS[c] |= 0x21;
    }
    for (let i = 0; i < SPECIAL.length; i++) CHARS[SPECIAL[i]] &= 0xffffffdf;
    for (let i = 0; i < SPACE.length; i++) CHARS[SPACE[i]] |= 2;
    for (let i = 0; i < NAME_START.length; i++) CHARS[NAME_START[i]] |= 0xcc;
    for (let i = 0; i < LETTERS.length; i += 2) {
      for (let c = LETTERS[i]; c <= LETTERS[i + 1]; c++) CHARS[c] |= 0xcc;
    }
    for (let i = 0; i < LETTERS_SINGLE.length; i++) CHARS[LETTERS_SINGLE[i]] |= 0xcc;
    for (let i = 0; i < NAME.length; i++) CHARS[NAME[i]] |= 0x88;
    for (let i = 0; i < DIGITS.length; i += 2) {
      for (let c = DIGITS[i]; c <= DIGITS[i + 1]; c++) CHARS[c] |= 0x88;
    }
    for (let i = 0; i < COMBINING.length; i += 2) {
      for (let c = COMBINING[i]; c <= COMBINING[i + 1]; c++) CHARS[c] |= 0x88;
    }
    for (let i = 0; i < COMBINING_SINGLE.length; i++) CHARS[COMBINING_SINGLE[i]] |= 0x88;
    for (let i = 0; i < EXTENDERS.length; i += 2) {
      for (let c = EXTENDERS[i]; c <= EXTENDERS[i + 1]; c++) CHARS[c] |= 0x88;
    }
    for (let i = 0; i < EXTENDERS_SINGLE.length; i++) CHARS[EXTENDERS_SINGLE[i]] |= 0x88;
    CHARS[58] &= 0xffffff3f;
    for (let i = 0; i < PUBID.length; i++) CHARS[PUBID[i]] |= 0x10;
    for (let i = 0; i < PUBID_RANGES.length; i += 2) {
      for (let c = PUBID_RANGES[i]; c <= PUBID_RANGES[i + 1]; c++) CHARS[c] |= 0x10;
    }
  }

  /** CHARS[n] as Java reads a byte[]: ArrayIndexOutOfBoundsException for an index outside it. */
  private static chars(n: number): number {
    return at(XMLChar.CHARS as unknown as readonly number[] | null, n);
  }

  // @port java:org.apache.xerces.util.XMLChar#isSupplemental(I)Z
  static isSupplemental(n: number): boolean {
    return n >= 65536 && n <= 1114111;
  }

  // Two chars, 0 to 65535 each, so the int arithmetic cannot overflow.
  // @port java:org.apache.xerces.util.XMLChar#supplemental(CC)I
  static supplemental(c: number, c2: number): number {
    return (c - 55296) * 1024 + (c2 - 56320) + 65536;
  }

  // The int subtraction wraps as Java's does: >> takes its operand to 32 bits; (char) is & 0xffff.
  // @port java:org.apache.xerces.util.XMLChar#highSurrogate(I)C
  static highSurrogate(n: number): number {
    return ((n - 65536 >> 10) + 55296) & 0xffff;
  }

  // @port java:org.apache.xerces.util.XMLChar#lowSurrogate(I)C
  static lowSurrogate(n: number): number {
    return ((n - 65536 & 1023) + 56320) & 0xffff;
  }

  // @port java:org.apache.xerces.util.XMLChar#isHighSurrogate(I)Z
  static isHighSurrogate(n: number): boolean {
    return 55296 <= n && n <= 56319;
  }

  // @port java:org.apache.xerces.util.XMLChar#isLowSurrogate(I)Z
  static isLowSurrogate(n: number): boolean {
    return 56320 <= n && n <= 57343;
  }

  // @port java:org.apache.xerces.util.XMLChar#isValid(I)Z
  static isValid(n: number): boolean {
    return (n < 65536 && (XMLChar.chars(n) & 1) !== 0) || (65536 <= n && n <= 0x10ffff);
  }

  // @port java:org.apache.xerces.util.XMLChar#isInvalid(I)Z
  static isInvalid(n: number): boolean {
    return !XMLChar.isValid(n);
  }

  // @port java:org.apache.xerces.util.XMLChar#isContent(I)Z
  static isContent(n: number): boolean {
    return (n < 65536 && (XMLChar.chars(n) & 0x20) !== 0) || (65536 <= n && n <= 0x10ffff);
  }

  // @port java:org.apache.xerces.util.XMLChar#isMarkup(I)Z
  static isMarkup(n: number): boolean {
    return n === 60 /* < */ || n === 38 /* & */ || n === 37 /* % */;
  }

  // @port java:org.apache.xerces.util.XMLChar#isSpace(I)Z
  static isSpace(n: number): boolean {
    return n < 65536 && (XMLChar.chars(n) & 2) !== 0;
  }

  // @port java:org.apache.xerces.util.XMLChar#isNameStart(I)Z
  static isNameStart(n: number): boolean {
    return n < 65536 && (XMLChar.chars(n) & 4) !== 0;
  }

  // @port java:org.apache.xerces.util.XMLChar#isName(I)Z
  static isName(n: number): boolean {
    return n < 65536 && (XMLChar.chars(n) & 8) !== 0;
  }

  // @port java:org.apache.xerces.util.XMLChar#isPubid(I)Z
  static isPubid(n: number): boolean {
    return n < 65536 && (XMLChar.chars(n) & 16) !== 0;
  }

  // @port java:org.apache.xerces.util.XMLChar#isValidName(Ljava/lang/String;)Z
  static isValidName(string: string | null): boolean {
    if (deref(string).length === 0) {
      return false;
    }
    let c = charCode(string!, 0);
    if (!XMLChar.isNameStart(c)) {
      return false;
    }
    let n = 1;
    while (n < string!.length) {
      c = charCode(string!, n);
      if (!XMLChar.isName(c)) {
        return false;
      }
      ++n;
    }
    return true;
  }

  // @port java:org.apache.xerces.util.XMLChar#isValidNmtoken(Ljava/lang/String;)Z
  static isValidNmtoken(string: string | null): boolean {
    if (deref(string).length === 0) {
      return false;
    }
    let n = 0;
    while (n < string!.length) {
      const c = charCode(string!, n);
      if (!XMLChar.isName(c)) {
        return false;
      }
      ++n;
    }
    return true;
  }

  // @port java:org.apache.xerces.util.XMLChar#isValidIANAEncoding(Ljava/lang/String;)Z
  static isValidIANAEncoding(string: string | null): boolean {
    let c: number;
    let n: number;
    if (string !== null && (n = string.length) > 0 && (((c = charCode(string, 0)) >= 65 /* A */ && c <= 90 /* Z */) || (c >= 97 /* a */ && c <= 122 /* z */))) {
      let n2 = 1;
      while (n2 < n) {
        c = charCode(string, n2);
        if (!((c >= 65 /* A */ && c <= 90 /* Z */) || (c >= 97 /* a */ && c <= 122 /* z */) || (c >= 48 /* 0 */ && c <= 57 /* 9 */) || c === 46 /* . */ || c === 95 /* _ */ || c === 45 /* - */)) {
          return false;
        }
        ++n2;
      }
      return true;
    }
    return false;
  }

  // Bug for bug: the first character is not looked at.
  // @port java:org.apache.xerces.util.XMLChar#isValidJavaEncoding(Ljava/lang/String;)Z
  static isValidJavaEncoding(string: string | null): boolean {
    let n: number;
    if (string !== null && (n = string.length) > 0) {
      let n2 = 1;
      while (n2 < n) {
        const c = charCode(string, n2);
        if (!((c >= 65 /* A */ && c <= 90 /* Z */) || (c >= 97 /* a */ && c <= 122 /* z */) || (c >= 48 /* 0 */ && c <= 57 /* 9 */) || c === 46 /* . */ || c === 95 /* _ */ || c === 45 /* - */)) {
          return false;
        }
        ++n2;
      }
      return true;
    }
    return false;
  }
}

registerClass(XMLChar);
