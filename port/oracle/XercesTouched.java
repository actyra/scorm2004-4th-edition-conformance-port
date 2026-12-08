// Which Xerces methods a Java 8 run executes, recorded exactly (docs/design/cp-xml.md section 6, step 2): run by
// scripts/sax-touched.ts on a newer JDK (it needs the jdk.jdi module), as
//   java -cp <build> XercesTouched <output file> <Java 8 java executable> <target JVM arguments...>
// It listens on a free local port, starts the target with JDWP connecting to it, and, for every class whose
// name starts with org.apache.xerces. as it is prepared (and any prepared before), sets a breakpoint on the
// first instruction of each method that has code. A breakpoint that is hit records its method as
// "<class>#<name><JNI signature>" (the key form of ledger/xerces-slice.json) and is deleted, so each method
// costs one event. The output is the recorded keys, sorted, one per line.
//
// The target's own output is discarded; the driver it runs (oracle/SaxParseDriver.java) prints nothing.
import com.sun.jdi.Bootstrap;
import com.sun.jdi.Method;
import com.sun.jdi.ReferenceType;
import com.sun.jdi.VirtualMachine;
import com.sun.jdi.connect.Connector;
import com.sun.jdi.connect.ListeningConnector;
import com.sun.jdi.event.BreakpointEvent;
import com.sun.jdi.event.ClassPrepareEvent;
import com.sun.jdi.event.Event;
import com.sun.jdi.event.EventSet;
import com.sun.jdi.event.VMDeathEvent;
import com.sun.jdi.event.VMDisconnectEvent;
import com.sun.jdi.event.VMStartEvent;
import com.sun.jdi.request.BreakpointRequest;
import com.sun.jdi.request.ClassPrepareRequest;
import com.sun.jdi.request.EventRequest;
import com.sun.jdi.request.EventRequestManager;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

public class XercesTouched {
  static final String PREFIX = "org.apache.xerces.";
  static final Set<ReferenceType> armed = new HashSet<>();
  static final TreeSet<String> touched = new TreeSet<>();
  static int breakpoints = 0;

  public static void main(String[] args) throws Exception {
    File out = new File(args[0]);
    String java = args[1];
    ListeningConnector listen = null;
    for (Connector c : Bootstrap.virtualMachineManager().listeningConnectors()) {
      if (c.name().equals("com.sun.jdi.SocketListen")) listen = (ListeningConnector) c;
    }
    if (listen == null) throw new IllegalStateException("no SocketListen connector");
    Map<String, Connector.Argument> ca = listen.defaultArguments();
    ca.get("port").setValue("0");
    ca.get("localAddress").setValue("127.0.0.1");
    String address = listen.startListening(ca);
    List<String> cmd = new ArrayList<>();
    cmd.add(java);
    cmd.add("-agentlib:jdwp=transport=dt_socket,server=n,suspend=y,address=" + address);
    for (int i = 2; i < args.length; i++) cmd.add(args[i]);
    Process target = new ProcessBuilder(cmd).redirectOutput(ProcessBuilder.Redirect.DISCARD).redirectError(ProcessBuilder.Redirect.INHERIT).start();
    VirtualMachine vm = listen.accept(ca);
    listen.stopListening(ca);
    EventRequestManager erm = vm.eventRequestManager();
    ClassPrepareRequest prepare = erm.createClassPrepareRequest();
    prepare.addClassFilter(PREFIX + "*");
    prepare.setSuspendPolicy(EventRequest.SUSPEND_ALL);
    prepare.enable();
    boolean done = false;
    while (!done) {
      EventSet set = vm.eventQueue().remove();
      for (Event e : set) {
        if (e instanceof VMStartEvent) {
          for (ReferenceType t : vm.allClasses()) if (t.name().startsWith(PREFIX) && t.isPrepared()) arm(erm, t);
        } else if (e instanceof ClassPrepareEvent) {
          arm(erm, ((ClassPrepareEvent) e).referenceType());
        } else if (e instanceof BreakpointEvent) {
          touched.add((String) e.request().getProperty("key"));
          erm.deleteEventRequest(e.request());
        } else if (e instanceof VMDeathEvent || e instanceof VMDisconnectEvent) {
          done = true;
        }
      }
      if (!done) set.resume();
    }
    int status = target.waitFor();
    if (status != 0) throw new IllegalStateException("the target exited " + status);
    Files.write(out.toPath(), touched, StandardCharsets.UTF_8);
    System.err.println("classes armed " + armed.size() + ", breakpoints " + breakpoints + ", methods executed " + touched.size());
  }

  /** Sets a breakpoint on each method with code that the class declares, once per class. */
  static void arm(EventRequestManager erm, ReferenceType t) {
    if (!armed.add(t)) return;
    for (Method m : t.methods()) {
      if (m.isAbstract() || m.isNative() || m.location() == null) continue;
      BreakpointRequest b = erm.createBreakpointRequest(m.location());
      b.putProperty("key", t.name() + "#" + m.name() + m.signature());
      b.setSuspendPolicy(EventRequest.SUSPEND_EVENT_THREAD);
      b.enable();
      breakpoints++;
    }
  }
}
