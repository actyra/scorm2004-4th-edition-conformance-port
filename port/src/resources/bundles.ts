/**
 * The ResourceBundles ADL and the Xerces slice load with ResourceBundle.getBundle, by base name, over the carried
 * .properties bytes (read as ISO-8859-1, as Properties.load(InputStream) reads them).
 */
import { registerBundleSources } from "../java/properties.ts";
import { carriedLatin1 } from "./carried.ts";
import utilMessages from "./org/adl/util/messages.properties.ts";
import loggingMessages from "./org/adl/logging/loggingMessages.properties.ts";
import lmsCommands from "./org/adl/testsuite/rte/lms/properties/commands.properties.ts";
import lmsInstructions from "./org/adl/testsuite/rte/lms/properties/Instructions.properties.ts";
import lmsUserInterface from "./org/adl/testsuite/rte/lms/properties/userinterface.properties.ts";
import xercesXMLMessages from "./org/apache/xerces/impl/msg/XMLMessages.properties.ts";
import xercesXMLSchemaMessages from "./org/apache/xerces/impl/msg/XMLSchemaMessages.properties.ts";

registerBundleSources({
  "org.adl.util.messages": carriedLatin1(utilMessages),
  "org.adl.logging.loggingMessages": carriedLatin1(loggingMessages),
  "org.adl.testsuite.rte.lms.properties.commands": carriedLatin1(lmsCommands),
  "org.adl.testsuite.rte.lms.properties.Instructions": carriedLatin1(lmsInstructions),
  "org.adl.testsuite.rte.lms.properties.userinterface": carriedLatin1(lmsUserInterface),
  // XMLMessageFormatter's, then DatatypeException.getMessage's (#120); the slice's other three bundles join
  // when their classes are translated.
  "org.apache.xerces.impl.msg.XMLMessages": carriedLatin1(xercesXMLMessages),
  "org.apache.xerces.impl.msg.XMLSchemaMessages": carriedLatin1(xercesXMLSchemaMessages),
});
