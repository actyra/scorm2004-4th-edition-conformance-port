/**
 * java.net.URI inputs for the jdk oracle (parse and equals parity of port/src/java/net/URI.ts), and for
 * the URIValidator scenario.
 *
 * The parse corpus is generated, not picked: every char U+0000..U+007F in every component position the
 * parser checks with a mask (scheme, first scheme char, opaque part, path, query, fragment, user info,
 * hostname, port, registry authority, IPv6 literal), plus non-ASCII chars on each side of the
 * isSpaceChar / isISOControl / > U+0080 tests, then hand-written edges: escapes, IPv4, IPv6, hostnames,
 * ports, server-to-registry fallbacks, empty and opaque forms, and SCORM-style identifiers.
 */

/** Positions: each wraps one char (or a short string) in an otherwise valid URI. */
export const URI_POSITIONS: Record<string, (x: string) => string> = {
  schemeFirst: (x) => `${x}b:c`,
  scheme: (x) => `a${x}b:c`,
  opaque: (x) => `s:a${x}b`,
  path: (x) => `/a${x}b`,
  pathAbs: (x) => `http://h/a${x}b`,
  query: (x) => `http://h/p?a${x}b`,
  fragment: (x) => `http://h/p#a${x}b`,
  userInfo: (x) => `http://a${x}b@h/`,
  host: (x) => `http://a${x}b/`,
  port: (x) => `http://h:8${x}0/`,
  registry: (x) => `http://a_${x}b/`,
  ipv6: (x) => `http://[::a${x}b]/`,
};

/** Non-ASCII chars at the edges of scanEscape's tests (c > 128, isSpaceChar, isISOControl). */
export const URI_NON_ASCII: string[] = [
  "\u0080", "\u0081", "\u0085", "\u009f", "\u00a0", "\u00a1", "\u00e9", "\u0100", "\u1680", "\u180e", "\u2000", "\u200b",
  "\u2028", "\u2029", "\u202f", "\u205f", "\u3000", "\ufeff", "\uffff", "\ud800", "\udc00", "\ud83d\ude00",
];

const ESCAPES = ["%", "%4", "%4G", "%G4", "%41", "%e9", "%E9", "%%41", "%4%", "%20"];

