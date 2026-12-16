/*
 * Oracle: class-level call scenarios against the ORIGINAL ADL classes, for checking one translated class
 * (or a small group) at a time, before the whole SCO test runs through sco-oracle.js.
 *
 *   node --experimental-strip-types oracle/run-oracle.ts call <scenarios.json> <golden.json>
 *
 * Scenario: { name, steps: [step...] }, run in a fresh class loader (fresh statics). Steps:
 *   { new: "<class>", desc: "(Ljava/lang/String;I)V", args: [...], as: "x" }   constructor
 *   { static: "<class>", method: "getString", desc: "(Ljava/lang/String;)Ljava/lang/String;", args: [...], as? }
 *   { call: "x", method: "validate", desc: "(Ljava/lang/String;)I", args: [...], as? }
 *   { get: "x" | "<class>", field: "mValue" }   read a field (declared on the class or a superclass)
 *   { set: "x" | "<class>", field: "mValue", value: ... }   assign a field, as ADL code assigns public
 *        fields directly (DMDelimiter.mValue); recorded as ret null
 * Any step may carry canon: "commaParts": a string result is recorded as {"parts": [...]}, its
 *   comma-separated parts sorted, on both sides. For output whose order comes from an unseeded
 *   java.util.Random (Children.getValue with randomize on): the parts and their count are compared,
 *   the order is not (translation-conventions.md section 6).
 * Or canon: "bytes": a byte[] result is recorded as {"bytes": "<hex>"}, two lowercase digits per byte, so a
 *   table is compared whole (Xerces's XMLChar.CHARS) where an array is otherwise recorded by its length;
 *   null as {"bytes": null}, anything else a harness error.
 * Or canon: "chars": a char[] result is recorded as {"chars": "<hex>"}, four lowercase digits per char, for a
 *   buffer a reader filled; null as {"chars": null}, anything else a harness error.
 * Or canon: "entries": a java.util.Hashtable result is recorded as {"entries": [[key, value], ...]} in the order
 *   its keys() gives them, each key and value a string (anything else a harness error): a table no translated
 *   member reads (EncodingMap.fJava2IANAMap), compared whole.
 *   { vector: [...], as: "v" }   a new java.util.Vector holding the given values (strings, booleans,
 *        null, refs; a number has no parameter type to box it by, and is refused); recorded as {"vector": size}, since its toString would print
 *        the identity hashes of its elements
 *   { hashtable: [["key", value], ...], as: "h" }   a new java.util.Hashtable (default capacity), the pairs
 *        put in order; keys are strings, values strings or refs (no numbers or null: Hashtable refuses
 *        null, and a number has no type to box it by); recorded as {"hashtable": size}
 *   { stringBuffer: "<text>", as: "b" }   a new java.lang.StringBuffer holding the text, for a method that
 *        appends to a buffer its caller passes (Joda's FormatUtils and printers); recorded as
 *        {"stringBuffer": "<text>"}
 *   { outputStreamWriter: "<path>", as: "w" }   new OutputStreamWriter(new FileOutputStream(path), "UTF-16"), for
 *        DetailedLogWriter(OutputStreamWriter); recorded as {"outputStreamWriter": true}
 *   { closeWriter: "w" }   close() on the OutputStreamWriter the ref holds; recorded as ret null
 *   { clock: "<millis>" }   pins the clock from this step on (as a scenario's "clock" does); recorded as ret null
 *   { contextLoader: "scenario" | null | {ref} }   sets this thread's context class loader from this step on: the
 *        scenario's loader (what the Java plug-in gives an applet's threads, the applet's loader), none, or a
 *        classLoader double; put back after the scenario. Recorded as ret null. The replay refuses a scenario
 *        that reads the context loader before a contextLoader step, since this JVM's own (the class path's
 *        loader, without the suite's jars) is no loader the suite ever runs with
 *   { writeTo: "w", value: "<text>" }   write(text) then flush() on the OutputStreamWriter the ref holds, to show
 *        whether a writer a class was given is still open; recorded as ret null
 *   { addTo: "l", value: "<text>" | {ref} }   add(value) on the java.util.List the ref holds, to put into a
 *        list a class hands out what its own methods' parameter types would refuse (any other ref is a
 *        harness error); recorded as the boolean add returns
 *   { text: "b" }   the current text of the StringBuffer the ref holds (any other ref is a harness error);
 *        recorded as the string
 *   { same: ["a", "b"] }   whether the two refs hold the same object (Java's ==), recorded as a boolean; a
 *        ref holding a string or null is a harness error (a script sees a Java String as a JS string,
 *        which === compares by content)
 *   { element: "a", index: n, as? }   element n of the array a step returned (an index outside the array is a
 *        harness error); recorded like any other value
 *   { iterate: "l", as: "it" }   iterator() of the java.util.List the ref holds (any other ref is a harness
 *        error), kept as it is for a later step to pass on (LMSParser takes the Iterator an Activity hands
 *        out); recorded as {"iterate": true}, not drained as an Iterator a step yields is
 *   { logRecord: { level: "INFO", message: "<text>" | null, loggerName?, sourceClassName?,
 *        sourceMethodName? }, as: "r" }   new java.util.logging.LogRecord(Level.parse(level), message), then
 *        setLoggerName, setSourceClassName and setSourceMethodName for each key given (a string or null; a
 *        key left out calls no setter, so the source stays uninferred: built here, with no Logger frame on
 *        the stack, getSourceClassName and getSourceMethodName give null). The level is one of the nine
 *        standard names; parameters are not offered (no ADL record has any). Recorded as {"logRecord": true}
 *   { attributes: [["qName" | null, "value" | null], ...], as: "a" }   a new org.xml.sax.helpers.AttributesImpl with
 *        addAttribute("", qName, qName, "CDATA", value) for each pair in order, for a SAX callback's
 *        Attributes argument; recorded as {"attributes": count}
 *   { window: "a" | null, page: "d" }   makes the page (a jsobject double) the window JSObject.getWindow
 *        gives for the applet the ref holds (or for a null applet): JSObject.windows.put(applet, page) on the
 *        boot class path stub (oracle/stubs). Every scenario starts with no windows and a null fallback, so
 *        getWindow of any other applet gives null. Recorded as {"window": true}
 *   { log: { logger: "<name>", level: "FINE", message: "<text>" | null } }   Logger.getLogger(logger).logp(
 *        Level.parse(level), "C", "m", message): a record through a logger and whatever handlers ADL's code
 *        (LogConfig.configure) put on it. The level is SEVERE, WARNING, INFO, CONFIG, FINE, FINER or FINEST,
 *        the ones a port Logger has a method for. Recorded as {"log": true}
 *   { handlers: "<logger name>" }   the handlers ADL's code put on the logger, in getHandlers() order, the
 *        harness's capture left out: recorded as {"handlers": [[handler class, formatter class or null, level
 *        name], ...]}. What a ConsoleHandler prints (System.err) and what SimpleFormatter writes (the record's
 *        time is the real clock) are not recordable, so this records which handlers and formatters LogConfig
 *        chose instead
 * A java.awt.Component a step yields (an Applet, which is a Panel) is recorded as {"obj": class, "str":
 * "<component>"}: its toString counts components per JVM ("panel0", "panel1"). One a new step made with
 * "as": "a1" is recorded as "<component a1>" wherever it comes back, so lookups and enumerations show
 * which component they give.
 * An array a step yields is recorded as {"array": length}: its toString is an identity hash, so its
 * elements are read with element steps. An Enumeration or an Iterator a step yields is drained and recorded
 * as {"enumeration": [items]} or {"iterator": [items]}, each item recorded like any value; a later step
 * that uses it sees it drained, on both sides. A java.util.Hashtable is recorded as {"hashtable": size}, as the
 * hashtable step records one; its values are read with call steps (get).
 * A step whose "as" ref was not set because the step threw leaves that ref unset; any later step that uses
 * an unset ref (as its target or in its args) is not run and records {"noRef": true}, and leaves its own
 * "as" unset too. So a scenario can construct from inputs that may throw and still list the calls to make
 * on the result. Using a ref that no step ever named is still a harness error.
 *   { double: "<name>", as: "d" }   a test double from DOUBLES below: a subclass of a Joda class (or an
 *        implementation of a JDK interface) made with
 *        Nashorn's Java.extend, implementing only the methods listed (each function overrides every overload
 *        of its name); every other abstract method throws UnsupportedOperationException. For inputs the
 *        original accepts but no class translated so far can produce (translation-conventions.md section 6,
 *        "Test doubles"); test/lib/doubles.ts defines the same doubles. Recorded as {"double": "<name>"},
 *        and so is a double any later step returns.
 *   { double: "jsobject", answers: [[method, [args], value], ...], otherwise: value, as: "js" }
 *        a netscape.javascript.JSObject (the boot class path stub) standing for the page an LMS test applet
 *        scripts (jsObjectDouble below; test/lib/doubles.ts the same): call(method, args) takes as the
 *        page's answer the value listed for that method and those args, or otherwise, and getMember gives the
 *        last answer back. Args and values are strings or null.
 *   { double: "xmlComponentManager", feature: true, property: {ref} | null, features: { name: true | "xce" },
 *        properties: { name: {ref} | null | "xce" }, as: "m" }   a Xerces XMLComponentManager
 *        (componentManagerDouble below): a name that features or properties lists gets its own answer, "xce"
 *        throwing XMLConfigurationException(NOT_RECOGNIZED, name), as Xerces's ParserConfigurationSettings
 *        does for a name it does not know; any other name gets feature or property, and one left out throws
 *        an XNIException
 *   { double: "xmlEntityResolver", resolves: {ref} | null, as: "r" }   a Xerces XMLEntityResolver whose
 *        resolveEntity prints its four ids to System.err and returns that ref (read at the call) or null
 *   { double: "xmlEntityResolver", byId: { "<literal system id>": {ref} | null, ... }, as: "r" }   the same,
 *        answering by the identifier's literal system id; an id the map leaves out is an error of the scenario
 *   { double: "saxErrorHandler", throws: { warning: {ref}, error: {ref}, fatalError: {ref} }, as: "h" }   a SAX
 *        ErrorHandler (saxErrorHandlerDouble below) printing each call to System.err, "<method> <the
 *        SAXParseException's toString()> | <its getException(), or null>", then throwing the exception the
 *        method's throws ref holds (read at the call), or returning when throws does not name the method
 *   { double: "saxEntityResolver", source: {ref} | null, throws: {ref}, as: "r" }   a SAX EntityResolver
 *        (saxEntityResolverDouble below) printing "resolveEntity <publicId> <systemId>" to System.err, then
 *        throwing the throws ref's exception, or answering the source ref (an InputSource) or null; exactly
 *        one of source and throws
 *   { double: "saxHandler", kind: "content" | "document" | "dtd" | "lexical" | "decl", throws: { <method>: {ref} }, as: "c" }
 *        a SAX handler of that kind (saxHandlerDouble below): an org.xml.sax ContentHandler, DocumentHandler or
 *        DTDHandler, or an org.xml.sax.ext LexicalHandler or DeclHandler, printing "<kind>.<method>" and the
 *        arguments to System.err at the call, then throwing the method's throws ref, or returning
 *   { double: "psvi", item: "element" | "attribute", attempted: n, normalized: "<text>" | null, as: "v" }   a Xerces
 *        ElementPSVI or AttributePSVI whose getValidationAttempted gives n and getSchemaNormalizedValue the text.
 *        With returns: { "<getter>": value | {ref} }, its other getters the DOM's nodes copy (PSVI_GETTERS below)
 *        give those, each ref read at the call; one left out gives null, 0 or false
 *   { double: "xsItem", is: "<interface>", id?: true | false, of?: {ref} | null, as: "x" }   an object of one of the
 *        schema interfaces a PSVI item hands out (XS_ITEMS below): an XSAttributeDeclaration's getTypeDefinition gives
 *        the of ref or null, an XSSimpleType's isIDType gives id
 *   { double: "domBuilderFilter", show: n, starts?: { "<node name>": n }, accepts?: { "<node name>": n }, as: "f" }   an
 *        org.w3c.dom.ls.DOMBuilderFilter whose getWhatToShow gives show; startElement and acceptNode print their
 *        node's type, name and value to System.err, then answer by its name, 1 for a name left out
 *   { double: "classLoader", resources: { "<name>": {ref} | null }, loadThrows: { "<class name>": {ref} }, as: "l" }
 *        a java.lang.ClassLoader (classLoaderDouble below) printing each call to System.err: "getResourceAsStream
 *        <name>", answering the name's ref (an inputStream double, read at the call) or null, and null for a
 *        name resources leaves out; "loadClass <name>", throwing the name's loadThrows ref or else asking the
 *        scenario's loader. Recorded as {"double": "classLoader"}
 *   { double: "xmlEntityHandler", as: "h" }   a Xerces XMLEntityHandler (org.apache.xerces.impl) printing each
 *        call to System.err: "startEntity <name> <public> <literal> <base> <expanded> <encoding>" and
 *        "endEntity <name>". A null resource identifier is a harness error on both sides
 *   { double: "xmlDTDScanner", internal: [true | false | "eof", ...], external: [...], as: "d" }   a Xerces
 *        XMLDTDScanner (dtdScannerDouble below) printing each call to System.err: setInputSource its public,
 *        system and base ids (or null), scanDTDInternalSubset and scanDTDExternalSubset their arguments, each
 *        answering the next of internal or external, "eof" throwing java.io.EOFException, and false once the
 *        list is used up. setDTDHandler and setDTDContentModelHandler are a harness error
 *   { double: "xmlGrammarPool", initial: [{ref} | null, ...] | null, retrieves: {ref} | null, as: "p" }   a Xerces
 *        XMLGrammarPool (grammarPoolDouble below) printing each call to System.err: retrieveInitialGrammarSet
 *        answers a Grammar[] of the initial refs (null: no array), retrieveGrammar the retrieves ref or null,
 *        both read at the call; cacheGrammars prints each grammar's root name
 *   { double: "xniSink", as: "k" }   an XMLDocumentHandler, XMLDTDHandler and XMLDTDContentModelHandler in one,
 *        printing each call and its arguments to System.err (DOUBLES, xniPrint below)
 *   { double: "domListenerEntry", document: {ref}, type: "<event type>", capture: true | false, does?: "stop" | "prevent",
 *        clears?: {ref}, throws?: {ref}, as: "l" }   a DocumentImpl$LEntry of that document, type and flag, as
 *        DocumentImpl.addEventListener makes (the method is outside the slice), for a Vector of the document's
 *        eventListeners. Its org.w3c.dom.events.EventListener prints each call to System.err: the event's type, phase,
 *        target and current target, and a MutationEventImpl's five fields; then it empties the clears ref (a Vector),
 *        calls the event's stopPropagation() or preventDefault(), and throws the throws ref
 *   { double: "userDataRecord", document: {ref}, data: "<text>", handles: true | false, as: "u" }   a
 *        CoreDocumentImpl$UserDataRecord of that document with the data and, when handles is true, a UserDataHandler
 *        that prints each call to System.err: "handle <operation> <key> <data> <source> <destination>"
 *   { double: "inputStream", bytes: "<hex>", reads: [n, ...], avails: [n | "ioe" | "rte", ...], as: "in" }
 *        java.io.InputStream over those bytes (inputStreamDouble below): read() gives the next byte or -1;
 *        read(byte[], int, int) gives -1 once the bytes are all read, otherwise at most the next number in reads
 *        (0 included; -1 gives -1 that time, the bytes left for the reads after it), or len once reads is used up; read(byte[]) is a harness error; available() gives the
 *        next of avails, any int, or throws IOException "available" for "ioe" and RuntimeException "available"
 *        for "rte", and 0 once avails is used up, as java.io.InputStream's own does. With "closes": "ioe", close()
 *        throws IOException "close" after printing. Each call prints to System.err ("read", "read <off> <len>",
 *        "available", "close"), so a scenario that makes one needs "err": true.
 *   { tree: "d" }   the whole tree under the Xerces DOM node the ref holds (or null), as JSON text: domTree below;
 *        test/lib/dom-tree.ts says what it holds
 *   { calls: "js" }   the calls and member reads that jsobject double logged since the last calls step, as
 *        JSON text: ["call", method, [args]] (args copied when called), ["get", name] and ["eval", script].
 *   { dialogCalls: true }   the message dialogs and exits ADL's classes made since the last dialogCalls step
 *        (each scenario starts with none), as JSON text: ["message", parent class or null, message, title,
 *        messageType] and ["exit", status]. oracle/agent/ClockAgent.java sends ADL's
 *        JOptionPane.showMessageDialog(Component, Object, String, int) and System.exit(int) to
 *        portoracle.Dialogs (oracle/stubs), which logs them; the dialog returns as after OK, and exit throws
 *        an Error a step records as thr "portoracle.Exit". A JFileChooser save dialog is logged as ["save",
 *        parent class or null, the selected file's path or null] (oracle/stubs/portoracle/StubChooser.java),
 *        and JOptionPane.showConfirmDialog(Component, Object, String, int), sent there too, as ["confirm",
 *        parent class or null, message, title, optionType]
 *   { confirmAnswer: 0 | 1 | -1 }   queues the answer to the next confirm dialog: the option the person chose
 *        (YES_OPTION 0, NO_OPTION 1) or CLOSED_OPTION -1, for closing the box. A confirm dialog with nothing
 *        queued, or an answer no dialog took by the scenario's end, is a harness error. Recorded as ret null
 *   { saveAnswer: [0, "${FILES}\\folder", "name"] | [1] | [-1] }   queues the answer to the next save dialog:
 *        approve with that folder and typed name (the folder must exist inside the scenario's own, or the
 *        chooser would keep the recording user's Documents folder; the name must be a plain file name, since
 *        a name with a folder in it, or an empty one, makes Java's setSelectedFile move the current directory,
 *        which is not what a person's approve does), cancel, or the dialog's error. A save
 *        dialog with nothing queued, or an answer no dialog took by the scenario's end, is a harness error.
 *        Recorded as ret null
 * The method/constructor is chosen by its exact JVM descriptor, so the overload is never in doubt.
 * Arguments: JSON strings, numbers (converted to the parameter's primitive or boxed type), booleans,
 * null, {"ref": "x"} for an object saved by an earlier step, and {"long": "<decimal>"} for a long
 * parameter. A number for a java.lang.Number parameter is boxed as an Integer, the one Number the reached
 * code makes (FieldUtils.verifyValueBounds); a number that is not an int is a harness error. A long given as a number must be a safe integer (|v| < 2^53); past that JSON has already
 * rounded it, so it is a harness error and the long must be given as text. A number for a java.lang.Object
 * parameter is an Integer too (XMLEntityManager.setProperty casts input-buffer-size to one), and must be an
 * int. A string argument is a new String each time, so two are never one object to Java's ==;
 * {"intern": "<text>"} gives the interned String instead, for the names the SAX parse passes as interned
 * symbols (XMLEntityManager.startEntity compares entity names by reference). A byte[] argument's elements are
 * Java's bytes, -128 to 127.
 * Each step records { ret | thr, jul, out } where ret is a string/number/boolean/null or {"obj": "<class>",
 * "str": toString()} for objects, and thr is Throwable.toString(); when that toString itself throws (a
 * DatatypeException whose key its bundle lacks: getMessage throws MissingResourceException), thr is the
 * class name, then " (toString threw " and that throwable's toString, then ")". jul/out as in sco-oracle.js.
 * A step with "thrownAs": "<ref>" keeps what it throws under that ref, so later steps can read the
 * throwable's state (XMLConfigurationException.getType, which its toString leaves out); a step that
 * returns leaves the ref unset, so the steps that use it are recorded as noRef.
 * A step with "locked": "<path>" runs while another handle holds that file open and shares no reading (Java's
 * ExtendedOpenOption.NOSHARE_READ), as a program that has a file to itself does: the file is there and has its length,
 * but opening it is FileInputStream's FileNotFoundException. Let go before the step's files are recorded.
 * An org.joda object is recorded as {"obj": "<class>", "str": "<joda>"}: recording never runs Joda code,
 * whose toString (DateTime's ISO printer) is mostly outside the slice the port translates
 * (docs/design/joda-slice.md); a scenario reads a Joda object's state with call or get steps instead.
 * A java.util.Vector holding an org.apache.xerces object is recorded as {"vector": [items]}, each item recorded
 * like any value; any other Vector by its toString.
 * An org.apache.xerces object is recorded as {"obj": "<class>", "str": "<xerces>"} for the same reason: a
 * Xerces class is translated member by member (QName's toString is not among the members the SAX parse runs).
 * In a scenario with "nodes": true, a Xerces object is recorded with the first ref that names it, "<xerces d>", or
 * "<xerces>" when none does, so a step shows which node of a DOM tree it gives; and a call or get step on a ref that
 * holds null is recorded as noRef, as one on an unset ref is, so a walk over a tree need not know its shape.
 * A scenario with "zone": "<tz id>" runs with that default zone: user.timezone and the JDK's default
 * TimeZone are set before the scenario's class loader is made (so Joda's DateTimeZone initializer reads
 * them) and restored after it. The id must be one Java 8's TimeZone.setDefaultZone can keep as the default
 * and write to user.timezone: a JDK zone id, or a normalized custom id "GMT+hh:mm" / "GMT-hh:mm" (what it
 * uses for a host zone it cannot map; TimeZone.getTimeZone(id).getID() gives the id back unchanged). Any
 * other id would make setDefaultZone fall back to a zone taken from the machine, which no scenario can
 * reproduce. Without "zone" the scenario runs in the zone run-oracle.ts pins (America/New_York).
 * A scenario with "zone" may also give "userTimezone": "" to leave user.timezone empty, as Java 8 starts
 * (src/java/TimeZone.ts): the default TimeZone is still the zone, and TimeZone.setDefault does not write
 * the property, so Joda's initializer finds it empty, as on a host where nothing read the default zone
 * before Joda's first use. No other value is accepted.
 * A scenario with "osName": "<text>" runs with System property os.name set to it (null: cleared; restored
 * after): the
 * os.name ADL's CTSEnvironmentVariable and EnvironmentVariable test for Windows 95, 98 and Me. Any scenario
 * that reaches those lookups gives it, so its golden does not depend on the recording machine's Windows
 * version (Java 8 says "Windows 11" or "Windows 10"); the replay leaves os.name unset otherwise.
 * A scenario with "props": { "java.version": "<text>" | null, "sun.os.patch.level": "<text>" | null } runs with
 * those System properties set (null: cleared) and put back after: the Java version and Windows service pack
 * ADL's SupportVerifier reports, which otherwise would be the recording JVM's and machine's. No other
 * property is accepted; the replay leaves them unset unless a scenario gives them.
 * A scenario with "env": { NAME: value | null } runs in a JVM whose environment has those variables set
 * (null: absent). run-oracle.ts starts one JVM per distinct env; this script only checks that the JVM it runs
 * in has the scenario's env ("${HOME}" in a value stands for the test home, checked only for presence).
 * A scenario with "files": true gets a new, empty folder of its own under -Dscorm.files: "${FILES}" in any
 * string argument or path stands for it, each step records the text its files gained ("files":
 * { "<relative path>": "<text added>" }, decoded as UTF-16 when the file starts with a byte order mark),
 * and the folders it gained ("dirs": [relative paths in Files.walk's order], only when there are any), and the
 * folder's path is written back as "${FILES}" in the records. Its "seed": { "<relative path>": "<ASCII
 * text>" | { "hex": "<bytes>" } | null } is made in that folder before anything is captured, so no step records
 * it: a path ending in "/" with null is a folder, any other path a file holding the text (printable ASCII, "\n"
 * and "\r") or the bytes (lowercase hex, two digits a byte); parents are made as needed.
 * A scenario with "userDir": "<path>" runs with System property user.dir set to that path ("${FILES}" in it
 * stands for the scenario's folder, so it needs "files": true, as anywhere else) and put back after: the working folder
 * Xerces's XMLEntityManager.expandSystemId and File.getAbsolutePath resolve a relative name against. The
 * replay sets the same value. Whatever a scenario gives, no record may mention this JVM's own working folder
 * (in either slash, case ignored): a scenario that reads it without "userDir" fails to record instead of
 * writing the recording machine's folder into a golden that the replay, whose working folder differs,
 * could not match anyway.
 * A scenario with "javaHome": "<path>" runs with System property java.home set to that path ("${FILES}" in it
 * stands for the scenario's folder, so it needs "files": true) and put back after: the folder Xerces's
 * ObjectFactory looks for lib\propertiesFilename in. Keep such a scenario to ObjectFactory's calls: the JDK
 * reads java.home when some of its classes initialize. The props a scenario may pin include the factory id
 * org.apache.xerces.xni.parser.XMLParserConfiguration, the system property ObjectFactory reads first.
 * A java.lang.ClassLoader a step returns is recorded as {"classLoader": "scenario"} when it is the scenario's
 * loader, by its double's name when it is one; any other is a harness error (its toString is an identity hash).
 * A scenario with "readsLogConfig": true runs with java.util.logging.config.class cleared, so
 * LogManager.readConfiguration() reads the file java.util.logging.config.file names, as in the Test Suite
 * (harness.js otherwise makes it read nothing). Its reset removes the harness's capture from the loggers, so
 * such a scenario has no log steps and records no jul entries. After it the property is set again and
 * LogManager.reset() runs (Java 8: an empty configuration, every handler closed and removed, every level
 * cleared, the root's INFO), which leaves the next scenario where the others start.
 * A scenario with "web": { "<address>": <answer> } runs with Java's HTTP going through a proxy of this JVM's own on
 * 127.0.0.1, so nothing leaves the machine. An http: address, with "/" for no path, is answered with an HTTP status
 * code; [code, "<address>"], a redirect there; or "closed", the connection closed with no answer. An https: address asks the
 * proxy for a tunnel, "CONNECT <host>:<port>", whose one answer is "refused" (403). Each step records what Java asked for
 * ("web": ["GET <address>", "CONNECT <host>:<port>"]; Java asks again after "closed", so one repeated is recorded once). An
 * address the table does not give fails to record. The proxy accepts every connection because Java 8 goes to the address
 * itself when its proxy cannot be reached. No other scenario may use the network.
 * A scenario with "err": true runs with System.err set to a UTF-8 buffer of its own (restored after it), and
 * each step records what reached it as "err" (after "out"), when anything did. Opt-in, not for every
 * scenario: Throwable.printStackTrace writes there, with "\tat ..." frames that name the JVM's call stack and
 * that the port cannot reproduce (translation-conventions.md section 4, printStackTrace), so a scenario that
 * reaches one must not set it. The first user is Xerces's DefaultErrorHandler, which prints to System.err.
 * A scenario with "clock": "<millis>" (decimal text) runs with the oracle's clock pinned there: System property
 * portoracle.clock, which portoracle.Clock answers to java.util.Date(), the Calendar paths that take "now" and
 * every ADL class (oracle/agent/ClockAgent.java); cleared after the scenario. A scenario that reads that clock
 * while nothing pins it is a harness error, since its record would differ on every run.
 * A scenario with "archive": "lms" loads the ADL jars the LMS test applet loads (TestSuite/LMSRTE/
 * LMSControls.htm: debug, util, testsuiteutil, cmidatamodel, LMSTest and joda-time, in that order) instead of
 * the SCO test pages' list (oracle/jjs/harness.js); classes found in neither list do not load. The replay has
 * one translation per class name and ignores it.
 * A scenario with "threads": true is captured with the full capture() (waits for ADL writer threads);
 * otherwise captureLight(), which is much faster and refuses to run if an ADL thread is alive.
 * SCORTETester's "Timer" thread (started by validateSCO, a plain Thread whose target is the tester) is let
 * make exactly one pass of its loop after each step, before the capture (timerPass below): the harness holds
 * the tester's monitor, waits until the Timer is blocked on it in getLMSInitFlag (the loop body's first call,
 * synchronized on the tester) or has ended, releases it, and waits until the Timer sleeps again or ends. So
 * the pass that sees a step's effects (Initialize, a clock step past the time-out) is recorded with that step,
 * whatever the Timer's own one-second sleeps did meanwhile; a pass that changes nothing records nothing. The
 * replay wakes each sleeping thread once after each step (test/lib/call-replay.ts). A second Timer alive at
 * once is a harness error: both are named "Timer", so their records could not be told apart. At the
 * scenario's end, before the clock is cleared, a live Timer is ended by setting its tester's mTestComplete
 * (its loop's test), so it never reads an unpinned clock; it records nothing on the way out.
 */
