/*
 * wellFormedJson(json): JSON text with every unpaired UTF-16 surrogate written as a \uXXXX escape.
 * Nashorn's JSON.stringify (ES5) emits them raw, and Java's UTF-8 encoder then replaces each with "?",
 * which would make a lone surrogate (e.g. substring() or charAt() through the middle of an emoji)
 * indistinguishable from a real "?". Surrogates only ever occur inside JSON string literals, where the
 * escape is valid. No side effects on load: shared by harness.js and jdk-oracle.js.
 */
function wellFormedJson(json) {
  var out = [];
  var start = 0;
  for (var i = 0; i < json.length; i++) {
    var c = json.charCodeAt(i);
    if (c < 0xd800 || c > 0xdfff) continue;
    var d = i + 1 < json.length ? json.charCodeAt(i + 1) : 0;
    if (c <= 0xdbff && d >= 0xdc00 && d <= 0xdfff) { i++; continue; }
    out.push(json.substring(start, i), "\\u" + ("0000" + c.toString(16)).slice(-4));
    start = i + 1;
  }
  out.push(json.substring(start));
  return out.join("");
}