export const URI_EDGES: (string | null)[] = [
  // empty, relative, opaque, scheme forms
  "", "#", "#f", "?", "?q", "/", "//", "///", "////", "///a", "//a", "a", "a:", ":a", ":", "1a:b", "a1+-.:b", "a b:c", "a/b:c", "a?b:c",
  "a#b:c", "mailto:", "mailto:x@y", "mailto:a b", "urn:isbn:0451450523", "s:/", "s:?", "s:#", "s:a#", "s:a#b#c", "a?b?c", "a?b#c#d",
  "./a", "../a", "a/../b", "file:///c:/x", "file://h/c:/x", "http:", "http:/a", "http://", "http:////a", "http://h", "http://h?q",
  "http://h#f", " http://h/", "http://h/ ", "http://h\t/", "http:\\\\h\\p",
  // escapes in each escape-allowing component
  ...ESCAPES.flatMap((e) => [`/p${e}`, `http://h/p?${e}`, `http://h/p#${e}`, `s:${e}`, `http://u${e}@h/`, `http://a_${e}/`]),
  // IPv4 and things that look like it
  "http://1.2.3.4/", "http://0.0.0.0/", "http://255.255.255.255/", "http://256.1.1.1/", "http://1.2.3.256/", "http://01.2.3.4/",
  "http://001.002.003.004/", "http://0001.2.3.4/", "http://1.2.3.4./", "http://1.2.3/", "http://1.2/", "http://1/", "http://1..2.3/",
  "http://.1.2.3/", "http://1.2.3.4:80/", "http://1.2.3.4:/", "http://1.2.3.4:x/", "http://1.2.3.4x/", "http://1.2.3.4.5/",
  "http://99999999999.1.1.1/", "http://1.2.3.99999999999/", "http://1.2.3.4a/", "http://1.2.3.a/", "http://1.2.3.4:80:90/",
  // IPv6
  "http://[::]/", "http://[::1]/", "http://[1:2:3:4:5:6:7:8]/", "http://[1:2:3:4:5:6:7]/", "http://[1:2:3:4:5:6:7:8:9]/",
  "http://[1::8]/", "http://[1:2:3:4:5:6:7::]/", "http://[1:2:3:4::5:6:7:8]/", "http://[::1.2.3.4]/", "http://[::ffff:1.2.3.4]/",
  "http://[1:2:3:4:5:6:1.2.3.4]/", "http://[1:2:3:4:5:1.2.3.4]/", "http://[12345::]/", "http://[1234::]/", "http://[::12345]/",
  "http://[::1%eth0]/", "http://[::1%]/", "http://[::1%25]/", "http://[::1%e-0]/", "http://[fe80::1%en0]:8080/", "http://[::1/",
  "http://[]/", "http://[::g]/", "http://[1:]/", "http://[:1]/", "http://[::1.2.3]/", "http://[::99999999999.1.1.1]/",
  "http://[::1]x/", "http://[::1]:/", "http://[::1]:x/", "http://u@[::1]:80/", "http://[1:2:3:4:5:6:7:8%x]/", "http://[::1.2.3.4.5]/",
  "http://[::1:2:3:4:5:6:7]/", "http://[1::2::3]/", "http://[A:B:C:D:E:F:a:b]/", "http://[::1.2.3.04]/", "http://[1:2:3:4:5:6:7:1.2.3.4]/",
  "http://a[b]/", "http://a]b/", "http://[a]b/",
  // parseAuthority's "contains an IPv6 literal" test is true unless the authority starts with ']', and the
  // scope-id test unless the literal starts with '%': these reach the other branches.
  "http://]/", "http://]a/", "http://]%41/", "http://[%25]/", "http://[%]/", "http://[1:12345::]/", "http://[1:2:12345::]/",
  // IPv4 bytes missing or too large in each position
  "http://1./", "http://1.2./", "http://1.2.3./", "http://1.2..4/", "http://1.256.3.4/", "http://1.2.256.4/", "http://1.2.3.4../",
  // an IPv4 prefix that the hostname rules then accept whole (last label starts with a letter): a server host,
  // not an IPv4 address followed by junk
  "http://1.2.3.4a.b/", "http://1.2.3.4-a.b/", "http://1.2.3.4a.b:80/",
  // hostnames
  "http://a/", "http://a.b/", "http://a-b/", "http://-a/", "http://a-/", "http://a./", "http://a..b/", "http://1a/", "http://a.1b/",
  "http://a.b1/", "http://1.b/", "http://a_b/", "http://a.b-/", "http://a.-b/", "http://a--b/", "http://A.B.C/", "http://localhost:/",
  "http://www.adlnet.gov/", "http://a.b.c.d.e.f.g/",
  // ports
  "http://h:80/", "http://h:/", "http://h:0/", "http://h:080/", "http://h:65536/", "http://h:-1/", "http://h:+1/",
  "http://h:2147483647/", "http://h:2147483648/", "http://h:99999999999/", "http://h:80x/", "http://h:8 0/", "http://u@h:80/", "http://u@h:x/",
  // user info
  "http://u@h/", "http://u:p@h/", "http://@h/", "http://u@/", "http://u@@h/", "http://u@h@i/", "http://u%41@h/", "http://u%4@h/",
  "http://\u00fc@h/", "http://u p@h/", "http://u;p@h/", "http://u[@h/",
  // registry-based authorities
  "http://a~b/", "http://a$b/", "http://a,b/", "http://a;b/", "http://a=b/", "http://a+b/", "http://a&b/", "http://a!b/",
  "http://a*b/", "http://a'b/", "http://a(b)/", "http://a b/", "http://\u00e9/", "http://a\u00e9b.c/",
  // SCORM-style identifiers (cmi.interactions.n.id, adl.data ids, objective ids)
  "urn:ADL:interaction-id-0001", "urn:scorm:objective:obj1", "obj1", "interaction_1", "http://www.example.com/a%20b",
  "http://www.example.com/a b", "com.example.course.module1", "{guid}", "id with spaces", "x".repeat(4001),
];