load(__DIR__ + "jjs/harness.js");

var args = arguments;
var System = Java.type("java.lang.System");
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JClass = Java.type("java.lang.Class");
var JString = Java.type("java.lang.String");
var Modifier = Java.type("java.lang.reflect.Modifier");
var InvocationTargetException = Java.type("java.lang.reflect.InvocationTargetException");
/** The boot class path JSObject stub (oracle/stubs): its window table outlives the per-scenario class loaders. */
var StubJSObject = Java.type("netscape.javascript.JSObject");
/** The boot class path stand-in for ADL's message dialogs and System.exit (oracle/stubs/portoracle/Dialogs.java). */
var Dialogs = Java.type("portoracle.Dialogs");
H.setLib(args[0]);
var scenarios = H.readJson(args[1]);

var PRIM = {
  Z: Java.type("boolean").class, B: Java.type("byte").class, C: Java.type("char").class, S: Java.type("short").class,
  I: Java.type("int").class, J: Java.type("long").class, F: Java.type("float").class, D: Java.type("double").class,
};

/** Parameter classes of a JVM method descriptor, resolved in the scenario's loader. */
function paramTypes(desc) {
  var inner = desc.substring(1, desc.indexOf(")"));
  var out = [];
  var i = 0;
  while (i < inner.length) {
    var dims = 0;
    while (inner[i] === "[") { dims++; i++; }
    var t;
    if (inner[i] === "L") {
      var end = inner.indexOf(";", i);
      var name = inner.substring(i + 1, end).replace(/\//g, ".");
      // ADL's, Joda's and Xerces's classes come from the scenario's loader (fresh statics); the JDK's from the JVM.
      t = name.indexOf("org.adl.") === 0 || name.indexOf("org.joda.") === 0 || name.indexOf("org.apache.xerces.") === 0 ? H.cls(name) : JClass.forName(name);
      i = end + 1;
    } else {
      t = PRIM[inner[i]];
      i++;
    }
    for (var d = 0; d < dims; d++) t = java.lang.reflect.Array.newInstance(t, 0).getClass();
    out.push(t);
  }
  return out;
}

var Box = Java.type("portoracle.Box");
var Clock = Java.type("portoracle.Clock");

// ---------------------------------------------------------------- SCORTETester's Timer thread (header)
var JThread = Java.type("java.lang.Thread");
var ThreadState = Java.type("java.lang.Thread.State");
var ThreadMX = Java.type("java.lang.management.ManagementFactory").getThreadMXBean();
var threadTarget = (function () {
  var f = JThread.class.getDeclaredField("target");
  f.setAccessible(true);
  return f;
})();
var TESTER = "org.adl.testsuite.rte.sco.SCORTETester";
/**
 * The live Timer threads whose target is a SCORTETester of any loader, each with that tester: read once here,
 * since Thread.exit() clears the target when the thread ends.
 */
function liveTimers() {
  var out = [];
  var it = JThread.getAllStackTraces().keySet().iterator();
  while (it.hasNext()) {
    var t = it.next();
    if (String(t.getName()) !== "Timer" || !t.isAlive()) continue;
    var target = threadTarget.get(t);
    if (target !== null && String(target.getClass().getName()) === TESTER) out.push({ thread: t, tester: target });
  }
  return out;
}
/** Waits up to limitMs for t to reach one of states (names), or for test(t); a harness error past it. */
function awaitThread(t, what, limitMs, ok) {
  var end = System.currentTimeMillis() + limitMs;
  for (;;) {
    if (ok(t)) return;
    if (System.currentTimeMillis() > end) throw new Error("Timer thread: not " + what + " within " + limitMs + " ms (state " + t.getState() + ")");
    JThread.sleep(1);
  }
}
function ended(t) {
  return t.getState() === ThreadState.TERMINATED;
}
/** Blocked on the monitor this (main) thread holds: the tester's, in getLMSInitFlag. */
function blockedOnUs(t) {
  if (t.getState() !== ThreadState.BLOCKED) return false;
  var info = ThreadMX.getThreadInfo(t.getId());
  return info !== null && info.getLockOwnerId() === JThread.currentThread().getId();
}
function asleep(t) {
  var st = t.getState();
  if (st !== ThreadState.TIMED_WAITING) return false;
  var trace = t.getStackTrace();
  return trace.length > 0 && String(trace[0].getClassName()) === "java.lang.Thread" && String(trace[0].getMethodName()) === "sleep";
}
/** One pass of the live Timer's loop, started after the step (header). */
function timerPass() {
  var timers = liveTimers();
  if (timers.length > 1) throw new Error("two SCORTETester Timer threads are alive: their records could not be told apart (header)");
  if (timers.length === 0) return;
  var t = timers[0].thread;
  var tester = timers[0].tester;
  Java.synchronized(function () {
    awaitThread(t, "blocked in getLMSInitFlag", 3000, function (x) { return ended(x) || blockedOnUs(x); });
  }, tester)();
  awaitThread(t, "asleep", 3000, function (x) { return ended(x) || asleep(x); });
}
/** Ends every live Timer through its loop's test (header), before the scenario's clock is cleared. */
function endTimers() {
  liveTimers().forEach(function (timer) {
    var t = timer.thread;
    var tester = timer.tester;
    var done = tester.getClass().getDeclaredField("mTestComplete");
    done.setAccessible(true);
    Java.synchronized(function () { done.setBoolean(tester, true); }, tester)();
    awaitThread(t, "ended", 3000, ended);
  });
}

/**
 * Stores scenario value v into the Java Object[] a at i, boxed for the parameter type (portoracle.Box:
 * a box must not pass through script code, where Nashorn would turn it back into a JS number).
 */
function put(a, i, v, type, refs) {
  if (v === null) { Box.set(a, i, null); return; }
  if (typeof v === "object" && v.ref !== undefined) {
    // A ref no earlier step named is a harness error (header), not the reflection error it would cause.
    if (!Object.prototype.hasOwnProperty.call(refs, v.ref)) throw new Error("call-oracle: unknown ref " + v.ref);
    Box.set(a, i, refs[v.ref]);
    return;
  }
  // A long given as decimal text, {"long": "-9223372036854775808"}: a JSON number cannot hold every long.
  if (typeof v === "object" && v.long !== undefined) {
    var ln = String(type.getName());
    if (ln !== "long" && ln !== "java.lang.Long") throw new Error("call-oracle: {long} argument for parameter type " + ln);
    if (typeof v.long !== "string" || !/^-?[0-9]+$/.test(v.long)) throw new Error("call-oracle: {long} argument must be decimal text");
    // Checked here, so that it is a harness error (as in the replay), not Long.parseLong's recorded exception.
    if (new java.math.BigInteger(v.long).bitLength() > 63) throw new Error("call-oracle: {long} argument " + v.long + " is outside the long range");
    Box.setLong(a, i, v.long);
    return;
  }
  // {"intern": "<text>"}: the interned String, so that two such arguments are one object to Java's == (an
  // ordinary string argument is a new String each time). For names the SAX parse passes as symbols.
  if (typeof v === "object" && v.intern !== undefined) {
    if (String(type.getName()) !== "java.lang.String") throw new Error("call-oracle: {intern} argument for parameter type " + type.getName());
    if (typeof v.intern !== "string") throw new Error("call-oracle: {intern} argument must be text");
    Box.set(a, i, new JString(withFiles(v.intern)).intern());
    return;
  }
  if (Array.isArray(v)) {
    if (!type.isArray()) throw new Error("call-oracle: array argument for non-array parameter " + type.getName());
    var comp = type.getComponentType();
    // A byte[]'s elements are Java's bytes, -128 to 127 (the replay holds them in an Int8Array).
    if (String(comp.getName()) === "byte" && !v.every(function (b) { return typeof b === "number" && Math.floor(b) === b && b >= -128 && b <= 127; })) {
      throw new Error("call-oracle: byte[] argument must be bytes, -128 to 127");
    }
    var arr = java.lang.reflect.Array.newInstance(comp, v.length);
    var tmp = Box.newArgs(1);
    for (var k = 0; k < v.length; k++) {
      put(tmp, 0, v[k], comp, refs);
      Box.arraySet(arr, k, tmp, 0);
    }
    Box.set(a, i, arr);
    return;
  }
  var n = String(type.getName());
  if (typeof v === "number") {
    switch (n) {
      case "double": case "java.lang.Double": Box.setDouble(a, i, v); return;
      case "float": case "java.lang.Float": Box.setFloat(a, i, v); return;
      case "long": case "java.lang.Long":
        // Past 2^53 a JSON number has already lost digits: such a long must be given as {"long": "<text>"}.
        if (!(Math.floor(v) === v && Math.abs(v) <= 9007199254740991)) throw new Error("call-oracle: long argument " + v + " is not a safe integer; use {\"long\": \"...\"}");
        Box.setLong(a, i, String(v));
        return;
      case "short": case "java.lang.Short": Box.setShort(a, i, v | 0); return;
      case "byte": case "java.lang.Byte": Box.setByte(a, i, v | 0); return;
      case "int": case "java.lang.Integer": Box.setInt(a, i, v | 0); return;
      // A char given as its code unit (Xerces's form, src/java/chars.ts); ADL scenarios give a one-character string.
      case "char":
        if (!(Math.floor(v) === v && v >= 0 && v <= 65535)) throw new Error("call-oracle: char argument " + v + " is not a code unit");
        Box.setChar(a, i, String.fromCharCode(v));
        return;
      // A number for a Number or Object parameter is an Integer (XMLEntityManager.setProperty's input-buffer-size).
      case "java.lang.Number":
      case "java.lang.Object":
        if (!(Math.floor(v) === v && v >= -2147483648 && v <= 2147483647)) throw new Error("call-oracle: " + (n === "java.lang.Number" ? "Number" : "Object") + " argument " + v + " is not an int");
        Box.setInt(a, i, v);
        return;
      default: throw new Error("call-oracle: number argument for parameter type " + n);
    }
  }
  if (typeof v === "boolean") { Box.setBoolean(a, i, v); return; }
  if (n === "char" || n === "java.lang.Character") { Box.setChar(a, i, String(v)); return; }
  Box.set(a, i, new JString(withFiles(v)));
}

/** The scenario's own folder ("files": true), or null. */
var filesDir = null;
/**
 * Makes a scenario's seed in its folder (header): "a/b/" null a folder, "a/b.txt" "text" a file of ASCII text,
 * "a/b.bin" {"hex": "00ff"} a file of those bytes.
 */
function seedFiles(dir, seed, name) {
  Object.keys(seed).forEach(function (rel) {
    var v = seed[rel];
    var folder = /\/$/.test(rel);
    if (folder !== (v === null)) throw new Error(name + ": seed " + rel + ": a folder ends in / with null, a file is text or hex");
    var hex = v !== null && typeof v === "object";
    if (hex && (Object.keys(v).join() !== "hex" || typeof v.hex !== "string" || !/^([0-9a-f]{2})*$/.test(v.hex))) throw new Error(name + ": seed " + rel + ": hex is lowercase, two digits a byte");
    if (!folder && !hex && (typeof v !== "string" || /[^\x20-\x7e\r\n]/.test(v))) throw new Error(name + ": seed " + rel + ": a file's text must be printable ASCII or line breaks");
    if (/(^|\/)\.\.?(\/|$)|\\|^\//.test(rel)) throw new Error(name + ": seed " + rel + ": a relative path with / between plain names");
    var p = Paths.get(dir + "\\" + rel.replace(/\/$/, "").replace(/\//g, "\\"));
    if (folder) {
      Files.createDirectories(p);
    } else {
      Files.createDirectories(p.getParent());
      if (hex) {
        var hb = [];
        for (var hi = 0; hi < v.hex.length; hi += 2) {
          var bv = parseInt(v.hex.substr(hi, 2), 16);
          hb.push(bv > 127 ? bv - 256 : bv);
        }
        Files.write(p, Java.to(hb, "byte[]"));
      } else {
        Files.write(p, new java.lang.String(v).getBytes("US-ASCII"));
      }
    }
  });
}

/** s with "${FILES}" replaced by the scenario's folder. */
function withFiles(s) {
  if (s.indexOf("${FILES}") < 0) return s;
  if (filesDir === null) throw new Error("call-oracle: ${FILES} in a scenario without files: true");
  return s.split("${FILES}").join(filesDir);
}
/** A record with the scenario's folder written back as "${FILES}". */
/**
 * A step's jul records, the threads in name order. Records of different threads are not ordered against each
 * other, and which thread logs first in a step is a race (two writer threads and the Timer), so the order the
 * capture met the threads in would differ between runs. test/lib/call-replay.ts orders them the same way.
 */
function byThreadName(jul) {
  var o = {};
  Object.keys(jul).sort().forEach(function (k) { o[k] = jul[k]; });
  return o;
}

function unFiles(v) {
  if (filesDir === null) return v;
  // The folder also as a file: URL writes it, with "/" for "\" (HTMLMessageFormatter's detailed-log link).
  if (typeof v === "string") return v.split(filesDir).join("${FILES}").split(filesDir.replace(/\\/g, "/")).join("${FILES}");
  if (Array.isArray(v)) return v.map(unFiles);
  if (v !== null && typeof v === "object") {
    var o = {};
    Object.keys(v).forEach(function (k) { o[unFiles(k)] = unFiles(v[k]); });
    return o;
  }
  return v;
}

/** The Java Object[] of a step's arguments for parameter types pts. */
function javaArgs(args, pts, refs) {
  var a = Box.newArgs(args.length);
  for (var i = 0; i < args.length; i++) put(a, i, args[i], pts[i], refs);
  return a;
}

var PRIM_DESC = { int: "I", long: "J", double: "D", float: "F", boolean: "Z", char: "C", byte: "B", short: "S", void: "V" };

/** JVM descriptor of a Class: I, [Ljava/lang/String;, Lorg/adl/X; ... */
function typeDescriptor(c) {
  var n = String(c.getName());
  if (c.isPrimitive()) return PRIM_DESC[n];
  return c.isArray() ? n.replace(/\./g, "/") : "L" + n.replace(/\./g, "/") + ";";
}

/** The declared type of what a step yields: the return descriptor, the field's type, or an object. */
function stepDescriptor(s, refs) {
  if (s.new !== undefined) return "L" + s.new.replace(/\./g, "/") + ";";
  if (s.set !== undefined) return "V";
  if (s.vector !== undefined) return "Ljava/util/Vector;";
  if (s.hashtable !== undefined) return "Ljava/util/Hashtable;";
  if (s.element !== undefined) return "Ljava/lang/Object;";
  if (s.stringBuffer !== undefined) return "Ljava/lang/StringBuffer;";
  if (s.outputStreamWriter !== undefined) return "Ljava/io/OutputStreamWriter;";
  if (s.closeWriter !== undefined) return "V";
  if (s.clock !== undefined) return "V";
  if (s.contextLoader !== undefined) return "V";
  if (s.writeTo !== undefined) return "V";
  if (s.addTo !== undefined) return "Z";
  if (s.iterate !== undefined) return "Ljava/util/Iterator;";
  if (s.logRecord !== undefined) return "Ljava/util/logging/LogRecord;";
  if (s.attributes !== undefined) return "Lorg/xml/sax/Attributes;";
  if (s.window !== undefined) return "V";
  if (s.log !== undefined) return "V";
  if (s.handlers !== undefined) return "V";
  if (s.text !== undefined) return "Ljava/lang/String;";
  if (s.calls !== undefined) return "Ljava/lang/String;";
  if (s.tree !== undefined) return "Ljava/lang/String;";
  if (s.dialogCalls !== undefined) return "Ljava/lang/String;";
  if (s.saveAnswer !== undefined) return "V";
  if (s.confirmAnswer !== undefined) return "V";
  if (s.same !== undefined) return "Z";
  if (s.double !== undefined) return "Ljava/lang/Object;";
  if (s.get !== undefined) {
    var holder = refs[s.get];
    return typeDescriptor((holder !== undefined ? findField(holder.getClass(), s.field) : findField(H.cls(s.get), s.field)).getType());
  }
  return s.desc.substring(s.desc.indexOf(")") + 1);
}

var DOUBLE_DESC = { D: 1, F: 1, "Ljava/lang/Double;": 1, "Ljava/lang/Float;": 1 };
var LONG_DESC = { J: 1, "Ljava/lang/Long;": 1 };

/**
 * A step's value as recorded, chosen by its declared type: doubles and floats as raw IEEE bits, because
 * Nashorn presents a boxed Double as a JS number, and JSON would write NaN as null (Java null's record)
 * and -0.0 as 0. Longs as decimal text. Everything else by its runtime class (ret).
 */
/** canon "entries" (header): a Hashtable's pairs of strings, in keys() order. */
function hashtableEntries(v) {
  if (!(v instanceof Java.type("java.util.Hashtable"))) throw new Error("canon entries: the result is not a Hashtable");
  var out = [];
  for (var e = v.keys(); e.hasMoreElements(); ) {
    var key = e.nextElement();
    var value = v.get(key);
    var isText = function (x) { return typeof x === "string" || x instanceof JString; };
    if (!isText(key) || !isText(value)) throw new Error("canon entries: a key or value is not a String");
    out.push([String(key), String(value)]);
  }
  return { entries: out };
}

/** canon "chars" (header): a char[] as hex, four digits per char. */
/** What a step that threw records: Throwable.toString(), or when that throws, the class name and what it threw (header). */
function thrownText(t) {
  try {
    return String(t.toString());
  } catch (e2) {
    if (!(e2 instanceof Java.type("java.lang.Throwable"))) throw e2;
    return String(t.getClass().getName()) + " (toString threw " + String(e2.toString()) + ")";
  }
}

function charsHex(v) {
  if (v === null) return { chars: null };
  if (!(v instanceof Java.type("char[]"))) throw new Error("canon chars: the result is not a char[]");
  var sb = new java.lang.StringBuilder();
  for (var i = 0; i < v.length; i++) {
    // Nashorn gives a char[] element as a Character or a number, by version: its code unit either way.
    var u = v[i];
    var h = String(java.lang.Integer.toHexString(typeof u === "number" ? u : String(u).charCodeAt(0)));
    sb.append("0000".substring(h.length)).append(h);
  }
  return { chars: String(sb.toString()) };
}

/** canon "bytes" (header): a byte[] as hex, two digits per byte. */
function bytesHex(v) {
  if (v === null) return { bytes: null };
  if (!(v instanceof Java.type("byte[]"))) throw new Error("canon bytes: the result is not a byte[]");
  var sb = new java.lang.StringBuilder();
  for (var i = 0; i < v.length; i++) {
    var b = v[i] & 0xff;
    sb.append(b < 16 ? "0" : "").append(java.lang.Integer.toHexString(b));
  }
  return { bytes: String(sb.toString()) };
}

function retTyped(v, desc) {
  if (v === null || v === undefined) return null;
  if (DOUBLE_DESC[desc]) return { double: String(java.lang.Double.doubleToRawLongBits(v)) };
  if (LONG_DESC[desc]) return { long: String(v) };
  return ret(v);
}

function ret(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean" || typeof v === "number") return v;
  if (typeof v === "string") return v;
  if (v instanceof JString) return String(v);
  // A test double handed back (MetadataData.getRootLOMNode): by its name, as the double step records it.
  for (var di = 0; di < MADE_DOUBLES.length; di++) if (MADE_DOUBLES[di][0] === v) return { double: MADE_DOUBLES[di][1] };
  // A ClassLoader (header): the scenario's by that name; any other's toString is an identity hash.
  if (v instanceof Java.type("java.lang.ClassLoader")) {
    if (v === H.loader()) return { classLoader: "scenario" };
    throw new Error("a step gave a ClassLoader that is neither the scenario's nor a double");
  }
  var c = v.getClass();
  var n = String(c.getName());
  if (n === "java.lang.Integer" || n === "java.lang.Short" || n === "java.lang.Byte") return v.intValue();
  if (n === "java.lang.Boolean") return v.booleanValue();
  if (n === "java.lang.Long") return { long: String(v) };
  if (n === "java.lang.Double" || n === "java.lang.Float") return { double: String(java.lang.Double.doubleToRawLongBits(v.doubleValue())) };
  if (n === "java.lang.Character") return String(v);
  if (v instanceof java.util.Enumeration) {
    var items = [];
    while (v.hasMoreElements()) items.push(ret(v.nextElement()));
    return { enumeration: items };
  }
  // An Iterator (Activity.getCommandsKey) is drained the same way: its toString is an identity hash.
  if (v instanceof java.util.Iterator) {
    var its = [];
    while (v.hasNext()) its.push(ret(v.next()));
    return { iterator: its };
  }
  if (c.isArray()) return { array: java.lang.reflect.Array.getLength(v) };
  // A Hashtable by its size, as the hashtable step records one: its toString prints its entries, whose own
  // toString is often an identity hash (XMLEntityManager's entities); a scenario reads them with get.
  if (v instanceof java.util.Hashtable) return { hashtable: v.size() };
  // A Vector holding a Xerces object (a parser configuration's components) by its elements, each recorded like
  // any value: its toString prints their identity hashes. Any other Vector is recorded by its toString, below.
  if (n === "java.util.Vector") {
    var vs = v.toArray();
    var xer = false;
    for (var vi = 0; vi < vs.length; vi++) if (vs[vi] !== null && String(vs[vi].getClass().getName()).indexOf("org.apache.xerces.") === 0) xer = true;
    if (xer) {
      var vr = [];
      for (var vj = 0; vj < vs.length; vj++) vr.push(ret(vs[vj]));
      return { vector: vr };
    }
  }
  // Joda objects: recording runs none of their code (header).
  if (n.indexOf("org.joda.") === 0) return { obj: n, str: "<joda>" };
  // Xerces objects likewise (header): a class is translated member by member, and its toString may not be.
  if (n.indexOf("org.apache.xerces.") === 0) return { obj: n, str: nodeName(v) };
  // An AWT component (an Applet is a Panel): its toString names it with a counter per JVM ("panel0"), so
  // it is recorded as <component>, or <component a1> when a new step made it as "a1" (header).
  if (v instanceof java.awt.Component) {
    for (var ci = 0; ci < MADE_COMPONENTS.length; ci++) {
      if (MADE_COMPONENTS[ci][0] === v) return { obj: n, str: "<component " + MADE_COMPONENTS[ci][1] + ">" };
    }
    return { obj: n, str: "<component>" };
  }
  // Object.toString() is "Class@<identity hash>", different on every run: recorded as <identity>.
  var own = c.getMethod("toString").getDeclaringClass() !== java.lang.Object.class;
  return { obj: n, str: own ? String(v.toString()) : "<identity>" };
}

/** The refs of a scenario with "nodes": true (header), or null. */
var NODE_REFS = null;
function nodeName(v) {
  if (NODE_REFS !== null) {
    for (var k in NODE_REFS) if (NODE_REFS[k] === v) return "<xerces " + k + ">";
  }
  return "<xerces>";
}

/** The tree step's fields by node type (test/lib/dom-tree.ts). */
var TREE_FIELDS = {
  5: ["baseURI"], 6: ["publicId", "systemId", "encoding", "actualEncoding", "version", "notationName", "baseURI"], 7: ["baseURI"],
  9: ["encoding", "actualEncoding", "version", "standalone", "fDocumentURI", "errorChecking", "identifiers"],
  10: ["publicID", "systemID", "internalSubset", "entities", "notations", "elements"], 12: ["publicId", "systemId", "baseURI"],
};
/** The tree step: a Xerces DOM tree as JSON text, read in the order of test/lib/dom-tree.ts. */
function domTree(root) {
  var plain = function (v) { return v === null || v === undefined ? null : typeof v === "boolean" || typeof v === "number" ? v : String(v); };
  var nodesOf = function (map) {
    if (map === null) return null;
    var out = [];
    for (var i = 0; i < map.getLength(); i++) out.push(dump(map.item(i)));
    return out;
  };
  var dump = function (n) {
    var type = Number(n.getNodeType());
    var head = [type, plain(n.getNodeName()), plain(n.getNodeValue()), plain(n.getNamespaceURI()), plain(n.getLocalName())];
    var attributes = nodesOf(n.getAttributes());
    var kids = [];
    for (var c = n.getFirstChild(); c !== null; c = c.getNextSibling()) kids.push(dump(c));
    // After the children: a deferred document type sorts its own into its maps when they are first asked for.
    var fields = (TREE_FIELDS[type] || []).map(function (name) {
      var v = findField(n.getClass(), name).get(n);
      if (name === "entities" || name === "notations" || name === "elements") return nodesOf(v);
      if (name !== "identifiers" || v === null) return plain(v);
      var ids = [];
      for (var e = v.keys(); e.hasMoreElements(); ) { var k = e.nextElement(); ids.push([String(k), plain(v.get(k).getNodeName())]); }
      return ids.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    });
    return head.concat([Number(findField(n.getClass(), "flags").get(n)), fields, attributes, kids]);
  };
  return JSON.stringify(root === null ? null : dump(root));
}

function findField(c, name) {
  for (var k = c; k !== null; k = k.getSuperclass()) {
    try {
      var f = k.getDeclaredField(name);
      f.setAccessible(true);
      return f;
    } catch (e) {
      // keep looking in the superclass
    }
  }
  throw new Error("no field " + name + " on " + c.getName());
}

/** Every double a double step made, with its name: [object, name] pairs, for ret. */
var MADE_DOUBLES = [];
/** Every AWT component a new step made and named: [object, ref name] pairs, for ret. */
var MADE_COMPONENTS = [];

/** The test doubles a double step can make (header); test/lib/doubles.ts mirrors each one. */
var DOUBLES = {
  // An org.w3c.dom.Node that implements nothing: MetadataData stores its root LOM node and hands it back
  // without calling it.
  w3cNode: { cls: "org.w3c.dom.Node", methods: {} },
  // A PackageChecker (abstract; no checker is translated yet) whose check() returns null: for the
  // constructor and the mResult field.
  packageChecker: { cls: "org.adl.validator.packagechecker.PackageChecker", methods: { check: function () { return null; } } },
  // An LmsLoggerInterface (LmsLogger and LMSTestManager are not translated yet) whose addMessage prints the
  // log name, the message type and its text to System.out, where the step's captured output records them.
  lmsLogger: {
    cls: "org.adl.logging.LmsLoggerInterface",
    methods: {
      addMessage: function (log, message) {
        java.lang.System.out.println("addMessage " + log + " " + message.getMessageType() + " " + message.getMessageText());
      },
    },
  },
  // A DurationField that is not precise: PreciseDurationDateTimeField and PreciseDateTimeField refuse one.
  impreciseDurationField: { cls: "org.joda.time.DurationField", methods: { isPrecise: function () { return false; } } },
  // A supported DateTimeField with values 0..99 and no duration field: DividedDateTimeField and
  // RemainderDateTimeField then have no duration (range) field of their own.
  unitlessDateTimeField: {
    cls: "org.joda.time.DateTimeField",
    methods: {
      isSupported: function () { return true; },
      getDurationField: function () { return null; },
      getMinimumValue: function () { return 0; },
      getMaximumValue: function () { return 99; },
    },
  },
  // A Xerces XMLLocator with a distinct value for each getter (no scanner is translated yet), so each field
  // XMLParseException copies from it is told apart.
  xmlLocator: {
    cls: "org.apache.xerces.xni.XMLLocator",
    methods: {
      getPublicId: function () { return "-//ADL//PUBLIC"; },
      getLiteralSystemId: function () { return "imsmanifest.xml"; },
      getExpandedSystemId: function () { return "file:///C:/pkg/imsmanifest.xml"; },
      getBaseSystemId: function () { return "file:///C:/pkg/"; },
      getLineNumber: function () { return 7; },
      getColumnNumber: function () { return 13; },
    },
  },
  // A Xerces XMLLocator whose expanded system id has no "/" (DefaultErrorHandler prints it whole), its public
  // and base ids null.
  xmlLocatorBare: {
    cls: "org.apache.xerces.xni.XMLLocator",
    methods: {
      getPublicId: function () { return null; },
      getLiteralSystemId: function () { return "bare.xml"; },
      getExpandedSystemId: function () { return "bare.xml"; },
      getBaseSystemId: function () { return null; },
      getLineNumber: function () { return 1; },
      getColumnNumber: function () { return 0; },
    },
  },
  // A Xerces XMLErrorHandler that prints each report (which method, the domain, the key and the exception) to
  // System.err, where a scenario with "err": true records it, and returns: so a fatal error is XMLErrorReporter's
  // own to throw.
  xmlErrorHandler: {
    cls: "org.apache.xerces.xni.parser.XMLErrorHandler",
    methods: {
      warning: function (domain, key, e) { System.err.println("warning " + domain + " " + key + " " + e.toString()); },
      error: function (domain, key, e) { System.err.println("error " + domain + " " + key + " " + e.toString()); },
      fatalError: function (domain, key, e) { System.err.println("fatalError " + domain + " " + key + " " + e.toString()); },
    },
  },
  // A Xerces EntityState (org.apache.xerces.impl.validation) standing for the DTD grammar the parse gives
  // ValidationState: isEntityUnparsed prints the name it is asked about to System.err, where a scenario with
  // "err": true records it, and answers true for "logo" and "chart", false for any other name and for null.
  entityState: {
    cls: "org.apache.xerces.impl.validation.EntityState",
    methods: {
      isEntityUnparsed: function (name) { System.err.println("isEntityUnparsed " + name); return name !== null && (String(name) === "logo" || String(name) === "chart"); },
    },
  },
  // A Xerces XMLEntityHandler that prints each call to System.err (header), where a scenario with "err": true
  // records it.
  xmlEntityHandler: {
    cls: "org.apache.xerces.impl.XMLEntityHandler",
    methods: {
      startEntity: function (name, id, encoding) { System.err.println("startEntity " + name + " " + resourceIds(id) + " " + encoding); },
      endEntity: function (name) { System.err.println("endEntity " + name); },
    },
  },
  // A Xerces XNI handler for each of the three pipelines XMLDTDProcessor and XMLDTDValidator pass events down:
  // XMLDocumentHandler, XMLDTDHandler and XMLDTDContentModelHandler in one, printing each call and its arguments
  // to System.err (xniText below), where a scenario with "err": true records them. The arguments are printed at
  // the call, since the scanner reuses its QNames and buffers.
  xniSink: {
    cls: "org.apache.xerces.xni.XMLDocumentHandler",
    also: ["org.apache.xerces.xni.XMLDTDHandler", "org.apache.xerces.xni.XMLDTDContentModelHandler"],
    methods: {
      startDocument: function (l, enc, a) { xniPrint("startDocument", [xniIds(l), enc, xniAug(a)]); },
      xmlDecl: function (v, enc, sa, a) { xniPrint("xmlDecl", [v, enc, sa, xniAug(a)]); },
      doctypeDecl: function (root, pub, sys, a) { xniPrint("doctypeDecl", [root, pub, sys, xniAug(a)]); },
      comment: function (t, a) { xniPrint("comment", [xniStr(t), xniAug(a)]); },
      processingInstruction: function (target, d, a) { xniPrint("processingInstruction", [target, xniStr(d), xniAug(a)]); },
      startPrefixMapping: function (p, u, a) { xniPrint("startPrefixMapping", [p, u, xniAug(a)]); },
      startElement: function (q, at, a) { xniPrint("startElement", [xniQName(q), xniAttrs(at), xniAug(a)]); },
      emptyElement: function (q, at, a) { xniPrint("emptyElement", [xniQName(q), xniAttrs(at), xniAug(a)]); },
      startGeneralEntity: function (n, id, enc, a) { xniPrint("startGeneralEntity", [n, xniIds(id), enc, xniAug(a)]); },
      textDecl: function (v, enc, a) { xniPrint("textDecl", [v, enc, xniAug(a)]); },
      endGeneralEntity: function (n, a) { xniPrint("endGeneralEntity", [n, xniAug(a)]); },
      characters: function (t, a) { xniPrint("characters", [xniStr(t), xniAug(a)]); },
      ignorableWhitespace: function (t, a) { xniPrint("ignorableWhitespace", [xniStr(t), xniAug(a)]); },
      endElement: function (q, a) { xniPrint("endElement", [xniQName(q), xniAug(a)]); },
      endPrefixMapping: function (p, a) { xniPrint("endPrefixMapping", [p, xniAug(a)]); },
      startCDATA: function (a) { xniPrint("startCDATA", [xniAug(a)]); },
      endCDATA: function (a) { xniPrint("endCDATA", [xniAug(a)]); },
      endDocument: function (a) { xniPrint("endDocument", [xniAug(a)]); },
      setDocumentSource: function (src) { xniPrint("setDocumentSource", [src === null ? null : "source"]); },
      startDTD: function (l, a) { xniPrint("startDTD", [xniIds(l), xniAug(a)]); },
      startParameterEntity: function (n, id, enc, a) { xniPrint("startParameterEntity", [n, xniIds(id), enc, xniAug(a)]); },
      endParameterEntity: function (n, a) { xniPrint("endParameterEntity", [n, xniAug(a)]); },
      startExternalSubset: function (id, a) { xniPrint("startExternalSubset", [xniIds(id), xniAug(a)]); },
      endExternalSubset: function (a) { xniPrint("endExternalSubset", [xniAug(a)]); },
      elementDecl: function (n, m, a) { xniPrint("elementDecl", [n, m, xniAug(a)]); },
      startAttlist: function (n, a) { xniPrint("startAttlist", [n, xniAug(a)]); },
      attributeDecl: function (el, at, type, en, dt, dv, ndv, a) { xniPrint("attributeDecl", [el, at, type, xniArr(en), dt, xniStr(dv), xniStr(ndv), xniAug(a)]); },
      endAttlist: function (a) { xniPrint("endAttlist", [xniAug(a)]); },
      internalEntityDecl: function (n, t, nt, a) { xniPrint("internalEntityDecl", [n, xniStr(t), xniStr(nt), xniAug(a)]); },
      externalEntityDecl: function (n, id, a) { xniPrint("externalEntityDecl", [n, xniIds(id), xniAug(a)]); },
      unparsedEntityDecl: function (n, id, no, a) { xniPrint("unparsedEntityDecl", [n, xniIds(id), no, xniAug(a)]); },
      notationDecl: function (n, id, a) { xniPrint("notationDecl", [n, xniIds(id), xniAug(a)]); },
      startConditional: function (t, a) { xniPrint("startConditional", [String(t), xniAug(a)]); },
      ignoredCharacters: function (t, a) { xniPrint("ignoredCharacters", [xniStr(t), xniAug(a)]); },
      endConditional: function (a) { xniPrint("endConditional", [xniAug(a)]); },
      endDTD: function (a) { xniPrint("endDTD", [xniAug(a)]); },
      startContentModel: function (n, a) { xniPrint("startContentModel", [n, xniAug(a)]); },
      any: function (a) { xniPrint("any", [xniAug(a)]); },
      empty: function (a) { xniPrint("empty", [xniAug(a)]); },
      startGroup: function (a) { xniPrint("startGroup", [xniAug(a)]); },
      pcdata: function (a) { xniPrint("pcdata", [xniAug(a)]); },
      element: function (n, a) { xniPrint("element", [n, xniAug(a)]); },
      separator: function (t, a) { xniPrint("separator", [String(t), xniAug(a)]); },
      occurrence: function (t, a) { xniPrint("occurrence", [String(t), xniAug(a)]); },
      endGroup: function (a) { xniPrint("endGroup", [xniAug(a)]); },
      endContentModel: function (a) { xniPrint("endContentModel", [xniAug(a)]); },
    },
  },
  // A Xerces XMLDocumentSource that prints the handler XMLDTDValidator gives it when it takes itself out of the
  // pipeline (no grammar): "setDocumentHandler handler" or "setDocumentHandler null".
  xmlDocumentSource: {
    cls: "org.apache.xerces.xni.parser.XMLDocumentSource",
    methods: {
      setDocumentHandler: function (h) { xniPrint("setDocumentHandler", [h === null ? null : "handler"]); },
    },
  },
};

/**
 * The xniSink double's text (DOUBLES): the method's name and each argument, a space between. A QName is its four
 * parts in braces; an XMLAttributes its length and each attribute's qname=value/non-normalized value/specified
 * in brackets; an XMLString its text in brackets; a resource identifier or locator its four ids; a String[]
 * its elements in brackets; Augmentations "aug". Null is "null" for each.
 */
function xniPrint(method, parts) {
  System.err.println(method + " " + parts.map(function (p) { return p === null || p === undefined ? "null" : String(p); }).join(" "));
}
function xniQName(q) {
  return q === null ? null : "{" + q.prefix + "," + q.localpart + "," + q.rawname + "," + q.uri + "}";
}
function xniAttrs(at) {
  if (at === null) return null;
  var n = at.getLength();
  var each = [];
  for (var i = 0; i < n; i++) each.push(at.getQName(i) + "=" + at.getValue(i) + "/" + at.getNonNormalizedValue(i) + "/" + at.isSpecified(i));
  return n + "[" + each.join(" ") + "]";
}
function xniStr(t) {
  return t === null ? null : "[" + t.toString() + "]";
}
function xniIds(id) {
  return id === null ? null : resourceIds(id);
}
function xniArr(a) {
  return a === null ? null : "[" + Java.from(a).map(function (x) { return x === null ? "null" : String(x); }).join(",") + "]";
}
function xniAug(a) {
  return a === null ? null : "aug";
}

/**
 * The xmlGrammarPool double (header): a Xerces XMLGrammarPool that prints each call to System.err and answers
 * retrieveInitialGrammarSet with a Grammar[] of the step's initial refs (null: a null array) and retrieveGrammar
 * with the step's retrieves ref or null, both read at the call. cacheGrammars prints each grammar's root name.
 */
function grammarPoolDouble(s, refs) {
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && Object.prototype.hasOwnProperty.call(refs, v.ref); };
  if (s.initial !== null && !(Array.isArray(s.initial) && s.initial.every(function (v) { return v === null || isRef(v); }))) throw new Error("xmlGrammarPool double: initial must be a list of refs and nulls, or null");
  if (s.retrieves !== null && !isRef(s.retrieves)) throw new Error("xmlGrammarPool double: retrieves must be a ref or null");
  var G = H.cls("org.apache.xerces.xni.grammars.Grammar");
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.xni.grammars.XMLGrammarPool")));
  return new Adapter({
    retrieveInitialGrammarSet: function (type) {
      xniPrint("retrieveInitialGrammarSet", [type]);
      if (s.initial === null) return null;
      var out = java.lang.reflect.Array.newInstance(G, s.initial.length);
      for (var i = 0; i < s.initial.length; i++) java.lang.reflect.Array.set(out, i, s.initial[i] === null ? null : refs[s.initial[i].ref]);
      return out;
    },
    retrieveGrammar: function (d) {
      xniPrint("retrieveGrammar", [d === null ? null : resourceIds(d) + " " + d.getRootName()]);
      return s.retrieves === null ? null : refs[s.retrieves.ref];
    },
    cacheGrammars: function (type, gs) {
      xniPrint("cacheGrammars", [type, gs === null ? null : "[" + Java.from(gs).map(function (g) { return g === null ? "null" : String(g.getGrammarDescription().getRootName()); }).join(",") + "]"]);
    },
  });
}

/** The domListenerEntry double (header). */
function listenerEntryDouble(s, refs) {
  if (typeof s.type !== "string" || typeof s.capture !== "boolean") throw new Error("domListenerEntry double: type must be a string and capture a boolean");
  if (s.does !== undefined && s.does !== "stop" && s.does !== "prevent") throw new Error("domListenerEntry double: does must be stop or prevent");
  var name = function (n) { return n === null ? null : nodeName(n); };
  var Listener = Java.extend(Java.type("org.w3c.dom.events.EventListener"));
  var listener = new Listener({
    handleEvent: function (e) {
      var f = function (k) { var x = findField(e.getClass(), k); return x.get(e); };
      var parts = [f("type"), f("eventPhase"), name(f("target")), name(f("currentTarget"))];
      if (String(e.getClass().getName()) === "org.apache.xerces.dom.events.MutationEventImpl") parts.push(name(f("relatedNode")), f("prevValue"), f("newValue"), f("attrName"), f("attrChange"));
      xniPrint("handleEvent", parts);
      if (s.clears !== undefined) refs[s.clears.ref].removeAllElements();
      if (s.does === "stop") e.stopPropagation();
      if (s.does === "prevent") e.preventDefault();
      if (s.throws !== undefined) H.rethrow(refs[s.throws.ref]);
    },
  });
  var k = H.cls("org.apache.xerces.dom.DocumentImpl$LEntry").getDeclaredConstructors()[0];
  k.setAccessible(true);
  return k.newInstance(refs[s.document.ref], new JString(s.type), listener, java.lang.Boolean.valueOf(s.capture));
}

/** The userDataRecord double (header). */
function userDataRecordDouble(s, refs) {
  if (typeof s.data !== "string" || typeof s.handles !== "boolean") throw new Error("userDataRecord double: data must be a string and handles a boolean");
  var handler = null;
  if (s.handles) {
    var Handler = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.dom3.UserDataHandler")));
    handler = new Handler({ handle: function (op, key, data, src, dst) { xniPrint("handle", [op, key, data, nodeName(src), nodeName(dst)]); } });
  }
  var k = null;
  Java.from(H.cls("org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord").getDeclaredConstructors()).forEach(function (c) { if (c.getParameterCount() === 3) k = c; });
  k.setAccessible(true);
  return k.newInstance(refs[s.document.ref], new JString(s.data), handler);
}

/** A Xerces XMLResourceIdentifier's four ids, as the entity doubles print them (header); null is refused. */
function resourceIds(id) {
  if (id === null) throw new Error("entity double: a null resource identifier");
  return id.getPublicId() + " " + id.getLiteralSystemId() + " " + id.getBaseSystemId() + " " + id.getExpandedSystemId();
}

/**
 * The xmlComponentManager double (header): a Xerces XMLComponentManager that prints each name it is asked for to
 * System.err, then gives the step's answer: feature (a boolean) and property ({ref} or null). One the step leaves
 * out throws an XNIException naming it, as Xerces's own managers do for a name they do not know.
 */
function componentManagerDouble(s, refs) {
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && own(refs, v.ref); };
  var isMap = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v); };
  if (s.feature !== undefined && typeof s.feature !== "boolean") throw new Error("xmlComponentManager double: feature must be a boolean");
  var p = s.property;
  if (p !== undefined && p !== null && !isRef(p)) throw new Error("xmlComponentManager double: property must be a ref or null");
  var fs = s.features === undefined ? {} : s.features;
  if (!isMap(fs) || !Object.keys(fs).every(function (k) { return typeof fs[k] === "boolean" || fs[k] === "xce"; })) throw new Error("xmlComponentManager double: features must map names to a boolean or \"xce\"");
  var ps = s.properties === undefined ? {} : s.properties;
  if (!isMap(ps) || !Object.keys(ps).every(function (k) { return ps[k] === null || ps[k] === "xce" || isRef(ps[k]); })) throw new Error("xmlComponentManager double: properties must map names to a ref, null or \"xce\"");
  var refuse = function (name) {
    var made = H.cls("org.apache.xerces.xni.XNIException").getConstructor(Java.to([JString.class], "java.lang.Class[]")).newInstance(Java.to(["unknown " + name], "java.lang.Object[]"));
    Box.raise(made);
  };
  // XMLConfigurationException(NOT_RECOGNIZED, name): the short is put in the argument array as a Short.
  var xce = function (name) {
    var xa = Box.newArgs(2);
    Box.setShort(xa, 0, 0);
    Box.set(xa, 1, new JString(name));
    var made = H.cls("org.apache.xerces.xni.parser.XMLConfigurationException").getConstructor(Java.to([java.lang.Short.TYPE, JString.class], "java.lang.Class[]")).newInstance(xa);
    Box.raise(made);
  };
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.xni.parser.XMLComponentManager")));
  return new Adapter({
    getFeature: function (name) {
      System.err.println("getFeature " + name);
      var key = String(name);
      if (own(fs, key)) {
        if (fs[key] === "xce") xce(key);
        return fs[key];
      }
      if (s.feature === undefined) refuse(name);
      return s.feature;
    },
    getProperty: function (name) {
      System.err.println("getProperty " + name);
      var key = String(name);
      if (own(ps, key)) {
        if (ps[key] === "xce") xce(key);
        return ps[key] === null ? null : refs[ps[key].ref];
      }
      if (p === undefined) refuse(name);
      return p === null ? null : refs[p.ref];
    },
  });
}

