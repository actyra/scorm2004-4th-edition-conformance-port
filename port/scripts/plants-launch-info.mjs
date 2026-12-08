// Writes oracle/plants/decode-handler.json (run against test/decode-handler.test.ts) and
// oracle/plants/launch-info.json (run against test/launch-info.test.ts): hand plants for every member of
// decodeHandler, LaunchInfo and LaunchInfo$LaunchItem (each test inverted, each store and call dropped, each
// argument, index and constant changed). It also puts its plants for the shims these classes brought
// (src/java/charset.ts decoding, runtime.ts parseJavaIntRadix, javaDigitRadix and javaStringValueOf,
// casing.ts isUpperCase / isLowerCase, collections.ts ArrayList's iterator and toString) into
// oracle/plants/jdk-shim.json (run against test/jdk-shim.test.ts), replacing any plant of the same name.
// Equivalents were planted, run and missed before their reasons were written. Run from port/:
//   node scripts/plants-launch-info.mjs
import { readFileSync, writeFileSync } from "node:fs";
const DH = "src/org/adl/util/decode/decodeHandler.ts";
const LI = "src/org/adl/testsuite/contentpackage/util/validator/LaunchInfo.ts";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const d = p(DH);
const l = p(LI);
const cs = p("src/java/charset.ts");
const rt = p("src/java/runtime.ts");
const ca = p("src/java/casing.ts");
const co = p("src/java/collections.ts");

const decode = [
  d("init(SS): name and encoding swapped", "    this.setFileName(var1);\n    this.setEncoding(var2);\n  }\n  static new$SS", "    this.setFileName(var2);\n    this.setEncoding(var1);\n  }\n  static new$SS"),
  d("init(): name null, not empty", "    this.setFileName(\"\");", "    this.setFileName(null);"),
  d("init(): encoding UTF-16, not empty", "    this.setEncoding(\"\");", "    this.setEncoding(\"UTF-16\");"),
  d("setFileName: store dropped", "      this.mEncodedFileName = var1;\n", ""),
  d("setEncoding: store dropped", "      this.mEncoding = var1;\n", ""),
  d("getDecodedFileName: returns the encoded name", "    return this.mDecodedFileName;", "    return this.mEncodedFileName;"),
  d("decode: no decodeName", "    this.setEncoding(var2);\n    this.decodeName();\n    return this.getDecodedFileName();", "    this.setEncoding(var2);\n    return this.getDecodedFileName();"),
  d("decode: encoding not set", "    this.setFileName(var1);\n    this.setEncoding(var2);\n    this.decodeName();", "    this.setFileName(var1);\n    this.decodeName();"),
  d("decodeName: a leading % is not decoded", "    if (var1 > -1) {", "    if (var1 > 0) {"),
  d("decodeName: loop runs one past the end", "for (let var11 = 0; var11 < var10; var11++) {", "for (let var11 = 0; var11 <= var10; var11++) {"),
  d("decodeName: length not reduced", "          var10 -= 2;\n", ""),
  d("decodeName: the rest starts one char early", "          var6 = javaSubstring(var8, var11 + 3, var8.length);", "          var6 = javaSubstring(var8, var11 + 2, var8.length);"),
  d("decodeName: pair not lower-cased", "          var2 = javaToLowerCase(var2);\n", ""),
  d("decodeName: pair read as decimal", "parseJavaIntRadix(var2, 16);", "parseJavaIntRadix(var2, 10);"),
  d("decodeName: char not truncated to 16 bits", "          const var4 = var3 & 0xffff;", "          const var4 = var3;"),
  d("decodeName: escape replaced by nothing", "          var7 = String.fromCharCode(var4);", "          var7 = \"\";"),
  d("decodeName: pieces joined in the wrong order", "          var8 = var5 + var7 + var6;", "          var8 = var5 + var6 + var7;"),
  d("decodeName: no round trip through the decoder", "      var8 = javaNewString(var20, var9);\n", ""),
  d("decodeName: result not stored", "      this.mDecodedFileName = var8;\n", ""),
  d("decodeName: handler does not log", "      deref(this.mLogger).severe(\"UnsupportedEncodingException thrown while decoding the file path.\", at(\"decodeName\"));\n", ""),
  d("processWhitespace: null test inverted", "    if (var0 === null) {\n      return var0;", "    if (var0 !== null) {\n      return var0;"),
  d("processWhitespace: %20 kept", "      let var1 = javaReplaceAll(var0, \"%20\", \" \");", "      let var1 = var0;"),
  d("processWhitespace: no trim", "      var1 = javaTrim(var1);\n", ""),
  d("processWhitespace: one pass over double spaces", "      while (var1.indexOf(\"  \") !== -1) {", "      if (var1.indexOf(\"  \") !== -1) {"),
  d("encodeObjectiveID: U and L swapped", "      if (javaIsUpperCase(var3)) {\n        var1 = var1 + \"U\";\n      } else if (javaIsLowerCase(var3)) {\n        var1 = var1 + \"L\";", "      if (javaIsUpperCase(var3)) {\n        var1 = var1 + \"L\";\n      } else if (javaIsLowerCase(var3)) {\n        var1 = var1 + \"U\";"),
  d("encodeObjectiveID: lower case tested first", "      if (javaIsUpperCase(var3)) {\n        var1 = var1 + \"U\";\n      } else if (javaIsLowerCase(var3)) {", "      if (javaIsLowerCase(var3)) {\n        var1 = var1 + \"U\";\n      } else if (javaIsUpperCase(var3)) {"),
  d("encodeObjectiveID: other chars are L", "      } else {\n        var1 = var1 + \"O\";", "      } else {\n        var1 = var1 + \"L\";"),
  d("encodeObjectiveID: separator changed", "    return var1 + \"~\" + var0;", "    return var1 + \"-\" + var0;"),
  d("decodeObjectiveID: key taken past the ~", "    const var1 = javaSubstring(deref(var0), 0, deref(var0).indexOf(\"~\"));", "    const var1 = javaSubstring(deref(var0), 0, deref(var0).indexOf(\"~\") + 1);"),
  d("decodeObjectiveID: value starts at the ~", "    const var2 = javaSubstring(deref(var0), deref(var0).indexOf(\"~\") + 1, deref(var0).length);", "    const var2 = javaSubstring(deref(var0), deref(var0).indexOf(\"~\"), deref(var0).length);"),
  d("decodeObjectiveID: length test inverted", "    if (var1.length !== var2.length) {", "    if (var1.length === var2.length) {"),
  d("decodeObjectiveID: U lower-cases", "          var3 = var3 + javaToUpperCase(var6);", "          var3 = var3 + javaToLowerCase(var6);"),
  d("decodeObjectiveID: L upper-cases", "          var3 = var3 + javaToLowerCase(var6);\n        } else {", "          var3 = var3 + javaToUpperCase(var6);\n        } else {"),
  d("decodeObjectiveID: O drops the char", "        } else {\n          var3 = var3 + var6;\n        }", "        } else {\n        }"),
];