/** Every parse input: the edges, then each char in each position. */
export function uriInputs(): (string | null)[] {
  const out: (string | null)[] = [null, ...URI_EDGES];
  const chars: string[] = [];
  for (let c = 0; c < 128; c++) chars.push(String.fromCharCode(c));
  for (const wrap of Object.values(URI_POSITIONS)) {
    for (const x of [...chars, ...URI_NON_ASCII]) out.push(wrap(x));
  }
  return out;
}

/**
 * equals pairs. Each component is compared its own way: scheme and host ignoring ASCII case; path, query,
 * fragment, user info, registry authority and opaque part exactly except inside escapes; port as a
 * number. Then the S8a pairs ('%' against a non-'%'), the authority fast path, and opaque vs hierarchical.
 */
export const URI_PAIRS: [string, string][] = [
  ["http://a/b", "http://a/b"], ["HTTP://A/b", "http://a/b"], ["http://a/B", "http://a/b"], ["http://a/b?Q", "http://a/b?q"],
  ["http://a/b#F", "http://a/b#f"], ["http://u@a/", "http://U@a/"], ["http://a:80/", "http://a/"], ["http://a:80/", "http://a:080/"],
  ["http://a:80/", "http://a:81/"], ["http://a_b/", "http://A_B/"], ["http://a_b/", "http://a_b/"], ["mailto:A", "mailto:a"],
  ["MAILTO:a", "mailto:a"], ["mailto:a", "http://a/"], ["http://a/", "mailto:a"], ["a#f", "a#F"], ["a%41#x", "a%41#x"],
  ["http:///a", "http:///a"], ["file:///a", "file://h/a"], ["file://h/a", "file:///a"], ["?q", "?q"], ["#", "#"], ["", ""], ["a", "b"],
  ["http://[::1]/", "http://[::1]/"], ["http://[A::1]/", "http://[a::1]/"], ["http://[::1]/", "http://[::0:1]/"],
  ["http://1.2.3.4/", "http://1.2.3.4/"], ["http://h/", "http://h"], ["http://h", "http://h/"], ["a:b", "A:b"], ["a", "A:a"],
  // escapes: hex case is ignored, the digits are not
  ["http://a/%4a", "http://a/%4A"], ["http://a/%41", "http://a/%61"], ["http://a/p?%4a", "http://a/p?%4A"], ["http://a/#%4a", "http://a/#%4A"],
  ["s:%4a", "s:%4A"], ["http://%4a@h/", "http://%4A@h/"], ["http://a_%4a/", "http://a_%4A/"], ["http://a/%41%42", "http://a/%41%42"],
  // S8a: '%' in s against another char in t (Java 6: equal when the following chars match)
  ["http://a/%41", "http://a/x41"], ["http://a/x41", "http://a/%41"], ["http://a/%41", "http://a/A41"], ["http://a/b?%41", "http://a/b?x41"],
  ["http://a/b#%41", "http://a/b#y41"], ["s:%41", "s:z41"], ["http://%41@h/", "http://x41@h/"], ["http://a_%41/", "http://a_x41/"],
  ["http://a/%41%41", "http://a/%41-41"], ["http://a/%41", "http://a/%42"],
  // one side without a scheme, fragment, query, user info or host; schemes, hosts and escaped text that differ
  ["/a", "http:/a"], ["http:/a", "/a"], ["http://a/", "http://a/#x"], ["http://a/#x", "http://a/"], ["http://a/", "http://a/?q"],
  ["http://a/", "http://u@a/"], ["http://h/", "http://a_b/"], ["http://a_b/", "http://h/"], ["http:///a", "http://h/a"],
  ["http://a/b", "ftp://a/b"], ["http://a/", "http://b/"], ["http://a/%41b", "http://a/%41c"], ["http://a/%41", "http://a/%4"],
  // a hostname that starts like an IPv4 address: host case ignored only if it parsed as a server host
  ["http://1.2.3.4a.b/", "http://1.2.3.4A.B/"],
  // authorities that differ as text but not as components
  ["http://h:80/", "http://h:80/"], ["http://H:80/", "http://h:80/"], ["http://u@h:1/", "http://u@h:01/"], ["http://h/", "http://h:/"],
];