/** The xmlEntityResolver double (header): prints its four ids, then answers the step's ref, read at the call, or null. */
function entityResolverDouble(s, refs) {
  var r = s.resolves;
  var by = s.byId;
  if (by !== undefined) {
    var isRefTo = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && Object.prototype.hasOwnProperty.call(refs, v.ref); };
    if (r !== undefined || by === null || typeof by !== "object" || Array.isArray(by) || !Object.keys(by).every(function (k) { return by[k] === null || isRefTo(by[k]); })) throw new Error("xmlEntityResolver double: byId must map system ids to a ref or null, without resolves");
  } else if (r !== null && (r === undefined || typeof r !== "object" || Array.isArray(r) || Object.keys(r).join() !== "ref" || !Object.prototype.hasOwnProperty.call(refs, r.ref))) throw new Error("xmlEntityResolver double: resolves must be a ref or null");
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.xni.parser.XMLEntityResolver")));
  return new Adapter({
    resolveEntity: function (id) {
      System.err.println("resolveEntity " + resourceIds(id));
      if (by !== undefined) {
        var k = String(id.getLiteralSystemId());
        if (!Object.prototype.hasOwnProperty.call(by, k)) throw new Error("xmlEntityResolver double: no answer for the system id " + k);
        return by[k] === null ? null : refs[by[k].ref];
      }
      return r === null ? null : refs[r.ref];
    },
  });
}