const launch = [
  l("$clinit: instance not reset", "  static $clinit(): void {\n    LaunchInfo.instance = null;\n  }", "  static $clinit(): void {\n  }"),
  l("getInstance: test inverted", "    if (LaunchInfo.instance === null) {", "    if (LaunchInfo.instance !== null) {"),
  l("getInstance: a new instance every call", "    if (LaunchInfo.instance === null) {\n      LaunchInfo.instance = LaunchInfo.new$();\n    }", "    LaunchInfo.instance = LaunchInfo.new$();"),
  l("init: no list", "    this.mSCOList = JavaArrayList.new$<LaunchInfo$LaunchItem>();\n", ""),
  l("getSCOList: null", "    return this.mSCOList;", "    return null;"),
  l("addSCO: id and location swapped", "LaunchInfo$LaunchItem.new$OSS(this, var1, at(javaSplit(var2, \"[.]\"), 0))", "LaunchInfo$LaunchItem.new$OSS(this, at(javaSplit(var2, \"[.]\"), 0), var1)"),
  l("addSCO: the whole location", "LaunchInfo$LaunchItem.new$OSS(this, var1, at(javaSplit(var2, \"[.]\"), 0))", "LaunchInfo$LaunchItem.new$OSS(this, var1, var2)"),
  l("addSCO: split on any char", "javaSplit(var2, \"[.]\")", "javaSplit(var2, \".\")"),
  l("addSCO: the piece after the first dot", "javaSplit(var2, \"[.]\"), 0)", "javaSplit(var2, \"[.]\"), 1)"),
  l("addSCO: nothing added", "    return deref(this.mSCOList).add(LaunchInfo$LaunchItem.new$OSS(this, var1, at(javaSplit(var2, \"[.]\"), 0)));", "    LaunchInfo$LaunchItem.new$OSS(this, var1, at(javaSplit(var2, \"[.]\"), 0));\n    return true;"),
  l("getResourceID: no decodeName", "      var4.decodeName();\n", ""),
  l("getResourceID: compares the location undecoded", "      if (deref(var4.getDecodedFileName()) === var1) {", "      if (deref(var3.getLocation()) === var1) {"),
  l("getResourceID: returns the location", "      if (deref(var4.getDecodedFileName()) === var1) {\n        return var3.getResourceID();", "      if (deref(var4.getDecodedFileName()) === var1) {\n        return var3.getLocation();"),
  l("getResourceID: the last match wins", "      if (deref(var4.getDecodedFileName()) === var1) {\n        return var3.getResourceID();\n      }\n    }\n\n    return \"\";", "      if (deref(var4.getDecodedFileName()) === var1) {\n        found = var3.getResourceID();\n      }\n    }\n\n    return found;"),
  l("getResourceID: not found is null", "    return \"\";\n  }\n\n  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getLaunchLine", "    return null;\n  }\n\n  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getLaunchLine"),
  l("getLaunchLine: compares the location", "      if (deref(var3.getResourceID()) === var1) {\n        return var3.getLocation();", "      if (deref(var3.getLocation()) === var1) {\n        return var3.getLocation();"),
  l("getLaunchLine: returns the id", "      if (deref(var3.getResourceID()) === var1) {\n        return var3.getLocation();", "      if (deref(var3.getResourceID()) === var1) {\n        return var3.getResourceID();"),
  l("getLaunchLine: a null id is not dereferenced", "      if (deref(var3.getResourceID()) === var1) {", "      if (var3.getResourceID() === var1) {"),
  l("getLaunchLine: not found is null", "    return \"\";\n  }\n\n  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#clearCollection", "    return null;\n  }\n\n  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#clearCollection"),
  l("clearCollection: does nothing", "  clearCollection(): void {\n    LaunchInfo.instance = null;", "  clearCollection(): void {"),
  l("clearCollection: also empties the list", "  clearCollection(): void {\n    LaunchInfo.instance = null;", "  clearCollection(): void {\n    this.mSCOList = JavaArrayList.new$<LaunchInfo$LaunchItem>();\n    LaunchInfo.instance = null;"),
  l("LaunchItem: id and location swapped", "    this.mResourceID = var2;\n    this.mLocation = var3;", "    this.mResourceID = var3;\n    this.mLocation = var2;"),
  l("LaunchItem: id default not overwritten", "    this.mResourceID = var2;\n", ""),
  l("LaunchItem: id default dropped", "    this.mResourceID = \"\";\n", ""),
  l("LaunchItem: this$0 not stored", "    this.this$0 = this$0;\n", ""),
  // Object.toString of a LaunchItem: only this replay prints one (the list getSCOList returns).
  rt("javaStringValueOf: separator changed", "  return name + \"@\" + (javaObjectHashCode(o) >>> 0).toString(16);", "  return name + \"#\" + (javaObjectHashCode(o) >>> 0).toString(16);"),
];
// The plant above for the last match needs its accumulator declared.
launch.find((x) => x.name === "getResourceID: the last match wins").from = "  getResourceID(var1: string | null): string | null {\n    for (const it = deref(this.mSCOList).iterator(); it.hasNext(); ) {\n      const var3 = it.next();\n      const var4 = decodeHandler.new$SS(var3.getLocation(), \"UTF-16\");\n      var4.decodeName();\n      if (deref(var4.getDecodedFileName()) === var1) {\n        return var3.getResourceID();\n      }\n    }\n\n    return \"\";";
launch.find((x) => x.name === "getResourceID: the last match wins").to = "  getResourceID(var1: string | null): string | null {\n    let found: string | null = \"\";\n    for (const it = deref(this.mSCOList).iterator(); it.hasNext(); ) {\n      const var3 = it.next();\n      const var4 = decodeHandler.new$SS(var3.getLocation(), \"UTF-16\");\n      var4.decodeName();\n      if (deref(var4.getDecodedFileName()) === var1) {\n        found = var3.getResourceID();\n      }\n    }\n\n    return found;";

