/**
 * The ResourceBundles ADL and the Xerces slice load with ResourceBundle.getBundle, by base name, over the carried
 * .properties bytes (read as ISO-8859-1, as Properties.load(InputStream) reads them).
 */
import { registerBundleSources } from "../java/properties.ts";
import { carriedLatin1 } from "./carried.ts";
import utilMessages from "./org/adl/util/messages.properties.ts";
import loggingMessages from "./org/adl/logging/loggingMessages.properties.ts";
import knownNamespaces from "./org/adl/validator/properties/knownNamespaces.properties.ts";
import knownSchemas from "./org/adl/validator/properties/knownSchemas.properties.ts";
import lmsCommands from "./org/adl/testsuite/rte/lms/properties/commands.properties.ts";
import lmsInstructions from "./org/adl/testsuite/rte/lms/properties/Instructions.properties.ts";
import lmsUserInterface from "./org/adl/testsuite/rte/lms/properties/userinterface.properties.ts";
import xercesDOMMessages from "./org/apache/xerces/impl/msg/DOMMessages.properties.ts";
import xercesXMLMessages from "./org/apache/xerces/impl/msg/XMLMessages.properties.ts";
import xercesXMLSchemaMessages from "./org/apache/xerces/impl/msg/XMLSchemaMessages.properties.ts";
import xercesXMLSerializerMessages from "./org/apache/xerces/impl/msg/XMLSerializerMessages.properties.ts";

registerBundleSources({
  "org.adl.util.messages": carriedLatin1(utilMessages),
  "org.adl.logging.loggingMessages": carriedLatin1(loggingMessages),
  "org.adl.testsuite.rte.lms.properties.commands": carriedLatin1(lmsCommands),
  "org.adl.testsuite.rte.lms.properties.Instructions": carriedLatin1(lmsInstructions),
  "org.adl.testsuite.rte.lms.properties.userinterface": carriedLatin1(lmsUserInterface),
  "org.adl.validator.properties.knownNamespaces": carriedLatin1(knownNamespaces),
  "org.adl.validator.properties.knownSchemas": carriedLatin1(knownSchemas),
  // XMLMessageFormatter's, then DatatypeException.getMessage's (#120), then DOMMessageFormatter's two; the slice's
  // other bundle joins when its class is translated.
  "org.apache.xerces.impl.msg.XMLMessages": carriedLatin1(xercesXMLMessages),
  "org.apache.xerces.impl.msg.XMLSchemaMessages": carriedLatin1(xercesXMLSchemaMessages),
  "org.apache.xerces.impl.msg.DOMMessages": carriedLatin1(xercesDOMMessages),
  "org.apache.xerces.impl.msg.XMLSerializerMessages": carriedLatin1(xercesXMLSerializerMessages),
});