/** The saxErrorHandler double (header): prints each report and its wrapped exception, then throws the method's ref or returns. */
function saxErrorHandlerDouble(s, refs) {
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && own(refs, v.ref); };
  var t = s.throws === undefined ? {} : s.throws;
  if (t === null || typeof t !== "object" || Array.isArray(t) || !Object.keys(t).every(function (k) { return (k === "warning" || k === "error" || k === "fatalError") && isRef(t[k]); })) throw new Error("saxErrorHandler double: throws must map warning, error and fatalError to a ref");
  if (s.source !== undefined) throw new Error("double step: source belongs to the saxEntityResolver double only");
  var report = function (method, e) {
    var x = e.getException();
    System.err.println(method + " " + e.toString() + " | " + (x === null ? "null" : x.toString()));
    if (own(t, method)) Box.raise(refs[t[method].ref]);
  };
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.xml.sax.ErrorHandler")));
  return new Adapter({
    warning: function (e) { report("warning", e); },
    error: function (e) { report("error", e); },
    fatalError: function (e) { report("fatalError", e); },
  });
}

/** The saxEntityResolver double (header): prints the two ids, then throws the throws ref or answers the source ref or null. */
function saxEntityResolverDouble(s, refs) {
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && own(refs, v.ref); };
  var hasSource = s.source !== undefined;
  var hasThrows = s.throws !== undefined;
  if (hasSource === hasThrows || (hasSource && s.source !== null && !isRef(s.source)) || (hasThrows && !isRef(s.throws))) throw new Error("saxEntityResolver double: give exactly one of source, a ref or null, and throws, a ref");
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.xml.sax.EntityResolver")));
  return new Adapter({
    resolveEntity: function (publicId, systemId) {
      System.err.println("resolveEntity " + publicId + " " + systemId);
      if (hasThrows) Box.raise(refs[s.throws.ref]);
      return s.source === null ? null : refs[s.source.ref];
    },
  });
}