const shims = [
  cs("utf16Decode: FF FE read as big-endian", "      order = m === 0xfffe ? \"little\" : \"big\";", "      order = \"big\";"),
  cs("utf16Decode: a reversed mark at the start is kept", "      if (m === 0xfeff || m === 0xfffe) {", "      if (m === 0xfeff) {"),
  cs("utf16Decode: a mark at the start is kept", "      if (m === 0xfeff || m === 0xfffe) {", "      if (m === 0xfffe) {"),
  cs("utf16Decode: UTF-16BE looks for a mark", "  let order = marked ? \"none\" : \"big\";", "  let order = \"none\";"),
  cs("utf16Decode: little-endian units read big-endian", ": ((bytes[k + 1] & 0xff) << 8) | (bytes[k] & 0xff));", ": ((bytes[k] & 0xff) << 8) | (bytes[k + 1] & 0xff));"),
  cs("utf16Decode: a reversed mark later is kept", "    if (c === 0xfffe || (c >= 0xdc00 && c <= 0xdfff)) {", "    if (c >= 0xdc00 && c <= 0xdfff) {"),
  cs("utf16Decode: a lone low surrogate is kept", "    if (c === 0xfffe || (c >= 0xdc00 && c <= 0xdfff)) {", "    if (c === 0xfffe) {"),
  cs("utf16Decode: a high surrogate before a non-low loses 2 bytes", "      out += c2 >= 0xdc00 && c2 <= 0xdfff ? String.fromCharCode(c, c2) : \"\\ufffd\";\n      i += 4;", "      if (c2 >= 0xdc00 && c2 <= 0xdfff) {\n        out += String.fromCharCode(c, c2);\n        i += 4;\n      } else {\n        out += \"\\ufffd\";\n        i += 2;\n      }"),
  cs("utf16Decode: a high surrogate at the end is replaced and skipped", "      if (n - i < 4) break;", "      if (n - i < 4) { out += \"\\ufffd\"; i += 2; continue; }"),
  cs("utf16Decode: bytes left at the end are dropped", "  if (i < n) out += \"\\ufffd\";\n", ""),
  cs("javaNewString: a null array is not refused first", "  if (bytes === null) throwJava(\"NullPointerException\");\n  if (charsetName === null) throwJava(\"NullPointerException\", \"charsetName\");", "  if (charsetName === null) throwJava(\"NullPointerException\", \"charsetName\");\n  if (bytes === null) throwJava(\"NullPointerException\");"),
  cs("javaNewString: null name message", "throwJava(\"NullPointerException\", \"charsetName\");", "throwJava(\"NullPointerException\");"),
  cs("javaNewString: an unknown name decodes as UTF-16", "    if (KNOWN_UNCARRIED.includes(name)) throw new Error(`port: new String(byte[], \"${charsetName}\") is not carried yet`);\n    throwJava(\"UnsupportedEncodingException\", charsetName);\n  }\n  return cs.decode(bytes);", "    return CHARSETS[0].decode(bytes);\n  }\n  return cs.decode(bytes);"),
  cs("javaNewString: the name is case-sensitive", "  const name = charsetName.toLowerCase();", "  const name = charsetName;"),
  rt("javaDigitRadix: no fullwidth capitals", "    else if (c >= 0xff21 && c <= 0xff3a) d = c - 0xff21 + 10;\n", ""),
  rt("javaDigitRadix: no fullwidth small letters", "    else if (c >= 0xff41 && c <= 0xff5a) d = c - 0xff41 + 10;\n", ""),
  rt("javaDigitRadix: no ASCII capitals", "    if (c >= 0x41 && c <= 0x5a) d = c - 0x41 + 10;\n    else if", "    if (false) d = c - 0x41 + 10;\n    else if"),
  rt("javaDigitRadix: radix not checked", "  return d < radix ? d : -1;", "  return d;"),
  rt("parseJavaIntRadix: lower radix bound 1", "  if (radix < 2) throwJava(", "  if (radix < 1) throwJava("),
  rt("parseJavaIntRadix: upper radix bound 37", "  if (radix > 36) throwJava(", "  if (radix > 37) throwJava("),
  rt("parseJavaIntRadix: negative limit not widened", "      negative = true;\n      limit = -2147483648;\n", "      negative = true;\n"),
  rt("parseJavaIntRadix: + refused", "    } else if (first !== \"+\" || profile !== \"8\") {", "    } else {"),
  rt("parseJavaIntRadix: a lone sign accepted", "    if (len === 1) throwJava(\"NumberFormatException\", bad);\n    i++;", "    i++;"),
  rt("parseJavaIntRadix: multmin not checked", "    if (result < multmin) throwJava(\"NumberFormatException\", bad);\n", ""),
  rt("parseJavaIntRadix: limit not checked", "    if (result < limit + digit) throwJava(\"NumberFormatException\", bad);\n", ""),
  rt("parseJavaIntRadix: sign of the result inverted", "  return negative ? result : 0 - result;", "  return negative ? 0 - result : result;"),
  rt("javaStringValueOf: null text", "  if (o === null || o === undefined) return \"null\";", "  if (o === null || o === undefined) return \"\";"),
  ca("javaIsUpperCase: no Other_Uppercase", "  return javaGetType(c) === UPPERCASE_LETTER || otherUpper.has(c);", "  return javaGetType(c) === UPPERCASE_LETTER;"),
  ca("javaIsLowerCase: no Other_Lowercase", "  return javaGetType(c) === LOWERCASE_LETTER || otherLower.has(c);", "  return javaGetType(c) === LOWERCASE_LETTER;"),
  ca("javaIsUpperCase: titlecase counted", "  return javaGetType(c) === UPPERCASE_LETTER || otherUpper.has(c);", "  return javaGetType(c) === UPPERCASE_LETTER || javaGetType(c) === TITLECASE_LETTER || otherUpper.has(c);"),
  co("ArrayList.add: no modCount", "    this.modCount++;\n    this.items.push(v);", "    this.items.push(v);"),
  co("iterator: no comodification check", "        if (list.modCount !== expected) throwJava(\"ConcurrentModificationException\");\n", ""),
  co("iterator: no end check", "        if (cursor >= list.items.length) throwJava(\"NoSuchElementException\");\n", ""),
  co("iterator: end checked before comodification", "        if (list.modCount !== expected) throwJava(\"ConcurrentModificationException\");\n        if (cursor >= list.items.length) throwJava(\"NoSuchElementException\");", "        if (cursor >= list.items.length) throwJava(\"NoSuchElementException\");\n        if (list.modCount !== expected) throwJava(\"ConcurrentModificationException\");"),
  co("iterator: hasNext off by one", "      hasNext: () => cursor !== list.items.length,", "      hasNext: () => cursor < list.items.length - 1,"),
  co("ArrayList.toString: separator without space", "javaStringValueOf(e))).join(\", \") + \"]\";", "javaStringValueOf(e))).join(\",\") + \"]\";"),
  co("ArrayList.toString: itself printed as an element", "((e as unknown) === this ? \"(this Collection)\" : javaStringValueOf(e))", "javaStringValueOf(e)"),
];

