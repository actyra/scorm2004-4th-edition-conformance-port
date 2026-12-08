// ADL's SAX parse over the corpus, as oracle/sax-loaded.js runs it, without Nashorn: the target JVM of
// scripts/sax-touched.ts (docs/design/cp-xml.md section 6, step 2). Compiled with --release 8, run on Java 8:
//   java -cp <build> SaxParseDriver <suite lib/> <corpus>
// For each input folder of the corpus, in name order: PackageProcessor's path (CheckerStateData's fileName,
// then rootDirectory + xmlFileName, the folder escaped), then WellformednessSaxParser.performParse on it.
// ADL's classes are all reached by reflection through the CP applet's class path, so this file needs none of
// them to compile.
import java.io.File;
import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.util.Arrays;

public class SaxParseDriver {
  public static void main(String[] args) throws Exception {
    File lib = new File(args[0]);
    File root = new File(args[1]);
    // The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
    String[] names = {"saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"};
    URL[] urls = new URL[names.length];
    for (int i = 0; i < names.length; i++) urls[i] = new File(lib, names[i]).toURI().toURL();
    ClassLoader loader = new URLClassLoader(urls);
    Thread.currentThread().setContextClassLoader(loader);
    Class<?> wsp = Class.forName("org.adl.validator.packagechecker.parsers.WellformednessSaxParser", true, loader);
    Method performParse = wsp.getMethod("performParse", String.class);
    Class<?> csdClass = Class.forName("org.adl.validator.util.CheckerStateData", true, loader);
    Method getInstance = csdClass.getMethod("getInstance");
    Method setObject = csdClass.getMethod("setObject", String.class, Object.class);
    Method getObjectValue = csdClass.getMethod("getObjectValue", String.class);
    Class<?> ppClass = Class.forName("org.adl.validator.packagevalidator.PackageProcessor", true, loader);
    Method processPackage = ppClass.getMethod("processPackage");
    java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();
    File[] dirs = root.listFiles();
    Arrays.sort(dirs);
    for (File d : dirs) {
      if (!d.isDirectory()) continue;
      Object csd = getInstance.invoke(null);
      setObject.invoke(csd, "fileName", d.getAbsolutePath() + File.separator + "imsmanifest.xml");
      processPackage.invoke(ppClass.newInstance());
      String manifest = String.valueOf(getObjectValue.invoke(csd, "rootDirectory")) + String.valueOf(getObjectValue.invoke(csd, "xmlFileName"));
      try {
        performParse.invoke(wsp.newInstance(), manifest);
      } catch (java.lang.reflect.InvocationTargetException e) {
        // WF-13's empty file: the parse throws, as in oracle/sax-loaded.js; the methods it ran are still recorded.
      }
    }
  }
}