/** The methods of each kind of saxHandler double. */
var SAX_HANDLERS = {
  content: { cls: "org.xml.sax.ContentHandler", methods: ["setDocumentLocator", "startDocument", "endDocument", "startPrefixMapping", "endPrefixMapping", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"] },
  document: { cls: "org.xml.sax.DocumentHandler", methods: ["setDocumentLocator", "startDocument", "endDocument", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"] },
  dtd: { cls: "org.xml.sax.DTDHandler", methods: ["notationDecl", "unparsedEntityDecl"] },
  lexical: { cls: "org.xml.sax.ext.LexicalHandler", methods: ["startDTD", "endDTD", "startEntity", "endEntity", "startCDATA", "endCDATA", "comment"] },
  decl: { cls: "org.xml.sax.ext.DeclHandler", methods: ["elementDecl", "attributeDecl", "internalEntityDecl", "externalEntityDecl"] },
};

/**
 * The saxHandler double (header). Everything is printed at the call, since the parser reuses its attributes
 * object and its buffers, and its locator is live: a string in brackets (null bare); characters, whitespace and a
 * comment as the offset, the length and the text in that range of the array; attributes as their count and, of a
 * ContentHandler, each one's uri, local name, qualified name, type, value and value by its name, of a
 * DocumentHandler each one's type and value (AttributeList.getName is outside the slice); a locator as its system
 * id, printed again at each startElement.
 */
function saxHandlerDouble(s, refs) {
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && own(refs, v.ref); };
  if (typeof s.kind !== "string" || !own(SAX_HANDLERS, s.kind)) throw new Error("saxHandler double: kind must be content, document, dtd, lexical or decl");
  var k = SAX_HANDLERS[s.kind];
  var t = s.throws === undefined ? {} : s.throws;
  if (t === null || typeof t !== "object" || Array.isArray(t) || !Object.keys(t).every(function (m) { return k.methods.indexOf(m) >= 0 && isRef(t[m]); })) throw new Error("saxHandler double: throws must map the kind's methods to a ref");
  if (s.source !== undefined) throw new Error("double step: source belongs to the saxEntityResolver double only");
  var q = function (v) { return v === null ? "null" : "[" + v + "]"; };
  var range = function (ch, start, length) { return start + " " + length + " " + q(new JString(ch, start, length)); };
  var locator = null;
  var say = function (method, parts) {
    System.err.println([s.kind + "." + method].concat(parts).join(" "));
    if (own(t, method)) Box.raise(refs[t[method].ref]);
  };
  var strings = function (method) { return function () { say(method, Array.prototype.slice.call(arguments).map(q)); }; };
  var chars = function (method) { return function (ch, start, length) { say(method, [range(ch, start, length)]); }; };
  var where = function () { return "@" + (locator === null ? "none" : q(locator.getSystemId())); };
  var impl = {};
  k.methods.forEach(function (m) { impl[m] = strings(m); });
  if (s.kind === "lexical") impl.comment = chars("comment");
  if (s.kind === "content" || s.kind === "document") {
    impl.setDocumentLocator = function (l) { locator = l; say("setDocumentLocator", [where()]); };
    impl.characters = chars("characters");
    impl.ignorableWhitespace = chars("ignorableWhitespace");
  }
  if (s.kind === "content") {
    impl.startElement = function (uri, local, qName, atts) {
      var n = atts.getLength();
      var each = [];
      for (var i = 0; i < n; i++) each.push([atts.getURI(i), atts.getLocalName(i), atts.getQName(i), atts.getType(i), atts.getValue(i), atts.getValue(atts.getQName(i))].map(q).join(""));
      say("startElement", [q(uri), q(local), q(qName), n].concat(each, [where()]));
    };
  }
  if (s.kind === "document") {
    impl.startElement = function (name, atts) {
      var n = atts.getLength();
      var each = [];
      for (var i = 0; i < n; i++) each.push([atts.getType(i), atts.getValue(i)].map(q).join(""));
      say("startElement", [q(name), n].concat(each, [where()]));
    };
  }
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls(k.cls)));
  return new Adapter(impl);
}

/** The psvi double (header). */
function psviDouble(s, refs) {
  if (s.item !== "element" && s.item !== "attribute") throw new Error("psvi double: item must be element or attribute");
  if (typeof s.attempted !== "number" || s.attempted !== (s.attempted | 0)) throw new Error("psvi double: attempted must be an int");
  if (s.normalized !== null && typeof s.normalized !== "string") throw new Error("psvi double: normalized must be a string or null");
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.xni.psvi." + (s.item === "element" ? "ElementPSVI" : "AttributePSVI"))));
  var returns = s.returns === undefined ? {} : s.returns;
  Object.keys(returns).forEach(function (k) { if (PSVI_GETTERS[s.item].indexOf(k) < 0) throw new Error("psvi double: returns names no getter of the item: " + k); });
  var methods = {
    getValidationAttempted: function () { return s.attempted; },
    getSchemaNormalizedValue: function () { return s.normalized; },
  };
  PSVI_GETTERS[s.item].forEach(function (k) {
    methods[k] = function () {
      if (!Object.prototype.hasOwnProperty.call(returns, k)) return k === "getValidity" ? 0 : k === "getIsSchemaSpecified" ? false : null;
      var v = returns[k];
      return v !== null && typeof v === "object" ? refs[v.ref] : v;
    };
  });
  return new Adapter(methods);
}

/** The getters a psvi double's returns may answer, by item. */
var PSVI_GETTERS = {"element":["getValidationContext","getValidity","getErrorCodes","getTypeDefinition","getMemberTypeDefinition","getIsSchemaSpecified","getElementDeclaration","getNotation","getSchemaInformation"],"attribute":["getValidationContext","getValidity","getErrorCodes","getTypeDefinition","getMemberTypeDefinition","getIsSchemaSpecified","getAttributeDeclaration"]};
/** The interfaces an xsItem double may be. */
var XS_ITEMS = { XSAttributeDeclaration: "impl.xs.psvi.", XSElementDeclaration: "impl.xs.psvi.", XSNotationDeclaration: "impl.xs.psvi.", XSModel: "impl.xs.psvi.", StringList: "impl.xs.psvi.", XSTypeDefinition: "impl.xs.psvi.", XSSimpleTypeDefinition: "impl.xs.psvi.", XSSimpleType: "impl.dv." };
function adapterOf(name) { return Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls(name))); }
/** The xsItem double (header). */
function xsItemDouble(s, refs) {
  if (!Object.prototype.hasOwnProperty.call(XS_ITEMS, s.is)) throw new Error("xsItem double: is must be one of " + Object.keys(XS_ITEMS).join());
  if ((s.id !== undefined) !== (s.is === "XSSimpleType") || (s.id !== undefined && typeof s.id !== "boolean")) throw new Error("xsItem double: id is a boolean, for an XSSimpleType alone");
  if ((s.of !== undefined) !== (s.is === "XSAttributeDeclaration")) throw new Error("xsItem double: of is for an XSAttributeDeclaration alone");
  var methods = {};
  if (s.id !== undefined) methods.isIDType = function () { return s.id; };
  if (s.of !== undefined) methods.getTypeDefinition = function () { return s.of === null ? null : refs[s.of.ref]; };
  return new (adapterOf("org.apache.xerces." + XS_ITEMS[s.is] + s.is))(methods);
}
/** The domBuilderFilter double (header). */
function builderFilterDouble(s) {
  if (typeof s.show !== "number" || s.show !== (s.show | 0)) throw new Error("domBuilderFilter double: show must be an int");
  var answer = function (kind, map) {
    return function (n) {
      System.err.println(kind + " " + n.getNodeType() + " " + n.getNodeName() + " " + n.getNodeValue());
      var name = String(n.getNodeName());
      return map !== undefined && Object.prototype.hasOwnProperty.call(map, name) ? map[name] : 1;
    };
  };
  return new (adapterOf("org.w3c.dom.ls.DOMBuilderFilter"))({ getWhatToShow: function () { return s.show; }, startElement: answer("startElement", s.starts), acceptNode: answer("acceptNode", s.accepts) });
}