const EQUIV = {
  "decodeName: char not truncated to 16 bits": "String.fromCharCode converts its argument with ToUint16, which is the same truncation as Java's (char) cast, so the & 0xffff before it changes no value (\"%-1\" gives U+FFFF either way). Planted and run: missed.",
  "LaunchItem: id default dropped": "The constructor stores \"\" in mResourceID (the field initializer) and then var2 two statements later; nothing between the two reads the field. Planted and run: missed.",
  "parseJavaIntRadix: multmin not checked": "Java needs the multmin test because result * radix can overflow an int. The port computes in doubles, exactly at these sizes, and any result below multmin gives result * radix <= (multmin - 1) * radix <= limit - 1, which the limit test after it rejects with the same message. Planted and run: missed.",
  "iterator: end checked before comodification": "The port's ArrayList has one structural change, add, which grows the list; so after any change since the iterator was made, the cursor is below the size and the end test cannot fail: the two tests never both fail, and their order is not observable. Planted and run: missed.",
  "LaunchItem: this$0 not stored": "javac keeps the enclosing LaunchInfo in the private field this$0, but no code reads it: javap -c -p of LaunchInfo$LaunchItem shows only the field and the constructor's putfield, and LaunchInfo cannot see the private field. Planted and run: missed.",
};
const keep = (list) => list.filter((x) => !(x.name in EQUIV));
const equivFor = (list) => list.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }));
const write = (file, list) => writeFileSync(file, JSON.stringify({ plants: keep(list), equivalent: equivFor(list) }, null, 2) + "\n");
write("oracle/plants/decode-handler.json", decode);
write("oracle/plants/launch-info.json", launch);

// jdk-shim.json: replace or append this script's plants and equivalents, by name.
const jf = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(jf, "utf8"));
// Every name this script writes anywhere, so a plant moved to another group leaves no copy behind.
const mine = new Set([...decode, ...launch, ...shims].map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...keep(shims)];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...equivFor(shims)];
writeFileSync(jf, JSON.stringify(j, null, 2) + "\n");
console.log("decode-handler", keep(decode).length, "launch-info", keep(launch).length, "jdk-shim (this script)", keep(shims).length, "jdk-shim total", j.plants.length);