/** The classLoader double (header): prints each call, then answers a resource's ref or null, or throws a class's ref or asks the scenario's loader. */
function classLoaderDouble(s, refs) {
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var isRef = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).join() === "ref" && own(refs, v.ref); };
  var isMap = function (m) { return m !== null && typeof m === "object" && !Array.isArray(m); };
  var res = s.resources === undefined ? {} : s.resources;
  var lt = s.loadThrows === undefined ? {} : s.loadThrows;
  if (!isMap(res) || !Object.keys(res).every(function (k) { return res[k] === null || isRef(res[k]); })) throw new Error("classLoader double: resources must map names to a ref or null");
  if (!isMap(lt) || !Object.keys(lt).every(function (k) { return isRef(lt[k]); })) throw new Error("classLoader double: loadThrows must map class names to a ref");
  var scenarioLoader = H.loader();
  var Adapter = Java.extend(Java.type("java.lang.ClassLoader"));
  return new Adapter({
    loadClass: function (name) {
      System.err.println("loadClass " + name);
      if (name !== null && own(lt, String(name))) Box.raise(refs[lt[String(name)].ref]);
      return scenarioLoader.loadClass(name);
    },
    getResourceAsStream: function (name) {
      System.err.println("getResourceAsStream " + name);
      return name !== null && own(res, String(name)) && res[String(name)] !== null ? refs[res[String(name)].ref] : null;
    },
  });
}

/**
 * The xmlDTDScanner double (header): a Xerces XMLDTDScanner standing for the DTD scanner (part (d) entry 10) that
 * XMLDocumentScannerImpl hands its subsets to, answering from the step's two lists.
 */
function dtdScannerDouble(s) {
  var ok = function (l) { return l === undefined || (Array.isArray(l) && l.every(function (v) { return v === true || v === false || v === "eof"; })); };
  if (!ok(s.internal) || !ok(s.external)) throw new Error("xmlDTDScanner double: internal and external must be lists of true, false and \"eof\"");
  var internal = s.internal === undefined ? [] : s.internal.slice();
  var external = s.external === undefined ? [] : s.external.slice();
  var answer = function (l) {
    var v = l.length === 0 ? false : l.shift();
    if (v === "eof") Box.raise(new (Java.type("java.io.EOFException"))());
    return v;
  };
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("org.apache.xerces.xni.parser.XMLDTDScanner")));
  return new Adapter({
    setInputSource: function (i) { System.err.println("setInputSource " + (i === null ? "null" : i.getPublicId() + " " + i.getSystemId() + " " + i.getBaseSystemId())); },
    scanDTDInternalSubset: function (c, sa, ext) { System.err.println("scanDTDInternalSubset " + c + " " + sa + " " + ext); return answer(internal); },
    scanDTDExternalSubset: function (c) { System.err.println("scanDTDExternalSubset " + c); return answer(external); },
    setDTDHandler: function () { throw new Error("xmlDTDScanner double: setDTDHandler is not answered"); },
    setDTDContentModelHandler: function () { throw new Error("xmlDTDScanner double: setDTDContentModelHandler is not answered"); },
  });
}

/**
 * The inputStream double (header): a java.io.InputStream over the step's bytes, each read(byte[], int, int) given
 * at most the next number of the step's reads, every call printed to System.err.
 */
function inputStreamDouble(s) {
  if (typeof s.bytes !== "string" || !/^([0-9a-f]{2})*$/.test(s.bytes)) throw new Error("inputStream double: bytes must be lowercase hex, two digits a byte");
  var reads = s.reads === undefined ? [] : s.reads;
  if (!Array.isArray(reads) || !reads.every(function (n) { return typeof n === "number" && Math.floor(n) === n && n >= -1; })) throw new Error("inputStream double: reads must be a list of counts, or -1");
  if (s.closes !== undefined && s.closes !== "ioe") throw new Error("inputStream double: closes must be \"ioe\" when given");
  var avails = s.avails === undefined ? [] : s.avails;
  if (!Array.isArray(avails) || !avails.every(function (n) { return n === "ioe" || n === "rte" || (typeof n === "number" && Math.floor(n) === n); })) throw new Error("inputStream double: avails must be a list of ints, \"ioe\" or \"rte\"");
  var a = 0;
  var data = [];
  for (var i = 0; i < s.bytes.length; i += 2) data.push(parseInt(s.bytes.substr(i, 2), 16));
  var pos = 0;
  var k = 0;
  var Adapter = Java.extend(Java.type("java.io.InputStream"));
  return new Adapter({
    read: function (b, off, len) {
      if (arguments.length === 0) {
        System.err.println("read");
        return pos < data.length ? data[pos++] : -1;
      }
      if (arguments.length !== 3) throw new Error("inputStream double: read(byte[]) is not offered");
      System.err.println("read " + off + " " + len);
      if (pos >= data.length) return -1;
      var most = k < reads.length ? reads[k++] : len;
      if (most < 0) return -1;
      var n = Math.min(most, len, data.length - pos);
      for (var j = 0; j < n; j++) {
        var v = data[pos + j];
        b[off + j] = v > 127 ? v - 256 : v;
      }
      pos += n;
      return n;
    },
    available: function () {
      System.err.println("available");
      var v = a < avails.length ? avails[a++] : 0;
      if (v === "ioe") Box.raise(new (Java.type("java.io.IOException"))("available"));
      if (v === "rte") Box.raise(new (Java.type("java.lang.RuntimeException"))("available"));
      return v;
    },
    close: function () {
      System.err.println("close");
      if (s.closes === "ioe") Box.raise(new (Java.type("java.io.IOException"))("close"));
    },
  });
}

/** Every jsobject double, with its state: [object, { answers, last, log }] pairs, for the calls step. */
var JS_PAGES = [];

/**
 * The jsobject double (header): a netscape.javascript.JSObject (the boot class path stub) made with
 * Java.extend. call(method, args) copies args (Command clears and reuses one array), logs
 * ["call", method, args] and takes as the page's answer the value the step's answers table gives for the
 * method and those args, or the step's otherwise; getMember(name) logs ["get", name] and returns the last
 * answer. Answers are strings or null; every other JSObject method throws UnsupportedOperationException.
 */
function jsObjectDouble(s) {
  var isText = function (v) { return v === null || typeof v === "string"; };
  if (!Array.isArray(s.answers) || !isText(s.otherwise)) throw new Error("jsobject double: answers must be a list and otherwise a string or null");
  var answers = {};
  s.answers.forEach(function (a) {
    if (!Array.isArray(a) || a.length !== 3 || typeof a[0] !== "string" || !Array.isArray(a[1]) || !a[1].every(isText) || !isText(a[2])) {
      throw new Error("jsobject double: each answer is [method, [args: strings or null], value: string or null]");
    }
    answers[JSON.stringify([a[0]].concat(a[1]))] = a[2];
  });
  var state = { answers: answers, last: s.otherwise, log: [] };
  var text = function (v) { return v === null ? null : String(v); };
  var Adapter = Java.extend(Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls("netscape.javascript.JSObject")));
  var made = new Adapter({
    call: function (methodName, args) {
      var copy = [];
      if (args !== null) for (var k = 0; k < args.length; k++) copy.push(text(args[k]));
      var m = text(methodName);
      state.log.push(["call", m, args === null ? null : copy]);
      var key = JSON.stringify([m].concat(copy));
      state.last = Object.prototype.hasOwnProperty.call(state.answers, key) ? state.answers[key] : s.otherwise;
      return null;
    },
    getMember: function (name) {
      state.log.push(["get", text(name)]);
      return state.last === null ? null : new JString(state.last);
    },
    // SCORTEDriver's eval("loadComplete()"), eval("step4()"), eval("showCheck()"): logged, answered null; the
    // last answer getMember gives is left as it was.
    eval: function (s) {
      state.log.push(["eval", text(s)]);
      return null;
    },
  });
  return { made: made, state: state };
}

function withLocked(path, f) {
  var options = new (Java.type("java.util.HashSet"))();
  options.add(Java.type("java.nio.file.StandardOpenOption").READ);
  options.add(Java.type("com.sun.nio.file.ExtendedOpenOption").NOSHARE_READ);
  var held = Java.type("java.nio.channels.FileChannel").open(Paths.get(path), options);
  try { return f(); } finally { held.close(); }
}
function step(s, refs) {
  if (s.new !== undefined) {
    var ctor = H.cls(s.new).getDeclaredConstructor(Java.to(paramTypes(s.desc), "java.lang.Class[]"));
    ctor.setAccessible(true);
    var pts = ctor.getParameterTypes();
    return ctor.newInstance(javaArgs(s.args, pts, refs));
  }
  if (s.get !== undefined) {
    var holder = refs[s.get];
    var f = holder !== undefined ? findField(holder.getClass(), s.field) : findField(H.cls(s.get), s.field);
    return f.get(holder !== undefined ? holder : null);
  }
  if (s.set !== undefined) {
    var target0 = refs[s.set];
    var f0 = target0 !== undefined ? findField(target0.getClass(), s.field) : findField(H.cls(s.set), s.field);
    var box0 = Box.newArgs(1);
    put(box0, 0, s.value, f0.getType(), refs);
    Box.fieldSet(f0, target0 !== undefined ? target0 : null, box0, 0);
    return null;
  }
  if (s.vector !== undefined) {
    var vec = new (Java.type("java.util.Vector"))();
    var box1 = Box.newArgs(1);
    for (var q = 0; q < s.vector.length; q++) {
      put(box1, 0, s.vector[q], java.lang.Object.class, refs);
      Box.vectorAdd(vec, box1, 0);
    }
    return vec;
  }
  if (s.hashtable !== undefined) {
    // String keys, String or ref values, put in the order given (put returns the old value, not recorded).
    var ht = new (Java.type("java.util.Hashtable"))();
    s.hashtable.forEach(function (kv) {
      if (typeof kv[0] !== "string") throw new Error("hashtable step: keys must be strings");
      var hv = kv[1];
      if (typeof hv === "number" || hv === null) throw new Error("hashtable step: values must be strings or refs");
      ht.put(new JString(kv[0]), typeof hv === "string" ? new JString(hv) : refs[hv.ref]);
    });
    return ht;
  }
  if (s.stringBuffer !== undefined) {
    if (typeof s.stringBuffer !== "string") throw new Error("stringBuffer step: the initial text must be a string");
    return new (Java.type("java.lang.StringBuffer"))(new JString(s.stringBuffer));
  }
  if (s.outputStreamWriter !== undefined) {
    if (typeof s.outputStreamWriter !== "string") throw new Error("outputStreamWriter step: the path must be a string");
    var fos = new (Java.type("java.io.FileOutputStream")["(java.lang.String)"])(withFiles(s.outputStreamWriter));
    return new (Java.type("java.io.OutputStreamWriter"))(fos, "UTF-16");
  }
  if (s.writeTo !== undefined) {
    var wt = refs[s.writeTo];
    if (wt === null || typeof wt !== "object" || !(wt instanceof Java.type("java.io.OutputStreamWriter"))) {
      throw new Error("writeTo step: ref " + s.writeTo + " is not an OutputStreamWriter");
    }
    if (typeof s.value !== "string") throw new Error("writeTo step: the value must be a string");
    wt["write(java.lang.String)"](new JString(s.value));
    wt.flush();
    return null;
  }
  if (s.window !== undefined) {
    if ((s.window !== null && typeof s.window !== "string") || typeof s.page !== "string") throw new Error("window step: window must be a ref name or null, and page a ref name");
    var page = refs[s.page];
    var isPage = JS_PAGES.some(function (p) { return p[0] === page; });
    if (!isPage) throw new Error("window step: page " + s.page + " is not a jsobject double");
    if (s.window !== null && !Object.prototype.hasOwnProperty.call(refs, s.window)) throw new Error("window step: unknown ref " + s.window);
    StubJSObject.windows.put(s.window === null ? null : refs[s.window], page);
    return null;
  }
  if (s.log !== undefined) {
    var lg = s.log;
    if (lg === null || typeof lg !== "object") throw new Error("log step: the log must be an object");
    Object.keys(lg).forEach(function (k) { if (["logger", "level", "message"].indexOf(k) < 0) throw new Error("log step: unknown key " + k); });
    if (typeof lg.logger !== "string") throw new Error("log step: the logger must be a name");
    if (["SEVERE", "WARNING", "INFO", "CONFIG", "FINE", "FINER", "FINEST"].indexOf(lg.level) < 0) throw new Error("log step: the level must be SEVERE, WARNING, INFO, CONFIG, FINE, FINER or FINEST");
    if (!("message" in lg) || (lg.message !== null && typeof lg.message !== "string")) throw new Error("log step: the message is required (a string or null)");
    var JLevel = Java.type("java.util.logging.Level");
    Java.type("java.util.logging.Logger").getLogger(new JString(lg.logger))["logp(java.util.logging.Level,java.lang.String,java.lang.String,java.lang.String)"](
      JLevel.parse(lg.level), "C", "m", lg.message === null ? null : new JString(lg.message));
    return null;
  }
  if (s.handlers !== undefined) {
    if (typeof s.handlers !== "string") throw new Error("handlers step: the logger must be a name");
    var hs = Java.type("java.util.logging.Logger").getLogger(new JString(s.handlers)).getHandlers();
    var listed = [];
    for (var hi = 0; hi < hs.length; hi++) {
      if (H.isCapture(hs[hi])) continue;
      var hf = hs[hi].getFormatter();
      listed.push([String(hs[hi].getClass().getName()), hf === null ? null : String(hf.getClass().getName()), String(hs[hi].getLevel().getName())]);
    }
    return listed;
  }
  if (s.attributes !== undefined) {
    if (!Array.isArray(s.attributes)) throw new Error("attributes step: the attributes must be an array of pairs");
    var atts = new (Java.type("org.xml.sax.helpers.AttributesImpl"))();
    s.attributes.forEach(function (qv) {
      if (!Array.isArray(qv) || qv.length !== 2 || (qv[0] !== null && typeof qv[0] !== "string") || (qv[1] !== null && typeof qv[1] !== "string")) {
        throw new Error("attributes step: each pair must be [qName or null, value or null]");
      }
      atts.addAttribute("", qv[0] === null ? null : new JString(qv[0]), qv[0] === null ? null : new JString(qv[0]), "CDATA", qv[1] === null ? null : new JString(qv[1]));
    });
    return atts;
  }
  if (s.logRecord !== undefined) {
    var lr = s.logRecord;
    var LEVELS = ["OFF", "SEVERE", "WARNING", "INFO", "CONFIG", "FINE", "FINER", "FINEST", "ALL"];
    if (lr === null || typeof lr !== "object") throw new Error("logRecord step: the record must be an object");
    Object.keys(lr).forEach(function (k) {
      if (["level", "message", "loggerName", "sourceClassName", "sourceMethodName"].indexOf(k) < 0) throw new Error("logRecord step: unknown key " + k);
      if (k !== "level" && lr[k] !== null && typeof lr[k] !== "string") throw new Error("logRecord step: " + k + " must be a string or null");
    });
    if (LEVELS.indexOf(lr.level) < 0) throw new Error("logRecord step: the level must be a standard level name");
    if (!("message" in lr)) throw new Error("logRecord step: the message is required (a string or null)");
    var jstr = function (x) { return x === null ? null : new JString(x); };
    var record = new (Java.type("java.util.logging.LogRecord"))(Java.type("java.util.logging.Level").parse(lr.level), jstr(lr.message));
    if ("loggerName" in lr) record.setLoggerName(jstr(lr.loggerName));
    if ("sourceClassName" in lr) record.setSourceClassName(jstr(lr.sourceClassName));
    if ("sourceMethodName" in lr) record.setSourceMethodName(jstr(lr.sourceMethodName));
    return record;
  }
  if (s.iterate !== undefined) {
    var itl = refs[s.iterate];
    if (itl === null || typeof itl !== "object" || !(itl instanceof Java.type("java.util.List"))) {
      throw new Error("iterate step: ref " + s.iterate + " is not a java.util.List");
    }
    return itl.iterator();
  }
  if (s.addTo !== undefined) {
    var lst = refs[s.addTo];
    if (lst === null || typeof lst !== "object" || !(lst instanceof Java.type("java.util.List"))) {
      throw new Error("addTo step: ref " + s.addTo + " is not a java.util.List");
    }
    var av;
    if (typeof s.value === "string") av = new JString(s.value);
    else if (s.value !== null && typeof s.value === "object" && s.value.ref !== undefined && s.value.ref in refs) av = refs[s.value.ref];
    else throw new Error("addTo step: the value must be a string or a ref");
    return lst["add(java.lang.Object)"](av);
  }
  if (s.clock !== undefined) {
    pinClock(s.clock, "clock step");
    return null;
  }
  if (s.contextLoader !== undefined) {
    var want = s.contextLoader;
    var ctx;
    if (want === "scenario") ctx = H.loader();
    else if (want === null) ctx = null;
    else if (want !== null && typeof want === "object" && Object.keys(want).join() === "ref" && Object.prototype.hasOwnProperty.call(refs, want.ref) && refs[want.ref] instanceof Java.type("java.lang.ClassLoader")) ctx = refs[want.ref];
    else throw new Error("contextLoader step: give \"scenario\", null or a ref to a classLoader double");
    Java.type("java.lang.Thread").currentThread().setContextClassLoader(ctx);
    return null;
  }
  if (s.closeWriter !== undefined) {
    var wRef = refs[s.closeWriter];
    if (wRef === null || typeof wRef !== "object" || !(wRef instanceof Java.type("java.io.OutputStreamWriter"))) {
      throw new Error("closeWriter step: ref " + s.closeWriter + " is not an OutputStreamWriter");
    }
    wRef.close();
    return null;
  }
  if (s.text !== undefined) {
    var sbRef = refs[s.text];
    if (sbRef === null || typeof sbRef !== "object" || !(sbRef instanceof Java.type("java.lang.StringBuffer"))) {
      throw new Error("text step: ref " + s.text + " is not a StringBuffer");
    }
    return sbRef.toString();
  }
  // Before every double: the classLoader double's keys on any other double are refused (#128).
  if (s.double !== undefined && s.double !== "classLoader" && (s.resources !== undefined || s.loadThrows !== undefined)) throw new Error("double step: resources and loadThrows belong to the classLoader double only");
  if (s.double === "jsobject") {
    var page = jsObjectDouble(s);
    MADE_DOUBLES.push([page.made, s.double]);
    JS_PAGES.push([page.made, page.state]);
    return page.made;
  }
  if (s.double === "xmlComponentManager") {
    var manager = componentManagerDouble(s, refs);
    MADE_DOUBLES.push([manager, s.double]);
    return manager;
  }
  if (s.double === "inputStream") {
    var stream = inputStreamDouble(s);
    MADE_DOUBLES.push([stream, s.double]);
    return stream;
  }
  if (s.double === "xmlEntityResolver") {
    var resolver = entityResolverDouble(s, refs);
    MADE_DOUBLES.push([resolver, s.double]);
    return resolver;
  }
  if (s.double === "saxErrorHandler") {
    var saxHandler = saxErrorHandlerDouble(s, refs);
    MADE_DOUBLES.push([saxHandler, s.double]);
    return saxHandler;
  }
  if (s.double === "saxEntityResolver") {
    var saxResolver = saxEntityResolverDouble(s, refs);
    MADE_DOUBLES.push([saxResolver, s.double]);
    return saxResolver;
  }
  if (s.double === "saxHandler") {
    var saxSink = saxHandlerDouble(s, refs);
    MADE_DOUBLES.push([saxSink, s.double]);
    return saxSink;
  }
  if (s.double === "domListenerEntry") {
    var entry = listenerEntryDouble(s, refs);
    MADE_DOUBLES.push([entry, s.double]);
    return entry;
  }
  if (s.double === "userDataRecord") {
    var udr = userDataRecordDouble(s, refs);
    MADE_DOUBLES.push([udr, s.double]);
    return udr;
  }
  if (s.kind !== undefined) throw new Error("double step: kind belongs to the saxHandler double only");
  if (s.throws !== undefined) throw new Error("double step: throws belongs to the saxErrorHandler, saxEntityResolver and saxHandler doubles only");
  if (s.double === "psvi") {
    var psvi = psviDouble(s, refs);
    MADE_DOUBLES.push([psvi, s.double]);
    return psvi;
  }
  if (s.item !== undefined || s.attempted !== undefined || s.normalized !== undefined) throw new Error("double step: item, attempted and normalized belong to the psvi double only");
  if (s.returns !== undefined) throw new Error("double step: returns belongs to the psvi double only");
  if (s.double === "xsItem") {
    var xsItem = xsItemDouble(s, refs);
    MADE_DOUBLES.push([xsItem, s.double]);
    return xsItem;
  }
  if (s.is !== undefined || s.id !== undefined || s.of !== undefined) throw new Error("double step: is, id and of belong to the xsItem double only");
  if (s.double === "domBuilderFilter") {
    var filter = builderFilterDouble(s);
    MADE_DOUBLES.push([filter, s.double]);
    return filter;
  }
  if (s.show !== undefined || s.starts !== undefined || s.accepts !== undefined) throw new Error("double step: show, starts and accepts belong to the domBuilderFilter double only");
  if (s.source !== undefined) throw new Error("double step: source belongs to the saxEntityResolver double only");
  if (s.double === "classLoader") {
    var classLoader = classLoaderDouble(s, refs);
    MADE_DOUBLES.push([classLoader, s.double]);
    return classLoader;
  }
  if (s.double === "xmlDTDScanner") {
    var dtdScanner = dtdScannerDouble(s);
    MADE_DOUBLES.push([dtdScanner, s.double]);
    return dtdScanner;
  }
  if (s.internal !== undefined || s.external !== undefined) throw new Error("double step: internal and external belong to the xmlDTDScanner double only");
  if (s.double === "xmlGrammarPool") {
    var pool = grammarPoolDouble(s, refs);
    MADE_DOUBLES.push([pool, s.double]);
    return pool;
  }
  if (s.initial !== undefined || s.retrieves !== undefined) throw new Error("double step: initial and retrieves belong to the xmlGrammarPool double only");
  if (s.resolves !== undefined || s.byId !== undefined) throw new Error("double step: resolves and byId belong to the xmlEntityResolver double only");
  if (s.bytes !== undefined || s.reads !== undefined || s.avails !== undefined || s.closes !== undefined) throw new Error("double step: bytes, reads, avails and closes belong to the inputStream double only");
  if (s.feature !== undefined || s.property !== undefined || s.features !== undefined || s.properties !== undefined) throw new Error("double step: feature, property, features and properties belong to the xmlComponentManager double only");
  if (s.answers !== undefined || s.otherwise !== undefined) throw new Error("double step: answers and otherwise belong to the jsobject double only");
  if (s.saveAnswer !== undefined) {
    // The answer to the next save dialog (header). An approve must name a folder inside the scenario's own that
    // exists: otherwise the chooser keeps its default directory, the recording user's Documents folder.
    var sa = s.saveAnswer;
    if (!Array.isArray(sa) || [0, 1, -1].indexOf(sa[0]) < 0) throw new Error("saveAnswer step: [0, folder, name], [1] or [-1]");
    if (sa[0] !== 0) {
      if (sa.length !== 1) throw new Error("saveAnswer step: a cancel or error answer has no folder or name");
      Dialogs.queueSaveAnswer(Java.to([java.lang.Integer.valueOf(sa[0])], "java.lang.Object[]"));
      return null;
    }
    if (sa.length !== 3 || typeof sa[1] !== "string" || typeof sa[2] !== "string") throw new Error("saveAnswer step: an approve is [0, folder, name]");
    // A plain file name, as a person types one: no folder in it (\ / :), not empty, not . or .. (header).
    if (/[\\\/:]/.test(sa[2]) || sa[2] === "" || sa[2] === "." || sa[2] === "..") throw new Error("saveAnswer step: the name must be a plain file name");
    if (sa[1].indexOf("${FILES}") !== 0) throw new Error("saveAnswer step: the folder must be inside the scenario's own (${FILES})");
    var folder = withFiles(sa[1]);
    if (!Files.isDirectory(Paths.get(folder))) throw new Error("saveAnswer step: folder " + sa[1] + " does not exist (seed it)");
    Dialogs.queueSaveAnswer(Java.to([java.lang.Integer.valueOf(0), folder, sa[2]], "java.lang.Object[]"));
    return null;
  }
  if (s.confirmAnswer !== undefined) {
    // The answer to the next confirm dialog (header): YES_OPTION 0, NO_OPTION 1 or CLOSED_OPTION -1.
    if ([0, 1, -1].indexOf(s.confirmAnswer) < 0) throw new Error("confirmAnswer step: 0, 1 or -1");
    Dialogs.queueConfirmAnswer(s.confirmAnswer);
    return null;
  }
  if (s.dialogCalls !== undefined) {
    // The message dialogs and exits ADL's code made since the last dialogCalls step (header), as JSON text.
    if (s.dialogCalls !== true) throw new Error("dialogCalls step: dialogCalls must be true");
    var taken = Java.from(Dialogs.take()).map(function (entry) {
      return Java.from(entry).map(function (x) { return x === null ? null : x instanceof java.lang.Integer ? x.intValue() : String(x); });
    });
    return JSON.stringify(taken);
  }
  if (s.tree !== undefined) return domTree(refs[s.tree]);
  if (s.calls !== undefined) {
    var pageRef = refs[s.calls];
    for (var pi = 0; pi < JS_PAGES.length; pi++) {
      if (JS_PAGES[pi][0] === pageRef) {
        var log = JSON.stringify(JS_PAGES[pi][1].log);
        JS_PAGES[pi][1].log = [];
        return log;
      }
    }
    throw new Error("calls step: ref " + s.calls + " is not a jsobject double");
  }
  if (s.double !== undefined) {
    var dbl = DOUBLES[s.double];
    if (dbl === undefined) throw new Error("double step: unknown double " + s.double);
    var st = function (c) { return Packages.jdk.internal.dynalink.beans.StaticClass.forClass(H.cls(c)); };
    // Java.extend takes the class or first interface and any further interfaces (xniSink's also).
    var Adapter = dbl.also === undefined ? Java.extend(st(dbl.cls)) : Java.extend.apply(Java, [st(dbl.cls)].concat(dbl.also.map(st)));
    var made = new Adapter(dbl.methods);
    MADE_DOUBLES.push([made, s.double]);
    return made;
  }
  if (s.same !== undefined) {
    var sa = refs[s.same[0]];
    var sbb = refs[s.same[1]];
    if (sa === undefined || sbb === undefined) throw new Error("same step: unknown ref");
    if (sa === null || sbb === null || typeof sa !== "object" || typeof sbb !== "object") throw new Error("same step: both refs must hold objects");
    return sa === sbb;
  }
  if (s.element !== undefined) {
    var arr = refs[s.element];
    if (arr === null) throw new java.lang.NullPointerException();
    // A harness error, not a recorded result: Array.getLength would throw IllegalArgumentException, which
    // the step's catch would record as if ADL code had thrown it. (A Java String reaches a script as a JS
    // string, so typeof also catches a ref that holds one.)
    if (typeof arr !== "object" || !arr.getClass().isArray()) throw new Error("element step: ref " + s.element + " is not an array");
    var len = java.lang.reflect.Array.getLength(arr);
    if (s.index < 0 || s.index >= len) throw new Error("element step: index " + s.index + " outside an array of " + len);
    return java.lang.reflect.Array.get(arr, s.index);
  }
  var target = s.call !== undefined ? refs[s.call] : null;
  // A call on a ref holding null is what Java code doing the same would get: a NullPointerException with
  // no message (Java 8 has no helpful NPE messages).
  if (s.call !== undefined && target === null) throw new java.lang.NullPointerException();
  var c = s.static !== undefined ? H.cls(s.static) : target.getClass();
  var m = null;
  for (var k = c; k !== null && m === null; k = k.getSuperclass()) {
    try {
      m = k.getDeclaredMethod(s.method, Java.to(paramTypes(s.desc), "java.lang.Class[]"));
    } catch (e) {
      // inherited: look in the superclass
    }
  }
  if (m === null) throw new Error("no method " + s.method + s.desc + " on " + c.getName());
  m.setAccessible(true);
  var mts = m.getParameterTypes();
  return m.invoke(target, javaArgs(s.args, mts, refs));
}

/** Whether a step names a ref left unset by a step that threw (see the header). */
function usesUnset(s, unset) {
  var names = [s.call, s.get, s.set, s.element, s.text, s.closeWriter, s.writeTo, s.addTo, s.iterate, s.calls, s.tree, s.window === null ? undefined : s.window, s.page].concat(s.same || []);
  var hvals = (s.hashtable || []).map(function (kv) { return kv[1]; });
  (s.args || []).concat(s.vector || [], hvals, s.value !== undefined ? [s.value] : []).forEach(function (a) {
    if (a !== null && typeof a === "object" && a.ref !== undefined) names.push(a.ref);
  });
  return names.some(function (n) { return n !== undefined && unset[n] === true; });
}

/** Pins the oracle's clock (portoracle.Clock) at the given decimal milliseconds. */
function pinClock(ms, what) {
  if (typeof ms !== "string" || !/^-?\d+$/.test(ms)) throw new Error(what + ": the clock must be decimal milliseconds as text");
  System.setProperty(Clock.PROPERTY, ms);
}

var TimeZone = Java.type("java.util.TimeZone");
// The JVM's System.err, put back after an "err" scenario and used for the oracle's own failure report.
var REAL_ERR = System.err;
/** This JVM's working folder (header): no record may mention it, in either slash. */
/** The "web" scenario's proxy (header): start(table, name) points Java's HTTP at it, take() gives what it was asked since, stop() ends it. */
var WebProxy = (function () {
  var ServerSocket = Java.type("java.net.ServerSocket");
  var PROPS = ["http.proxyHost", "http.proxyPort", "https.proxyHost", "https.proxyPort", "http.nonProxyHosts"];
  var Queue = Java.type("java.util.concurrent.ConcurrentLinkedQueue");
  var server = null, thread = null, asked = null, wrong = null;
  function answer(socket, table) {
    var reader = new (Java.type("java.io.BufferedReader"))(new (Java.type("java.io.InputStreamReader"))(socket.getInputStream(), "ISO-8859-1"));
    var first = reader.readLine();
    if (first === null) return;
    for (var line = reader.readLine(); line !== null && line.length() > 0; ) line = reader.readLine();
    var m = /^(GET|CONNECT) (\S+) HTTP\/1\.1$/.exec(String(first));
    if (m === null) {
      wrong.add("a request it does not model: " + first);
      return;
    }
    // Java writes an address with no path as it is; the table gives it with "/".
    var target = m[1] === "GET" ? m[2].replace(/^(http:\/\/[^\/?]*)(?=\?|$)/, "$1/") : m[2];
    asked.add(m[1] + " " + target);
    var key = m[1] === "GET" ? target : "CONNECT " + target;
    var a = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
    if (a === undefined) wrong.add("an address the scenario's web does not give: " + key);
    if (a === undefined || a === "closed") return;
    var code = a === "refused" ? 403 : Array.isArray(a) ? a[0] : a;
    var text = "HTTP/1.1 " + code + " Answer\r\n" + (Array.isArray(a) ? "Location: " + a[1] + "\r\n" : "") + "Content-Length: 0\r\nConnection: close\r\n\r\n";
    var o = socket.getOutputStream();
    o.write(new java.lang.String(text).getBytes("ISO-8859-1"));
    o.flush();
  }
  return {
    start: function (table, name) {
      Object.keys(table).forEach(function (k) {
        var a = table[k];
        var ok = /^CONNECT \S+:\d+$/.test(k) ? a === "refused" : /^http:\/\/[^\/?#\s]+\/[^#\s]*$/.test(k) && (a === "closed" || (typeof a === "number" && a >= 200 && a <= 599) || (Array.isArray(a) && a.length === 2 && a[0] >= 300 && a[0] <= 399 && typeof a[1] === "string"));
        if (!ok) throw new Error(name + ": web: " + k + " is not an address and an answer the proxy knows");
      });
      asked = new Queue();
      wrong = new Queue();
      server = new ServerSocket(0, 50, Java.type("java.net.InetAddress").getByName("127.0.0.1"));
      var here = server;
      thread = new (Java.type("java.lang.Thread"))(new (Java.extend(Java.type("java.lang.Runnable"), {
        run: function () {
          for (;;) {
            var socket;
            try {
              socket = here.accept();
            } catch (e) {
              return; // stop() closed it
            }
            try {
              answer(socket, table);
            } catch (e) {
              wrong.add("an exception: " + e);
            }
            socket.close();
          }
        },
      }))(), "portoracle-web");
      thread.setDaemon(true);
      thread.start();
      var port = String(server.getLocalPort());
      ["127.0.0.1", port, "127.0.0.1", port, ""].forEach(function (v, i) { System.setProperty(PROPS[i], v); });
    },
    take: function (name) {
      if (!wrong.isEmpty()) throw new Error(name + ": web: the proxy met " + wrong.poll());
      var out = [];
      for (var a = asked.poll(); a !== null; a = asked.poll()) if (out[out.length - 1] !== String(a)) out.push(String(a));
      return out;
    },
    stop: function () {
      PROPS.forEach(function (p) { System.clearProperty(p); });
      server.close();
      thread.join();
    },
  };
})();

var REAL_USER_DIR = String(System.getProperty("user.dir"));
var REAL_JAVA_HOME = String(System.getProperty("java.home"));
var REAL_CONTEXT_LOADER = Java.type("java.lang.Thread").currentThread().getContextClassLoader();
var USER_DIR_FORMS = [REAL_USER_DIR.toLowerCase(), REAL_USER_DIR.replace(/\\/g, "/").toLowerCase()];
/** Whether a record (its strings and keys) mentions this JVM's working folder. */
function mentionsUserDir(v) {
  if (typeof v === "string") {
    var low = v.toLowerCase();
    return USER_DIR_FORMS.some(function (u) { return low.indexOf(u) >= 0; });
  }
  if (Array.isArray(v)) return v.some(mentionsUserDir);
  if (v !== null && typeof v === "object") return Object.keys(v).some(function (k) { return mentionsUserDir(k) || mentionsUserDir(v[k]); });
  return false;
}
var errBuf = null;
var pinnedZoneProperty = System.getProperty("user.timezone");
var pinnedZone = TimeZone.getDefault();
var pinnedOsName = System.getProperty("os.name");
/** The properties a scenario's props may pin (header), and their values in this JVM, put back after each. */
var PINNABLE_PROPS = ["java.version", "sun.os.patch.level", "swing.systemlaf", "org.apache.xerces.xni.parser.XMLParserConfiguration"];
var pinnedProps = {};
PINNABLE_PROPS.forEach(function (k) {
  var pv = System.getProperty(k);
  pinnedProps[k] = pv === null ? null : String(pv);
});
var knownZones = {};
Java.from(TimeZone.getAvailableIDs()).forEach(function (id) { knownZones[String(id)] = true; });

var out = { generator: "call-oracle.js", jvm: String(System.getProperty("java.version")), scenarios: [] };
// A harness error ends the JVM at once: a writer thread left waiting would otherwise keep it alive.
try {
for (var i = 0; i < scenarios.length; i++) {
  var sc = scenarios[i];
  if (sc.userTimezone !== undefined && sc.zone === undefined) throw new Error(sc.name + ": userTimezone needs a zone");
  if (sc.zone !== undefined) {
    var custom = /^GMT[+-]\d\d:\d\d$/.test(sc.zone) && String(TimeZone.getTimeZone(sc.zone).getID()) === sc.zone;
    if (knownZones[sc.zone] !== true && !custom) throw new Error(sc.name + ": zone " + sc.zone + " is neither a JDK zone id nor a normalized custom id");
    if (sc.userTimezone !== undefined && sc.userTimezone !== "") throw new Error(sc.name + ": userTimezone may only be \"\"");
    System.setProperty("user.timezone", sc.userTimezone !== undefined ? sc.userTimezone : sc.zone);
    TimeZone.setDefault(TimeZone.getTimeZone(sc.zone));
  }
  if (sc.env !== undefined) {
    Object.keys(sc.env).forEach(function (k) {
      var want = sc.env[k];
      var got = System.getenv(k);
      var ok = want === null ? got === null : got !== null && (want.indexOf("${HOME}") >= 0 || String(got) === want);
      if (!ok) throw new Error(sc.name + ": env " + k + " is " + got + " in this JVM, the scenario wants " + want + " (run through run-oracle.ts)");
    });
  }
  if (sc.osName !== undefined) {
    if (sc.osName === null) System.clearProperty("os.name");
    else if (typeof sc.osName !== "string") throw new Error(sc.name + ": osName must be a string or null");
    else System.setProperty("os.name", sc.osName);
  }
  if (sc.props !== undefined) {
    if (sc.props === null || typeof sc.props !== "object" || Array.isArray(sc.props)) throw new Error(sc.name + ": props must be an object");
    Object.keys(sc.props).forEach(function (k) {
      if (PINNABLE_PROPS.indexOf(k) < 0) throw new Error(sc.name + ": props: " + k + " is not one the harness pins (" + PINNABLE_PROPS.join(", ") + ")");
      var pv = sc.props[k];
      if (pv === null) System.clearProperty(k);
      else if (typeof pv !== "string") throw new Error(sc.name + ": props: " + k + " must be a string or null");
      else System.setProperty(k, pv);
    });
  }
  if (sc.files === true) {
    filesDir = String(Files.createTempDirectory(Paths.get(System.getProperty("scorm.files")), "s"));
    H.setHome(filesDir);
    if (sc.seed !== undefined) seedFiles(filesDir, sc.seed, sc.name);
  } else if (sc.files !== undefined) {
    throw new Error(sc.name + ": files must be true when given");
  } else if (sc.seed !== undefined) {
    throw new Error(sc.name + ": a seed needs files: true");
  }
  if (sc.userDir !== undefined) {
    if (typeof sc.userDir !== "string" || sc.userDir === "") throw new Error(sc.name + ": userDir must be a path");
    System.setProperty("user.dir", withFiles(sc.userDir));
  }
  if (sc.javaHome !== undefined) {
    if (typeof sc.javaHome !== "string" || sc.javaHome === "") throw new Error(sc.name + ": javaHome must be a path");
    System.setProperty("java.home", withFiles(sc.javaHome));
  }
  if (sc.clock !== undefined) pinClock(sc.clock, sc.name);
  if (sc.web !== undefined) WebProxy.start(sc.web, sc.name);
  if (sc.readsLogConfig !== undefined) {
    if (sc.readsLogConfig !== true) throw new Error(sc.name + ": readsLogConfig must be true when given");
    if (sc.steps.some(function (st) { return st.log !== undefined; })) throw new Error(sc.name + ": a readsLogConfig scenario has no log steps (header)");
    System.clearProperty("java.util.logging.config.class");
  }
  if (sc.err !== undefined) {
    if (sc.err !== true) throw new Error(sc.name + ": err must be true when given");
    errBuf = new (Java.type("java.io.ByteArrayOutputStream"))();
    System.setErr(new (Java.type("java.io.PrintStream"))(errBuf, true, "UTF-8"));
  }
  var unpinnedBefore = Clock.unpinnedReads();
  H.freshLoader(sc.archive);
  // The stub lives on the boot class path, so its windows outlive the loader: none at a scenario's start.
  StubJSObject.windows.clear();
  StubJSObject.window = null;
  // The dialog stub is on the boot class path too: no calls logged and no answers queued at a scenario's start.
  Dialogs.take();
  Dialogs.dropAnswers();
  Dialogs.unanswered();
  H.captureLogging();
  var cap = sc.threads === true ? H.capture : H.captureLight;
  cap();
  var refs = {};
  var unset = {};
  if (sc.nodes !== undefined && sc.nodes !== true) throw new Error(sc.name + ": nodes must be true when given");
  NODE_REFS = sc.nodes === true ? refs : null;
  var results = [];
  for (var j = 0; j < sc.steps.length; j++) {
    var s = sc.steps[j];
    var rec = {};
    if (usesUnset(s, unset) || (NODE_REFS !== null && (refs[s.call] === null || refs[s.get] === null))) {
      if (s.as !== undefined) unset[s.as] = true;
      results.push({ noRef: true });
      continue;
    }
    try {
      var desc = stepDescriptor(s, refs);
      var v = s.locked === undefined ? step(s, refs) : withLocked(withFiles(s.locked), function () { return step(s, refs); });
      if (s.as !== undefined) refs[s.as] = v;
      if (s.new !== undefined && s.as !== undefined && v instanceof java.awt.Component) MADE_COMPONENTS.push([v, s.as]);
      rec.ret =s.double !== undefined ? { double: s.double } : s.vector !== undefined ? { vector: v.size() } : s.hashtable !== undefined ? { hashtable: v.size() } : s.stringBuffer !== undefined ? { stringBuffer: String(v.toString()) } : s.outputStreamWriter !== undefined ? { outputStreamWriter: true } : s.iterate !== undefined ? { iterate: true } : s.logRecord !== undefined ? { logRecord: true } : s.attributes !== undefined ? { attributes: v.getLength() } : s.window !== undefined ? { window: true } : s.log !== undefined ? { log: true } : s.handlers !== undefined ? { handlers: v } : retTyped(v, desc);
      if (s.canon === "commaParts" && typeof rec.ret === "string") rec.ret = { parts: rec.ret.split(",").sort() };
      if (s.canon === "bytes") rec.ret = bytesHex(v);
      if (s.canon === "chars") rec.ret = charsHex(v);
      if (s.canon === "entries") rec.ret = hashtableEntries(v);
      if (s.thrownAs !== undefined) unset[s.thrownAs] = true;
    } catch (e) {
      var t = e instanceof InvocationTargetException ? e.getCause() : e;
      if (!(t instanceof Java.type("java.lang.Throwable"))) throw e;
      rec.thr = thrownText(t);
      if (s.as !== undefined) unset[s.as] = true;
      if (s.thrownAs !== undefined) refs[s.thrownAs] = t;
    }
    timerPass();
    if (Dialogs.unanswered()) throw new Error(sc.name + ": step " + j + " showed a dialog the stubs do not model, or a save or confirm dialog with no answer queued (saveAnswer, confirmAnswer)");
    var ch = cap();
    if (Object.keys(ch.jul).length > 0) rec.jul = byThreadName(ch.jul);
    if (ch.out !== "") rec.out = ch.out;
    if (errBuf !== null) {
      var errText = String(new JString(errBuf.toByteArray(), "UTF-8"));
      errBuf.reset();
      if (errText !== "") rec.err = errText;
    }
    if (sc.web !== undefined) {
      var asked = WebProxy.take(sc.name);
      if (asked.length > 0) rec.web = asked;
    }
    if (Object.keys(ch.files).length > 0) rec.files = ch.files;
    if (ch.dirs.length > 0) rec.dirs = ch.dirs;
    results.push(rec);
  }
  if (sc.web !== undefined) WebProxy.stop();
  endTimers();
  var leftAnswers = Dialogs.dropAnswers();
  if (leftAnswers !== 0) throw new Error(sc.name + ": " + leftAnswers + " save or confirm answer(s) queued that no dialog took");
  System.clearProperty(Clock.PROPERTY);
  if (Clock.unpinnedReads() !== unpinnedBefore) throw new Error(sc.name + ": reads the clock while nothing pins it (give the scenario a clock)");
  var recorded = unFiles(results);
  if (mentionsUserDir(recorded)) throw new Error(sc.name + ": a record mentions this JVM's working folder (give the scenario a userDir)");
  out.scenarios.push({ name: sc.name, results: recorded });
  System.setProperty("user.dir", REAL_USER_DIR);
  System.setProperty("java.home", REAL_JAVA_HOME);
  Java.type("java.lang.Thread").currentThread().setContextClassLoader(REAL_CONTEXT_LOADER);
  if (errBuf !== null) {
    System.setErr(REAL_ERR);
    errBuf = null;
  }
  if (filesDir !== null) {
    H.setHome(null);
    filesDir = null;
  }
  if (sc.readsLogConfig === true) {
    System.setProperty("java.util.logging.config.class", "java.lang.Object");
    Java.type("java.util.logging.LogManager").getLogManager().reset();
  }
  if (sc.osName !== undefined) System.setProperty("os.name", pinnedOsName);
  if (sc.props !== undefined) {
    Object.keys(sc.props).forEach(function (k) {
      if (pinnedProps[k] === null) System.clearProperty(k);
      else System.setProperty(k, pinnedProps[k]);
    });
  }
  if (sc.zone !== undefined) {
    System.setProperty("user.timezone", pinnedZoneProperty);
    TimeZone.setDefault(pinnedZone);
  }
}
} catch (e) {
  System.setErr(REAL_ERR);
  System.err.println("call-oracle: " + (i < scenarios.length ? scenarios[i].name + ": " : "") + e + (e && e.stack ? "\n" + e.stack : ""));
  if (e instanceof Java.type("java.lang.Throwable")) e.printStackTrace();
  System.exit(1);
}
H.writeJson(args[2], out);
H.log("call-oracle: " + out.scenarios.length + " scenarios");
System.exit(0);
