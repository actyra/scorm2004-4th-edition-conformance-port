import com.sun.source.tree.*;
import com.sun.source.util.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.lang.model.element.*;
import javax.lang.model.element.Name;
import javax.lang.model.type.*;
import javax.lang.model.util.*;
import javax.tools.*;

/**
 * Drafts the TypeScript of decompiled Java classes (scripts/draft-ts.ts runs it and describes the whole). javac's
 * own compiler API parses and attributes the source, so every name, overload and type is the one javac resolved,
 * and the draft is written in the idioms of docs/design/translation-conventions.md. Nothing here guesses: what it
 * has no rule for becomes a call of TODO$, which does not compile until someone decides it.
 *
 * Arguments: the members file (unit TAB key TAB "required" or "-" TAB TypeScript name), the output folder, the class
 * path, then the .java files.
 */
public class JavaDraft {
  static final Map<String, String> NAMES = new HashMap<>();
  static final Set<String> REQUIRED = new HashSet<>();
  /** The slice's members that the step does not need: a class with one is split, so it gets no unit tag. */
  static final Map<String, List<String>> OPEN = new HashMap<>();
  static final Set<String> WIDEN = new TreeSet<>();
  static Types types;
  static Elements elements;
  static Trees trees;

  public static void main(String[] a) throws Exception {
    for (String line : Files.readAllLines(Path.of(a[0]))) {
      String[] f = line.split("\t");
      if (f[2].equals("required")) REQUIRED.add(f[0] + "#" + f[1]);
      else OPEN.computeIfAbsent(f[0], (k) -> new ArrayList<>()).add(f[1]);
      NAMES.put(f[0] + "#" + f[1], f[3]);
    }
    JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
    StandardJavaFileManager fm = javac.getStandardFileManager(null, null, StandardCharsets.UTF_8);
    List<File> files = new ArrayList<>();
    for (int i = 3; i < a.length; i++) files.add(new File(a[i]));
    DiagnosticCollector<JavaFileObject> diags = new DiagnosticCollector<>();
    JavacTask task = (JavacTask) javac.getTask(null, fm, diags, List.of("--release", "8", "-proc:none", "-Xlint:none", "-cp", a[2]), null, fm.getJavaFileObjectsFromFiles(files));
    trees = Trees.instance(task);
    types = task.getTypes();
    elements = task.getElements();
    List<CompilationUnitTree> units = new ArrayList<>();
    for (CompilationUnitTree u : task.parse()) units.add(u);
    task.analyze();
    for (Diagnostic<? extends JavaFileObject> d : diags.getDiagnostics())
      if (d.getKind() == Diagnostic.Kind.ERROR && !d.getCode().equals("compiler.err.does.not.override.abstract")) System.out.println("javac: " + Path.of(d.getSource().getName()).getFileName() + ":" + d.getLineNumber() + ": " + d.getMessage(Locale.ROOT).replaceAll("\\s+", " "));
    // Twice: the first pass finds the protected members another class uses, which the second writes public.
    for (int pass = 0; pass < 2; pass++) {
      StringBuilder refs = new StringBuilder();
      for (CompilationUnitTree u : units) {
        Draft d = new Draft(u, refs);
        String text = d.file();
        if (pass == 1) {
          Path out = Path.of(a[1], d.outer.replace('.', '/') + ".ts");
          Files.createDirectories(out.getParent());
          Files.writeString(out, text);
        }
      }
      if (pass == 1) Files.writeString(Path.of(a[1], "refs.tsv"), refs.toString());
    }
    for (String w : WIDEN) System.out.println("widened: " + w);
  }

  static String binary(TypeElement t) { return elements.getBinaryName(t).toString(); }
  static String simple(TypeElement t) { String b = binary(t); return b.substring(b.lastIndexOf('.') + 1); }
  static boolean ours(TypeElement t) { return t != null && binary(t).startsWith("org.apache.xerces."); }

  static String desc(TypeMirror t) {
    t = types.erasure(t);
    switch (t.getKind()) {
      case BOOLEAN: return "Z"; case BYTE: return "B"; case SHORT: return "S"; case CHAR: return "C"; case INT: return "I";
      case LONG: return "J"; case FLOAT: return "F"; case DOUBLE: return "D"; case VOID: return "V";
      case ARRAY: return "[" + desc(((ArrayType) t).getComponentType());
      case DECLARED: return "L" + binary((TypeElement) ((DeclaredType) t).asElement()).replace('.', '/') + ";";
      default: return "?" + t;
    }
  }
  static String key(Element e) {
    if (e instanceof ExecutableElement m) {
      StringBuilder s = new StringBuilder(m.getSimpleName()).append('(');
      if (inner(m)) s.append(desc(owner(m).getEnclosingElement().asType()));
      for (VariableElement p : m.getParameters()) s.append(desc(p.asType()));
      return s.append(')').append(desc(m.getReturnType())).toString();
    }
    return e.getSimpleName() + ":" + desc(e.asType());
  }
  /** An inner class's constructor takes the outer object first; javac's tree does not show it. */
  static boolean inner(ExecutableElement m) { return m.getKind() == ElementKind.CONSTRUCTOR && owner(m).getNestingKind() == NestingKind.MEMBER && !owner(m).getModifiers().contains(Modifier.STATIC); }
  static TypeElement owner(Element e) { return (TypeElement) e.getEnclosingElement(); }
  static String unit(Element e) { return "java:" + binary(owner(e)); }
  static String tsName(Element e) {
    String n = NAMES.get(unit(e) + "#" + key(e));
    return n != null ? n : e.getSimpleName().toString();
  }
  static boolean isString(TypeMirror t) { return t != null && t.getKind() == TypeKind.DECLARED && binary((TypeElement) ((DeclaredType) t).asElement()).equals("java.lang.String"); }
  static TypeElement superOf(TypeElement t) { TypeMirror s = t.getSuperclass(); return s.getKind() == TypeKind.DECLARED ? (TypeElement) ((DeclaredType) s).asElement() : null; }

  /** An expression's text and how tightly it binds (20 a primary, 15 unary, down to 1 an assignment). */
  record Ex(String s, int prec, boolean nonNull) {
    String at(int need) { return prec < need ? "(" + s + ")" : s; }
  }
  static Ex prim(String s) { return new Ex(s, 20, false); }
  static Ex sure(String s) { return new Ex(s, 20, true); }

  static class Draft {
    final CompilationUnitTree cu;
    final StringBuilder refs;
    final String outer;
    final StringBuilder out = new StringBuilder(), registers = new StringBuilder();
    final Set<String> runtime = new TreeSet<>(), chars = new TreeSet<>(), typeUses = new TreeSet<>(), valueUses = new TreeSet<>(), tests = new TreeSet<>(), jdk = new TreeSet<>();
    TypeElement cls;
    String method = "";
    String ind = "";
    boolean stringTest = false;

    Draft(CompilationUnitTree cu, StringBuilder refs) {
      this.cu = cu;
      this.refs = refs;
      ClassTree c = (ClassTree) cu.getTypeDecls().get(0);
      this.outer = binary((TypeElement) trees.getElement(new TreePath(new TreePath(cu), c)));
    }

    Element sym(Tree t) { return trees.getElement(TreePath.getPath(cu, t)); }
    TypeMirror type(Tree t) { return trees.getTypeMirror(TreePath.getPath(cu, t)); }
    void ref(Element e) {
      if (method.isEmpty()) return;
      String k = key(e);
      int p = k.indexOf('(');
      refs.append(method).append('\t').append(binary(owner(e)).equals("java.lang.StringBuffer") ? "StringBuffer." : "").append(p < 0 ? k : k.substring(0, p) + ":" + k.substring(p)).append('\n');
    }

    // ---- types

    String tsType(TypeMirror t) {
      switch (t.getKind()) {
        case BOOLEAN: return "boolean";
        case LONG: return "bigint";
        case BYTE: case SHORT: case CHAR: case INT: case FLOAT: case DOUBLE: return "number";
        case VOID: return "void";
        case NULL: return "null";
        case ARRAY: case DECLARED: { String b = base(t); return b.equals("unknown") ? b : b + " | null"; }
        default: return "TODO$" + t;
      }
    }
    String base(TypeMirror t) {
      if (t.getKind() == TypeKind.ARRAY) {
        TypeMirror c = ((ArrayType) t).getComponentType();
        if (c.getKind() == TypeKind.CHAR) return "Uint16Array";
        if (c.getKind() == TypeKind.BYTE) return "Int8Array";
        String e = tsType(c);
        return (e.contains(" ") ? "(" + e + ")" : e) + "[]";
      }
      TypeElement e = (TypeElement) ((DeclaredType) t).asElement();
      String b = binary(e);
      String j = JDK_TYPES.get(b);
      if (j != null) { if (j.startsWith("Java") || j.startsWith("Enumeration") || j.startsWith("Property")) jdk.add(j.replaceAll("<.*", "")); return j; }
      if (b.startsWith("org.w3c.dom.")) { jdk.add("W3C" + simple(e)); return "W3C" + simple(e); }
      typeUses.add(b);
      return simple(e);
    }
    String zero(TypeMirror t) {
      switch (t.getKind()) {
        case BOOLEAN: return "false"; case LONG: return "0n";
        case BYTE: case SHORT: case CHAR: case INT: case FLOAT: case DOUBLE: return "0";
        default: return "null";
      }
    }

    // ---- classes

    String file() {
      ClassTree c = (ClassTree) cu.getTypeDecls().get(0);
      classDecl(c);
      String body = out.toString();
      TreeMap<String, TreeSet<String>> values = new TreeMap<>(), typesOnly = new TreeMap<>();
      String src = "../".repeat(outer.split("\\.").length - 1), java = src + "java/";
      if (registers.length() > 0) add(values, java + "classes.ts", "registerClass");
      if (!tests.isEmpty()) add(values, java + "classes.ts", "instanceTest");
      for (String r : runtime) add(values, java + "runtime.ts", r);
      for (String r : chars) add(values, java + "chars.ts", r);
      for (String r : jdk) {
        boolean v = r.startsWith("is") || r.startsWith("java") || r.startsWith("get") || r.startsWith("message") || r.startsWith("host") || body.matches("(?s).*\\b(new " + r + "\\b|" + r + "\\.new\\$).*");
        String m = JDK_MODULES.get(r);
        add(v ? values : typesOnly, java + (m != null ? m : r.startsWith("W3C") || r.startsWith("isW3C") ? "dom.ts" : "TODO$" + r), r);
      }
      if (body.contains("System.err") || body.contains("System.out")) add(values, java + "system.ts", "System");
      for (String v : valueUses) if (!v.equals(outer) && !v.startsWith(outer + "$")) add(values, module(v), v.substring(v.lastIndexOf('.') + 1));
      for (String v : typeUses) if (!valueUses.contains(v) && !v.equals(outer) && !v.startsWith(outer + "$")) add(typesOnly, module(v), v.substring(v.lastIndexOf('.') + 1));
      StringBuilder h = new StringBuilder(HEADER);
      h.append("// Translated from port/decompiled/vineflower/xercesImpl/").append(outer.replace('.', '/')).append(".java.\n//\n");
      if (!OPEN.containsKey("java:" + outer)) h.append("// @port java:").append(outer).append("\n//\n");
      else h.append(split(OPEN.get("java:" + outer)));
      if (registers.length() > 0) h.append("import { ").append(String.join(", ", values.remove(java + "classes.ts"))).append(" } from \"").append(java).append("classes.ts\";\n");
      TreeSet<String> all = new TreeSet<>(values.keySet());
      all.addAll(typesOnly.keySet());
      List<String> order = new ArrayList<>(all);
      order.sort(Comparator.comparing((String m) -> !m.startsWith(java)).thenComparing((String m) -> m.startsWith("./")).thenComparing(Comparator.naturalOrder()));
      for (String m : order) {
        List<String> names = new ArrayList<>(values.getOrDefault(m, new TreeSet<>()));
        boolean none = names.isEmpty();
        for (String t : typesOnly.getOrDefault(m, new TreeSet<>())) names.add(none ? t : "type " + t);
        h.append("import ").append(none ? "type " : "").append("{ ").append(String.join(", ", names)).append(" } from \"").append(m).append("\";\n");
      }
      h.append('\n');
      for (String t : tests) { String n = t.substring(t.lastIndexOf('.') + 1); h.append("const is" + n + " = instanceTest<" + n + ">(\"" + t + "\");\n"); }
      if (stringTest) h.append("const isString = (o: unknown): o is string => typeof o === \"string\";\n");
      if (!tests.isEmpty() || stringTest) h.append('\n');
      // The unit tag of the file's first class is the header's.
      return h.append(body).append(registers).toString().replaceFirst("(?m)^// @port java:" + Pattern.quote(outer) + "\nexport", "export").replaceAll("\n\n}\n", "\n}\n").replaceAll("\n\n\n+", "\n\n");
    }
    /** The header's note on a split class (docs/design/translation-conventions.md section 2), wrapped at 112 columns. */
    static String split(List<String> open) {
      StringBuilder all = new StringBuilder("Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts, domRequired). Still to come, with the steps that need them:");
      for (String k : open) {
        int p = k.indexOf('(');
        List<String> types = new ArrayList<>();
        if (p >= 0) for (Matcher m = Pattern.compile("(\\[*)(?:L([^;]+);|([ZBCSIJFD]))").matcher(k.substring(p + 1, k.indexOf(')'))); m.find();)
          types.add((m.group(2) != null ? m.group(2).replaceAll(".*/", "") : Map.of("Z", "boolean", "B", "byte", "C", "char", "S", "short", "I", "int", "J", "long", "F", "float", "D", "double").get(m.group(3))) + "[]".repeat(m.group(1).length()));
        all.append(' ').append(p < 0 ? "the field " + k.substring(0, k.indexOf(':')) : (k.startsWith("<init>") ? "the constructor" : k.substring(0, p)) + "(" + String.join(", ", types) + ")").append(k == open.get(open.size() - 1) ? "." : ",");
      }
      StringBuilder out = new StringBuilder(), line = new StringBuilder("//");
      for (String w : all.toString().split(" ")) {
        if (line.length() + 1 + w.length() > 112) { out.append(line).append('\n'); line = new StringBuilder("//"); }
        line.append(' ').append(w);
      }
      return out.append(line).append("\n//\n").toString();
    }
    static void add(TreeMap<String, TreeSet<String>> m, String module, String name) { m.computeIfAbsent(module, (k) -> new TreeSet<>()).add(name); }
    /** The relative path of a Xerces class's module from this one's. */
    String module(String cls) {
      String[] a = outer.split("\\."), b = cls.replaceAll("\\$.*", "").split("\\.");
      int k = 0;
      while (k < a.length - 1 && k < b.length - 1 && a[k].equals(b[k])) k++;
      String up = k == a.length - 1 ? "./" : "../".repeat(a.length - 1 - k);
      return up + String.join("/", Arrays.copyOfRange(b, k, b.length)) + ".ts";
    }

    boolean superHas(TypeElement t, String ts, boolean factory) {
      for (TypeElement s = superOf(t); ours(s); s = superOf(s)) {
        if (factory && s.getModifiers().contains(Modifier.ABSTRACT)) continue;
        for (Element e : s.getEnclosedElements())
          if ((e instanceof ExecutableElement || e instanceof VariableElement) && REQUIRED.contains(unit(e) + "#" + key(e))) {
            String n = tsName(e);
            if (factory ? n.startsWith("init$") && ts.equals("new$" + n.substring(5)) : n.equals(ts)) return true;
          }
      }
      return false;
    }
    boolean widened(TypeElement t, String ts) {
      for (TypeElement s = t; ours(s); s = superOf(s)) if (WIDEN.contains(binary(s) + "#" + ts)) return true;
      return false;
    }
    String vis(Element e) {
      Set<Modifier> m = e.getModifiers();
      if (widened(owner(e), tsName(e))) return "";
      return m.contains(Modifier.PRIVATE) ? "private " : m.contains(Modifier.PROTECTED) ? "protected " : "";
    }

    void classDecl(ClassTree c) {
      TypeElement saved = cls;
      cls = (TypeElement) sym(c);
      String name = simple(cls), bin = binary(cls), u = "java:" + bin;
      boolean itf = cls.getKind() == ElementKind.INTERFACE, abs = cls.getModifiers().contains(Modifier.ABSTRACT);
      List<ClassTree> nested = new ArrayList<>();
      List<VariableTree> fields = new ArrayList<>();
      List<MethodTree> methods = new ArrayList<>();
      List<StatementTree> clinit = new ArrayList<>();
      for (Tree m : c.getMembers()) {
        if (m instanceof ClassTree n) nested.add(n);
        else if (m instanceof VariableTree v) fields.add(v);
        else if (m instanceof MethodTree n) methods.add(n);
        else if (m instanceof BlockTree b && b.isStatic()) clinit.addAll(b.getStatements());
        else out.append("TODO$(\"instance initializer\");\n");
      }
      TypeElement sup = superOf(cls);
      List<String> impl = new ArrayList<>();
      List<String> markers = new ArrayList<>();
      for (TypeMirror i : cls.getInterfaces()) {
        TypeElement t = (TypeElement) ((DeclaredType) i).asElement();
        // org.w3c.dom's other packages: no reached code calls an object through these.
        if (binary(t).matches("org\\.w3c\\.dom\\.(ls|traversal|ranges)\\..*|.*\\.(EventTarget|DocumentEvent)")) continue;
        String b = base(i);
        if (b.equals("unknown")) continue;
        impl.add(b);
        if (b.startsWith("W3C") && MARKED.contains(b.substring(3))) markers.add("$w3c" + b.substring(3));
      }
      out.append("// @port ").append(u).append('\n');
      String ext = sup != null && !binary(sup).equals("java.lang.Object") ? " extends " + (ours(sup) ? value(sup) : "TODO$" + simple(sup)) : "";
      out.append("export ").append(itf ? "interface " : abs ? "abstract class " : "class ").append(name).append(ext);
      if (!impl.isEmpty()) out.append(itf ? " extends " : " implements ").append(String.join(", ", impl));
      out.append(" {\n");
      if (!itf) out.append("  static ").append(ext.isEmpty() ? "" : "override ").append("readonly $javaName: string = \"").append(bin).append("\";\n");
      for (String k : markers) out.append("  readonly ").append(k).append(" = true as const;\n");
      out.append('\n');
      List<VariableTree> statics = new ArrayList<>(), inst = new ArrayList<>();
      for (VariableTree f : fields) {
        VariableElement e = (VariableElement) sym(f);
        boolean req = REQUIRED.contains(u + "#" + key(e));
        boolean st = e.getModifiers().contains(Modifier.STATIC);
        Object k = e.getConstantValue();
        if (req) {
          out.append("  // @port ").append(u).append('#').append(key(e)).append('\n');
          out.append("  ").append(vis(e)).append(st ? "static " : "").append(k != null && st ? "readonly " : "").append(tsName(e)).append(": ").append(k != null && st && isString(e.asType()) ? "string" : tsType(e.asType()));
          out.append(" = ").append(k != null && st ? constant(k) : zero(e.asType())).append(";\n");
        }
        if (f.getInitializer() != null && !(st && k != null)) {
          if (!req) out.append("  // not required, initialized in Java: ").append(e.getSimpleName()).append('\n');
          else (st ? statics : inst).add(f);
        }
      }
      if (!fields.isEmpty()) out.append('\n');
      if (!statics.isEmpty() || !clinit.isEmpty()) {
        method = bin + "#<clinit>()V";
        out.append("  // @port ").append(u).append("#<clinit>()V\n  static ").append(superHas(cls, "$clinit", false) ? "override " : "").append("$clinit(): void {\n");
        ind = "    ";
        for (VariableTree f : statics) { ref(sym(f)); out.append(ind).append(name).append('.').append(tsName(sym(f))).append(" = ").append(ex(f.getInitializer()).s).append(";\n"); }
        for (StatementTree s : clinit) stmt(s);
        out.append("  }\n\n");
        method = "";
      }
      for (MethodTree m : methods) {
        ExecutableElement e = (ExecutableElement) sym(m);
        if (itf ? e.getModifiers().contains(Modifier.STATIC) : !REQUIRED.contains(u + "#" + key(e)) && !e.getModifiers().contains(Modifier.ABSTRACT)) continue;
        method(m, e, name, u, inst, itf, abs);
      }
      out.append("}\n\n");
      if (!itf) registers.append("registerClass(").append(name).append(");\n");
      for (ClassTree n : nested) classDecl(n);
      cls = saved;
    }

    void method(MethodTree m, ExecutableElement e, String name, String u, List<VariableTree> inst, boolean itf, boolean abs) {
      boolean ctor = e.getKind() == ElementKind.CONSTRUCTOR, st = e.getModifiers().contains(Modifier.STATIC);
      String ts = tsName(e);
      method = binary(cls) + "#" + key(e);
      List<String> ps = new ArrayList<>(), as = new ArrayList<>();
      for (VariableTree p : m.getParameters()) { ps.add(local(p.getName()) + ": " + tsType(type(p))); as.add(local(p.getName())); }
      // The slice lists no method without code (ledger/xerces-slice.json): the unit tag accounts for it.
      if (REQUIRED.contains(u + "#" + key(e))) out.append("  // @port ").append(u).append('#').append(key(e)).append('\n');
      String sig = "(" + String.join(", ", ps) + "): " + (key(e).equals("toString()Ljava/lang/String;") ? "string" : tsType(e.getReturnType()));
      String over = superHas(cls, ts, false) ? "override " : "";
      if (m.getBody() == null) {
        out.append("  ").append(itf ? "" : vis(e) + "abstract ").append(ts).append(sig).append(itf ? ";\n" : ";\n\n");
        method = "";
        return;
      }
      out.append("  ").append(ctor ? "protected " : vis(e)).append(st ? "static " : "").append(over).append(ts).append(sig).append(" {\n");
      ind = "    ";
      List<? extends StatementTree> body = m.getBody().getStatements();
      int from = 0;
      if (ctor) {
        boolean thisCall = false;
        if (!body.isEmpty() && body.get(0) instanceof ExpressionStatementTree x && x.getExpression() instanceof MethodInvocationTree c && c.getMethodSelect() instanceof IdentifierTree id && (id.getName().contentEquals("super") || id.getName().contentEquals("this"))) {
          from = 1;
          ExecutableElement target = (ExecutableElement) sym(c);
          thisCall = id.getName().contentEquals("this");
          ref(target);
          if (ours(owner(target))) out.append(ind).append(id.getName()).append('.').append(tsName(target)).append(args(c.getArguments())).append(";\n");
          else out.append(ind).append("// super(): ").append(binary(owner(target))).append('\n');
        } else {
          TypeElement s = superOf(cls);
          out.append(ind).append(ours(s) ? "super.init$();\n" : "// super(): " + binary(s) + "\n");
        }
        if (!thisCall) for (VariableTree f : inst) { ref(sym(f)); out.append(ind).append("this.").append(tsName(sym(f))).append(" = ").append(ex(f.getInitializer()).s).append(";\n"); }
      }
      for (int i = from; i < body.size(); i++) stmt(body.get(i));
      out.append("  }\n");
      if (ctor && !abs) {
        String f = "new$" + ts.substring(5);
        out.append("  static ").append(superHas(cls, f, true) ? "override " : "").append(f).append("(").append(String.join(", ", ps)).append("): ").append(name).append(" {\n    const o = new ").append(name).append("();\n    o.").append(ts).append("(").append(String.join(", ", as)).append(");\n    return o;\n  }\n");
      }
      out.append('\n');
      method = "";
    }

    // ---- statements

    static final Set<String> RESERVED = Set.of("in", "of", "var", "let", "function", "delete", "typeof", "export", "with", "arguments", "eval", "yield", "await", "debugger");
    static String local(Name n) { return RESERVED.contains(n.toString()) ? n + "$" : n.toString(); }

    void block(StatementTree s) {
      String save = ind;
      ind += "  ";
      if (s instanceof BlockTree b) for (StatementTree x : b.getStatements()) stmt(x);
      else stmt(s);
      ind = save;
    }
    String cond(ExpressionTree e) { return ex(e).s; }

    boolean assigned(VariableTree v) {
      Element target = sym(v);
      Tree body = TreePath.getPath(cu, v).getParentPath().getLeaf();
      boolean[] hit = { false };
      new TreeScanner<Void, Void>() {
        void see(ExpressionTree t) { t = bare(t); if (t instanceof IdentifierTree && sym(t) == target) hit[0] = true; }
        @Override public Void visitAssignment(AssignmentTree t, Void x) { see(t.getVariable()); return super.visitAssignment(t, x); }
        @Override public Void visitCompoundAssignment(CompoundAssignmentTree t, Void x) { see(t.getVariable()); return super.visitCompoundAssignment(t, x); }
        @Override public Void visitUnary(UnaryTree t, Void x) { if (t.getKind().name().contains("CREMENT")) see(t.getExpression()); return super.visitUnary(t, x); }
      }.scan(body, null);
      return hit[0];
    }
    String varDecl(VariableTree v) {
      String n = local(v.getName());
      TypeMirror t = type(v);
      if (v.getInitializer() == null) return "let " + n + ": " + tsType(t);
      String i = ex(v.getInitializer()).s;
      if (!assigned(v)) {
        boolean same = t.getKind().isPrimitive() || types.isSameType(types.erasure(t), types.erasure(type(v.getInitializer())));
        return "const " + n + (same ? "" : ": " + tsType(t)) + " = " + i;
      }
      return "let " + n + ": " + tsType(t) + " = " + i;
    }

    void stmt(StatementTree s) {
      if (s instanceof BlockTree) { out.append(ind).append("{\n"); block(s); out.append(ind).append("}\n"); }
      else if (s instanceof VariableTree v) out.append(ind).append(varDecl(v)).append(";\n");
      else if (s instanceof ExpressionStatementTree e) out.append(ind).append(effect(e.getExpression())).append(";\n");
      else if (s instanceof IfTree i) { out.append(ind); ifChain(i); }
      else if (s instanceof ReturnTree r) out.append(ind).append(r.getExpression() == null ? "return" : "return " + ex(r.getExpression()).s).append(";\n");
      else if (s instanceof WhileLoopTree w) { out.append(ind).append("while (").append(cond(w.getCondition())).append(") {\n"); block(w.getStatement()); out.append(ind).append("}\n"); }
      else if (s instanceof DoWhileLoopTree w) { out.append(ind).append("do {\n"); block(w.getStatement()); out.append(ind).append("} while (").append(cond(w.getCondition())).append(");\n"); }
      else if (s instanceof ForLoopTree f) {
        List<String> is = new ArrayList<>(), us = new ArrayList<>();
        for (StatementTree i : f.getInitializer()) is.add(i instanceof VariableTree v ? varDecl(v) : effect(((ExpressionStatementTree) i).getExpression()));
        for (int k = 1; k < is.size(); k++) is.set(k, is.get(k).replaceFirst("^(let|const) ", ""));
        for (ExpressionStatementTree i : f.getUpdate()) us.add(effect(i.getExpression()));
        out.append(ind).append("for (").append(String.join(", ", is)).append("; ").append(f.getCondition() == null ? "" : cond(f.getCondition())).append("; ").append(String.join(", ", us)).append(") {\n");
        block(f.getStatement());
        out.append(ind).append("}\n");
      }
      else if (s instanceof LabeledStatementTree l) { out.append(ind).append(l.getLabel()).append(":\n"); stmt(l.getStatement()); }
      else if (s instanceof BreakTree b) out.append(ind).append(b.getLabel() == null ? "break;\n" : "break " + b.getLabel() + ";\n");
      else if (s instanceof ContinueTree b) out.append(ind).append(b.getLabel() == null ? "continue;\n" : "continue " + b.getLabel() + ";\n");
      else if (s instanceof EmptyStatementTree) { }
      else if (s instanceof SwitchTree w) {
        out.append(ind).append("switch (").append(cond(w.getExpression())).append(") {\n");
        String save = ind;
        for (CaseTree c : w.getCases()) {
          ind = save + "  ";
          List<? extends ExpressionTree> es = c.getExpressions();
          out.append(ind).append(es.isEmpty() ? "default:" : "case " + ex(es.get(0)).s + ":");
          List<? extends StatementTree> ss = c.getStatements();
          if (ss.size() == 1 && ss.get(0) instanceof BlockTree b) { out.append(" {\n"); block(b); out.append(ind).append("}\n"); }
          else { out.append('\n'); ind += "  "; for (StatementTree x : ss) stmt(x); }
        }
        ind = save;
        out.append(ind).append("}\n");
      }
      else if (s instanceof ThrowTree t) {
        if (t.getExpression() instanceof NewClassTree n && binary((TypeElement) ((DeclaredType) type(n)).asElement()).startsWith("java.")) {
          ExecutableElement k = (ExecutableElement) sym(n);
          ref(k);
          runtime.add("throwJava");
          boolean msg = n.getArguments().isEmpty() || (n.getArguments().size() == 1 && isString(k.getParameters().get(0).asType())) || simple(owner(k)).equals("MissingResourceException");
          out.append(ind).append(msg ? "throwJava(\"" : "TODO$(\"").append(simple(owner(k))).append('"');
          for (ExpressionTree x : n.getArguments()) out.append(", ").append(ex(x).s);
          out.append(");\n");
        } else out.append(ind).append("throw ").append(ex(t.getExpression()).s).append(";\n");
      }
      else if (s instanceof SynchronizedTree y) { out.append(ind).append("{ // synchronized (").append(bare(y.getExpression())).append(")\n"); block(y.getBlock()); out.append(ind).append("}\n"); }
      else if (s instanceof TryTree t) tryStmt(t);
      else out.append(ind).append("TODO$(\"").append(s.getKind()).append("\");\n");
    }
    void tryStmt(TryTree t) {
      out.append(ind).append("try {\n");
      block(t.getBlock());
      List<? extends CatchTree> cs = t.getCatches();
      if (!cs.isEmpty()) {
        out.append(ind).append("} catch ($e) {\n");
        String save = ind;
        ind += "  ";
        for (CatchTree c : cs) {
          String x = simple((TypeElement) ((DeclaredType) type(c.getParameter())).asElement()), n = local(c.getParameter().getName());
          boolean used = c.getBlock().toString().matches("(?s).*\\b" + c.getParameter().getName() + "\\b.*");
          runtime.add("caught");
          if (cs.size() == 1) {
            out.append(ind).append(used ? "const " + n + " = " : "").append("caught($e, \"").append(x).append("\");\n");
            for (StatementTree b : c.getBlock().getStatements()) stmt(b);
          } else {
            runtime.add("isJava");
            out.append(ind).append("if (isJava($e, \"").append(x).append("\")) {\n");
            if (used) out.append(ind).append("  const ").append(n).append(" = caught($e, \"").append(x).append("\");\n");
            block(c.getBlock());
            out.append(ind).append("  TODO$(\"how this handler ends\");\n").append(ind).append("}\n");
          }
        }
        if (cs.size() > 1) out.append(ind).append("throw $e;\n");
        ind = save;
      }
      if (t.getFinallyBlock() != null) { out.append(ind).append("} finally {\n"); block(t.getFinallyBlock()); }
      out.append(ind).append("}\n");
    }
    void ifChain(IfTree i) {
      out.append("if (").append(cond(i.getCondition())).append(") {\n");
      block(i.getThenStatement());
      if (i.getElseStatement() == null) { out.append(ind).append("}\n"); return; }
      if (i.getElseStatement() instanceof IfTree e) { out.append(ind).append("} else "); ifChain(e); return; }
      out.append(ind).append("} else {\n");
      block(i.getElseStatement());
      out.append(ind).append("}\n");
    }

    // ---- expressions

    String value(TypeElement t) { if (ours(t)) valueUses.add(binary(t)); return simple(t); }
    static String quote(String s) {
      StringBuilder b = new StringBuilder("\"");
      for (char c : s.toCharArray()) switch (c) {
        case '"': b.append("\\\""); break; case '\\': b.append("\\\\"); break;
        case '\n': b.append("\\n"); break; case '\r': b.append("\\r"); break; case '\t': b.append("\\t"); break;
        default: if (c < 0x20 || c > 0x7e) b.append(String.format("\\u%04x", (int) c)); else b.append(c);
      }
      return b.append('"').toString();
    }
    static String constant(Object k) {
      if (k instanceof String s) return quote(s);
      if (k instanceof Character c) return charText(c);
      if (k instanceof Long l) return l + "n";
      return String.valueOf(k);
    }
    static String charText(char c) { return "0x" + Integer.toHexString(c) + (c > 0x20 && c < 0x7f && c != '*' && c != '/' ? " /* " + c + " */" : ""); }

    String bang(Ex e) { return e.nonNull ? e.at(20) : e.at(20) + "!"; }
    String deref(Ex e) { if (e.nonNull) return e.at(10); runtime.add("deref"); return "deref(" + e.s + ")"; }
    static ExpressionTree bare(ExpressionTree e) { while (e instanceof ParenthesizedTree p) e = p.getExpression(); return e; }

    String args(List<? extends ExpressionTree> as) {
      List<String> r = new ArrayList<>();
      for (ExpressionTree a : as) r.add(ex(a).s);
      return "(" + String.join(", ", r) + ")";
    }

    /** An expression whose value is not used. */
    String effect(ExpressionTree e) {
      e = bare(e);
      // a[i] = a[j] = 5: a store per element, the last first, as Java makes them; only of a literal, which is the same value again.
      if (e instanceof AssignmentTree a && bare(a.getVariable()) instanceof ArrayAccessTree x && bare(a.getExpression()) instanceof AssignmentTree in && bare(in.getVariable()) instanceof ArrayAccessTree) {
        ExpressionTree v = in;
        while (v instanceof AssignmentTree n) v = bare(n.getExpression());
        if (v instanceof LiteralTree) return effect(in) + ";\n" + ind + store(x, ex(v).s);
      }
      if (e instanceof AssignmentTree a && bare(a.getVariable()) instanceof ArrayAccessTree x) return store(x, ex(a.getExpression()).s);
      if (e instanceof UnaryTree u && u.getKind().name().contains("CREMENT") && bare(u.getExpression()) instanceof ArrayAccessTree x) return store(x, load(x) + (u.getKind().name().contains("INCREMENT") ? " + 1" : " - 1"));
      if (e instanceof CompoundAssignmentTree c && bare(c.getVariable()) instanceof ArrayAccessTree x) return store(x, load(x) + " " + op(c.getKind()) + " " + ex(c.getExpression()).at(15));
      return ex(e).s;
    }
    boolean isChars(ExpressionTree a) { return type(a) instanceof ArrayType t && t.getComponentType().getKind() == TypeKind.CHAR; }
    String load(ArrayAccessTree x) {
      boolean c = isChars(x.getExpression());
      if (c) chars.add("readChar"); else runtime.add("at");
      return (c ? "readChar(" : "at(") + ex(x.getExpression()).s + ", " + ex(x.getIndex()).s + ")";
    }
    String store(ArrayAccessTree x, String v) {
      boolean c = isChars(x.getExpression());
      if (c) chars.add("writeChar"); else runtime.add("aset");
      return (c ? "writeChar(" : "aset(") + ex(x.getExpression()).s + ", " + ex(x.getIndex()).s + ", " + v + ")";
    }
    static String op(Tree.Kind k) {
      String n = k.name().replace("_ASSIGNMENT", "");
      return switch (n) {
        case "PLUS" -> "+"; case "MINUS" -> "-"; case "MULTIPLY" -> "*"; case "DIVIDE" -> "/"; case "REMAINDER" -> "%";
        case "AND" -> "&"; case "OR" -> "|"; case "XOR" -> "^"; case "LEFT_SHIFT" -> "<<"; case "RIGHT_SHIFT" -> ">>"; case "UNSIGNED_RIGHT_SHIFT" -> ">>>";
        case "CONDITIONAL_AND" -> "&&"; case "CONDITIONAL_OR" -> "||"; case "EQUAL_TO" -> "==="; case "NOT_EQUAL_TO" -> "!==";
        case "LESS_THAN" -> "<"; case "GREATER_THAN" -> ">"; case "LESS_THAN_EQUAL" -> "<="; case "GREATER_THAN_EQUAL" -> ">=";
        default -> "TODO$" + n;
      };
    }
    static int prec(String op) {
      return switch (op) {
        case "*", "/", "%" -> 13; case "+", "-" -> 12; case "<<", ">>", ">>>" -> 11; case "<", ">", "<=", ">=" -> 10;
        case "===", "!==" -> 9; case "&" -> 8; case "^" -> 7; case "|" -> 6; case "&&" -> 5; default -> 4;
      };
    }
    /** An operand of a string concatenation, as Java's StringBuffer.append of its type writes it. */
    String text(Ex x, TypeMirror t, int need) {
      if (t.getKind() == TypeKind.CHAR) return "String.fromCharCode(" + x.s + ")";
      if (t.getKind() == TypeKind.FLOAT || t.getKind() == TypeKind.DOUBLE) return "TODO$(\"a double as text\", " + x.s + ")";
      if (t.getKind().isPrimitive() || isString(t)) return x.at(need);
      runtime.add("javaStringValueOf");
      return "javaStringValueOf(" + x.s + ")";
    }

    Ex ex(ExpressionTree e) {
      e = bare(e);
      if (e instanceof LiteralTree l) {
        Object v = l.getValue();
        if (v == null) return prim("null");
        if (v instanceof Character c) return sure(charText(c));
        if (v instanceof String s) return sure(quote(s));
        String s = v instanceof Long ? v + "n" : String.valueOf(v);
        return new Ex(s, s.startsWith("-") ? 15 : 20, true);
      }
      if (e instanceof IdentifierTree id) {
        if (id.getName().contentEquals("this") || id.getName().contentEquals("super")) return sure(id.getName().toString());
        Element s = sym(id);
        if (s instanceof VariableElement v && s.getKind() == ElementKind.FIELD) { ref(s); use(v, null); return new Ex((v.getModifiers().contains(Modifier.STATIC) ? value(owner(v)) : "this") + "." + tsName(v), 20, v.asType().getKind().isPrimitive()); }
        return new Ex(local(id.getName()), 20, s.asType().getKind().isPrimitive());
      }
      if (e instanceof MemberSelectTree m) return select(m);
      if (e instanceof MethodInvocationTree c) return call(c);
      if (e instanceof NewClassTree n) {
        if (n.getClassBody() != null) return prim("TODO$(\"anonymous class\")");
        if (!(sym(n) instanceof ExecutableElement k)) return unresolved(n);
        ref(k);
        if (ours(owner(k))) return sure(value(owner(k)) + ".new$" + tsName(k).substring(5) + (inner(k) ? args(n.getArguments()).replaceFirst("\\(", n.getArguments().isEmpty() ? "(this" : "(this, ") : args(n.getArguments())));
        return jdk(k, null, n.getArguments());
      }
      if (e instanceof NewArrayTree n) return newArray(n);
      if (e instanceof ArrayAccessTree a) return new Ex(load(a), 20, type(a).getKind().isPrimitive());
      if (e instanceof AssignmentTree a) {
        if (bare(a.getVariable()) instanceof ArrayAccessTree x) return prim("TODO$(\"array store as a value\", " + store(x, ex(a.getExpression()).s) + ")");
        Ex v = ex(a.getExpression());
        return new Ex(ex(a.getVariable()).s + " = " + v.s, 1, v.nonNull);
      }
      if (e instanceof CompoundAssignmentTree c) {
        TypeKind t = type(c.getVariable()).getKind();
        String o = op(c.getKind()), l = ex(c.getVariable()).s;
        again(c.getVariable());
        if (isString(type(c.getVariable()))) return new Ex(l + " += " + text(ex(c.getExpression()), type(c.getExpression()), 2), 1, true);
        Ex r = ex(c.getExpression());
        if (t == TypeKind.BOOLEAN) return new Ex(l + " = TODO$(\"boolean " + o + "=\", " + l + ", " + r.s + ")", 1, true);
        if (t == TypeKind.INT && !o.equals("*") && !o.equals("/") && !o.equals("%") && !o.equals(">>>")) return new Ex(l + " " + o + "= " + r.at(2), 1, true);
        return new Ex(l + " = " + narrow(l + " " + o + " " + r.at(15), t), 1, true);
      }
      if (e instanceof UnaryTree u) {
        Ex x = ex(u.getExpression());
        if (u.getKind().name().contains("CREMENT")) again(u.getExpression());
        return switch (u.getKind()) {
          case LOGICAL_COMPLEMENT -> new Ex("!" + x.at(15), 15, true);
          case UNARY_MINUS -> u.getExpression() instanceof LiteralTree ? new Ex("-" + x.s, 15, true) : new Ex("-" + x.at(16) + " | 0", 6, true);
          case UNARY_PLUS -> x;
          case BITWISE_COMPLEMENT -> new Ex("~" + x.at(15), 15, true);
          case PREFIX_INCREMENT -> new Ex("++" + x.s, 15, true);
          case PREFIX_DECREMENT -> new Ex("--" + x.s, 15, true);
          case POSTFIX_INCREMENT -> new Ex(x.s + "++", 16, true);
          case POSTFIX_DECREMENT -> new Ex(x.s + "--", 16, true);
          default -> prim("TODO$(\"" + u.getKind() + "\")");
        };
      }
      if (e instanceof BinaryTree b) return bin(b);
      if (e instanceof ConditionalExpressionTree c) {
        Ex t = ex(c.getTrueExpression()), f = ex(c.getFalseExpression());
        return new Ex(ex(c.getCondition()).at(4) + " ? " + t.at(2) + " : " + f.at(2), 2, t.nonNull && f.nonNull);
      }
      if (e instanceof InstanceOfTree i) return test(ex(i.getExpression()).s, type(i.getType()));
      if (e instanceof TypeCastTree c) return cast(c);
      return prim("TODO$(\"" + e.getKind() + "\")");
    }

    /** What javac could not resolve: a decompiler's local of the wrong type. The Java text is kept to decide from. */
    Ex unresolved(ExpressionTree e) { return prim("TODO$(" + quote(e.toString()) + ")"); }

    /** A field that is read and then stored is two references of the bytecode (getfield, putfield). */
    void again(ExpressionTree v) {
      v = bare(v);
      if ((v instanceof IdentifierTree || v instanceof MemberSelectTree) && sym(v).getKind() == ElementKind.FIELD) ref(sym(v));
    }

    Ex newArray(NewArrayTree n) {
      TypeMirror c = ((ArrayType) type(n)).getComponentType();
      if (n.getInitializers() != null) {
        String list = args(n.getInitializers());
        list = list.substring(1, list.length() - 1);
        return sure(c.getKind() == TypeKind.CHAR ? "Uint16Array.of(" + list + ")" : c.getKind() == TypeKind.BYTE ? "Int8Array.of(" + list + ")" : "[" + list + "]");
      }
      String len = ex(n.getDimensions().get(0)).s;
      if (n.getDimensions().size() > 1) return prim("TODO$(\"new array of " + n.getDimensions().size() + " dimensions\")");
      if (c.getKind() == TypeKind.CHAR) { chars.add("newChars"); return sure("newChars(" + len + ")"); }
      if (c.getKind() == TypeKind.BYTE) return sure("TODO$(\"new byte[]\", " + len + ")");
      runtime.add("newArray");
      return sure("newArray<" + tsType(c) + ">(" + len + ", " + zero(c) + ")");
    }

    /** Notes a protected member used from outside its class's subclasses, which TypeScript refuses. */
    void use(Element e, ExpressionTree on) {
      if (!e.getModifiers().contains(Modifier.PROTECTED) || !ours(owner(e))) return;
      TypeElement o = owner(e);
      boolean sub = types.isSubtype(types.erasure(cls.asType()), types.erasure(o.asType()));
      boolean recv = on == null || on.toString().equals("super") || on.toString().equals("this") || e.getModifiers().contains(Modifier.STATIC) || types.isSubtype(types.erasure(type(on)), types.erasure(cls.asType()));
      if (!sub || !recv) WIDEN.add(binary(o) + "#" + tsName(e));
    }

    Ex select(MemberSelectTree m) {
      Element s = sym(m);
      TypeMirror on = type(m.getExpression());
      if (m.getIdentifier().contentEquals("length") && on != null && on.getKind() == TypeKind.ARRAY) return sure(bang(ex(m.getExpression())) + ".length");
      if (m.getIdentifier().contentEquals("class")) return prim("TODO$(\"class literal " + m + "\")");
      if (!(s instanceof VariableElement v)) return unresolved(m);
      ref(s);
      use(v, m.getExpression());
      boolean p = v.asType().getKind().isPrimitive();
      if (v.getModifiers().contains(Modifier.STATIC)) {
        if (!ours(owner(v))) return binary(owner(v)).equals("java.lang.System") ? sure("System." + v.getSimpleName()) : prim("TODO$(\"" + m + "\")");
        return new Ex(value(owner(v)) + "." + tsName(v), 20, p);
      }
      // super.f is this object's field: it has one slot per name, and ts-names.json names a hidden field apart.
      if (m.getExpression().toString().equals("super")) return new Ex("this." + tsName(v), 20, p);
      return new Ex(bang(ex(m.getExpression())) + "." + tsName(v), 20, p);
    }

    Ex call(MethodInvocationTree c) {
      if (!(sym(c) instanceof ExecutableElement m)) return unresolved(c);
      ExpressionTree sel = c.getMethodSelect();
      ExpressionTree on = sel instanceof MemberSelectTree s ? s.getExpression() : null;
      boolean st = m.getModifiers().contains(Modifier.STATIC), p = m.getReturnType().getKind().isPrimitive() || m.getReturnType().getKind() == TypeKind.VOID;
      ref(m);
      boolean sup = on != null && on.toString().equals("super");
      if (!ours(owner(m))) return jdk(m, st ? null : on == null ? sure("this") : sup ? sure("super") : ex(on), c.getArguments());
      use(m, on);
      String recv = st ? value(owner(m)) : on == null ? "this" : sup ? "super" : bang(ex(on));
      return new Ex(recv + "." + tsName(m) + args(c.getArguments()), 20, p);
    }

    /** A JDK member: JDK_CALLS's text ($r the receiver, $d it dereferenced, $1! an argument that must not be null). */
    Ex jdk(ExecutableElement m, Ex recv, List<? extends ExpressionTree> as) {
      String own = binary(owner(m)), k = key(m);
      k = own.replace('.', '/') + "." + k.substring(0, k.indexOf('(')) + ":" + k.substring(k.indexOf('('));
      String t = JDK_CALLS.get(k);
      boolean p = m.getReturnType().getKind().isPrimitive() || m.getReturnType().getKind() == TypeKind.VOID;
      if (t == null && m.getKind() != ElementKind.CONSTRUCTOR && recv != null && (JDK_SAME.contains(own) || own.startsWith("org.w3c.dom."))) return new Ex(bang(recv) + "." + tsName(m) + args(as), 20, p);
      if (t == null && own.equals("org.w3c.dom.DOMException")) { jdk.add("DOMException"); t = "DOMException.new$HS($1, $2)"; }
      if (t == null) { String l = args(as); return prim("TODO$(\"" + k + "\"" + (recv == null ? "" : ", " + recv.s) + (as.isEmpty() ? "" : ", " + l.substring(1, l.length() - 1)) + ")"); }
      for (int i = as.size(); i > 0; i--) {
        Ex x = ex(as.get(i - 1));
        t = t.replace("$" + i + "!", x.nonNull ? x.s : x.at(20) + "!").replace("=== $" + i, "=== " + x.at(10)).replace("$" + i, x.s);
      }
      if (t.contains("$d")) t = t.replace("$d", deref(recv));
      if (t.contains("$r")) t = t.replace("$r", bang(recv));
      for (String h : List.of("javaSubstring", "javaTrim", "javaStringValueOf", "javaEquals", "javaObjectHashCode", "parseJavaInt", "javaClone", "javaStringCompare", "JavaVector", "JavaStack")) if (t.contains(h + "(") || t.contains(h + ".")) runtime.add(h);
      for (String h : List.of("charCode", "getChars", "stringOfChars", "stringFromChars")) if (t.contains(h + "(")) chars.add(h);
      for (String h : List.of("JavaHashtable", "JavaStringBuffer", "JavaPrintWriter", "getBundle(", "getBundleForLocale(", "messageFormat(", "javaEqualsIgnoreCase(", "hostCurrentTimeMillis(", "W3CEventException")) if (t.contains(h)) jdk.add(h.replace("(", ""));
      Matcher cc = Pattern.compile("String\\.fromCharCode\\((\\d+)\\)").matcher(t);
      // A character written as its code, in printable ASCII: as a string literal.
      if (cc.find() && Integer.parseInt(cc.group(1)) > 34 && Integer.parseInt(cc.group(1)) < 127 && !cc.group(1).equals("92")) t = cc.replaceFirst(Matcher.quoteReplacement("\"" + (char) Integer.parseInt(cc.group(1)) + "\""));
      return new Ex(t, t.contains(" === ") ? 9 : 20, p || m.getKind() == ElementKind.CONSTRUCTOR || t.startsWith("java") || t.startsWith("deref"));
    }

    Ex bin(BinaryTree b) {
      String o = op(b.getKind());
      TypeMirror t = type(b), lt = type(b.getLeftOperand()), rt = type(b.getRightOperand());
      if (o.equals("+") && isString(t)) {
        Ex a = ex(b.getLeftOperand()), z = ex(b.getRightOperand());
        String l = text(a, lt, 12), r = text(z, rt, 13);
        // JavaScript's + is a concatenation only when one side is a string and not null.
        boolean lit = isString(lt) && a.nonNull || isString(rt) && z.nonNull;
        return new Ex(lit ? l + " + " + r : "\"\" + " + l + " + " + r, 12, true);
      }
      Ex l = ex(b.getLeftOperand()), r = ex(b.getRightOperand());
      int p = prec(o);
      if (t.getKind() == TypeKind.BOOLEAN && (o.equals("&") || o.equals("|") || o.equals("^"))) return prim("TODO$(\"boolean " + o + "\", " + l.s + ", " + r.s + ")");
      if (t.getKind() == TypeKind.INT) {
        if (o.equals("*")) return sure("Math.imul(" + l.s + ", " + r.s + ")");
        if (o.equals("/")) return new Ex(l.at(13) + " / " + r.at(14) + " | 0", 6, true);
        if (o.equals("%")) { runtime.add("javaIntRem"); return sure("javaIntRem(" + l.s + ", " + r.s + ")"); }
        if (o.equals(">>>")) return new Ex(l.at(11) + " >>> " + r.at(12) + " | 0", 6, true);
      }
      if (t.getKind() == TypeKind.LONG) return prim("TODO$(\"long " + o + "\", " + l.s + ", " + r.s + ")");
      return new Ex(l.at(p) + " " + o + " " + r.at(p + 1), p, true);
    }

    String narrow(String s, TypeKind t) {
      return switch (t) {
        case SHORT -> "((" + s + ") << 16) >> 16"; case CHAR -> "(" + s + ") & 0xffff"; case BYTE -> "((" + s + ") << 24) >> 24";
        case INT -> "(" + s + ") | 0"; default -> "TODO$(\"to " + t + "\", " + s + ")";
      };
    }
    Ex test(String s, TypeMirror t) {
      if (isString(t)) return new Ex("typeof " + s + " === \"string\"", 9, true);
      if (t.getKind() == TypeKind.DECLARED) {
        TypeElement e = (TypeElement) ((DeclaredType) t).asElement();
        if (ours(e) && e.getKind() == ElementKind.CLASS) { tests.add(binary(e)); typeUses.add(binary(e)); return sure("is" + simple(e) + "(" + s + ")"); }
        if (binary(e).equals("java.util.Vector")) { runtime.add("isJavaVector"); return sure("isJavaVector(" + s + ")"); }
        if (binary(e).equals("java.util.Hashtable")) { jdk.add("isJavaHashtable"); return sure("isJavaHashtable(" + s + ")"); }
        if (binary(e).startsWith("org.w3c.dom.")) { jdk.add("isW3C" + simple(e)); return sure("isW3C" + simple(e) + "(" + s + ")"); }
      }
      return prim("TODO$(\"instanceof " + t + "\", " + s + ")");
    }
    Ex cast(TypeCastTree c) {
      TypeMirror t = type(c);
      ExpressionTree in = bare(c.getExpression());
      while (in instanceof TypeCastTree i && !type(i).getKind().isPrimitive() && !type(i.getExpression()).getKind().isPrimitive()) in = bare(i.getExpression());
      TypeMirror s = type(in);
      Ex x = ex(in);
      if (t.getKind().isPrimitive()) {
        if (s.getKind() == t.getKind() || t.getKind() == TypeKind.INT && s.getKind() != TypeKind.LONG && s.getKind() != TypeKind.DOUBLE && s.getKind() != TypeKind.FLOAT) return x;
        if (in instanceof LiteralTree || in instanceof UnaryTree u && u.getKind() == Tree.Kind.UNARY_MINUS && u.getExpression() instanceof LiteralTree) return x;
        return new Ex(narrow(x.s, t.getKind()), t.getKind() == TypeKind.CHAR ? 8 : 11, true);
      }
      if (s.getKind() == TypeKind.NULL || types.isSubtype(types.erasure(s), types.erasure(t))) return x;
      runtime.add("javaCheckCast");
      if (isString(t)) { stringTest = true; return prim("javaCheckCast(" + x.s + ", isString, \"java.lang.String\")"); }
      String is = test("", t).s.replaceAll("\\(.*", "");
      if (is.startsWith("TODO$") || t.getKind() != TypeKind.DECLARED) return prim("TODO$(\"cast to " + t + "\", " + x.s + ")");
      return prim("javaCheckCast(" + x.s + ", " + is + ", \"" + binary((TypeElement) ((DeclaredType) t).asElement()) + "\")");
    }
  }

  static final String HEADER = header();
  /** The license header every file derived from Xerces carries, as XMLChar.ts has it. */
  static String header() {
    try {
      String x = Files.readString(Path.of(System.getProperty("draft.header")));
      return x.substring(0, x.indexOf("*/") + 3) + "// Derived from Apache Xerces-J 2.1.0, under the license above: translated to TypeScript, so changed from\n// the original. License: third-party/xerces-j-2.1.0/LICENSE; see NOTICE.\n";
    } catch (IOException e) { throw new UncheckedIOException(e); }
  }
  /** The org.w3c.dom interfaces src/java/dom.ts gives a marker, by which a cast or instanceof tests an object. */
  static final Set<String> MARKED = Set.of("Node", "Attr", "CDATASection", "Comment", "Document", "DocumentFragment", "DocumentType", "Element", "Entity", "EntityReference", "Notation", "ProcessingInstruction", "Text");
  /** The modules of src/java that export what a draft names. */
  static final Map<String, String> JDK_MODULES = Map.ofEntries(
      Map.entry("DOMException", "dom.ts"), Map.entry("JavaVector", "runtime.ts"), Map.entry("JavaStack", "runtime.ts"), Map.entry("JavaException", "runtime.ts"), Map.entry("JavaHashtable", "Hashtable.ts"),
      Map.entry("isJavaHashtable", "Hashtable.ts"), Map.entry("hostCurrentTimeMillis", "Date.ts"), Map.entry("W3CEventException", "dom.ts"), Map.entry("Enumeration", "Hashtable.ts"), Map.entry("JavaStringBuffer", "StringBuffer.ts"), Map.entry("JavaPrintWriter", "PrintWriter.ts"), Map.entry("JavaLocale", "Locale.ts"),
      Map.entry("PropertyResourceBundle", "properties.ts"), Map.entry("getBundle", "properties.ts"), Map.entry("getBundleForLocale", "properties.ts"), Map.entry("messageFormat", "MessageFormat.ts"), Map.entry("javaEqualsIgnoreCase", "casing.ts"));
  static final Map<String, String> JDK_TYPES = Map.ofEntries(
      Map.entry("java.lang.String", "string"), Map.entry("java.lang.Object", "unknown"), Map.entry("java.lang.Cloneable", "unknown"), Map.entry("java.io.Serializable", "unknown"),
      Map.entry("java.lang.Integer", "number"), Map.entry("java.lang.Boolean", "boolean"), Map.entry("java.util.Vector", "JavaVector<unknown>"), Map.entry("java.util.Stack", "JavaStack<unknown>"),
      Map.entry("java.util.Hashtable", "JavaHashtable<unknown, unknown>"), Map.entry("java.util.Enumeration", "Enumeration<unknown>"), Map.entry("java.lang.StringBuffer", "JavaStringBuffer"),
      Map.entry("java.lang.Exception", "JavaException"), Map.entry("java.lang.Throwable", "JavaException"), Map.entry("java.lang.RuntimeException", "JavaException"), Map.entry("java.io.IOException", "JavaException"),
      Map.entry("java.lang.CloneNotSupportedException", "JavaException"), Map.entry("java.util.Locale", "JavaLocale"), Map.entry("java.io.PrintWriter", "JavaPrintWriter"), Map.entry("java.util.ResourceBundle", "PropertyResourceBundle"));
  /** JDK classes whose shim's methods carry the Java names. */
  static final Set<String> JDK_SAME = Set.of("java.util.Vector", "java.util.Stack", "java.util.Hashtable", "java.util.Enumeration", "java.lang.Throwable", "java.io.PrintWriter");
  static final Map<String, String> JDK_CALLS = new HashMap<>();
  static {
    String s = "java/lang/String.", b = "java/lang/StringBuffer.", L = "Ljava/lang/String;", O = "Ljava/lang/Object;", B = "Ljava/lang/StringBuffer;";
    String[][] t = {
      { s + "equals:(" + O + ")Z", "$d === $1" }, { s + "length:()I", "$r.length" }, { s + "charAt:(I)C", "charCode($r, $1)" },
      { s + "indexOf:(" + L + ")I", "$r.indexOf($1!)" }, { s + "indexOf:(" + L + "I)I", "$r.indexOf($1!, $2)" }, { s + "lastIndexOf:(" + L + ")I", "$r.lastIndexOf($1!)" },
      { s + "indexOf:(I)I", "$r.indexOf(String.fromCharCode($1))" }, { s + "lastIndexOf:(I)I", "$r.lastIndexOf(String.fromCharCode($1))" }, { s + "indexOf:(II)I", "$r.indexOf(String.fromCharCode($1), $2)" },
      { s + "substring:(I)" + L, "javaSubstring($r, $1)" }, { s + "substring:(II)" + L, "javaSubstring($r, $1, $2)" }, { s + "startsWith:(" + L + ")Z", "$r.startsWith($1!)" }, { s + "endsWith:(" + L + ")Z", "$r.endsWith($1!)" },
      { s + "trim:()" + L, "javaTrim($r)" }, { s + "intern:()" + L, "$d" }, { s + "toString:()" + L, "$d" }, { s + "valueOf:(" + O + ")" + L, "javaStringValueOf($1)" }, { s + "valueOf:(I)" + L, "String($1)" },
      { s + "<init>:([C)V", "stringOfChars($1)" }, { s + "<init>:([CII)V", "stringFromChars($1, $2, $3)" }, { s + "getChars:(II[CI)V", "getChars($r, $1, $2, $3, $4)" },
      { b + "<init>:()V", "JavaStringBuffer.new$()" }, { b + "<init>:(I)V", "JavaStringBuffer.new$I($1)" }, { b + "<init>:(" + L + ")V", "JavaStringBuffer.new$S($1)" },
      { b + "append:(" + L + ")" + B, "$r.append($1)" }, { b + "append:(C)" + B, "$r.appendChar($1)" }, { b + "append:(I)" + B, "$r.append(String($1))" }, { b + "append:(Z)" + B, "$r.append(String($1))" }, { b + "append:(" + O + ")" + B, "$r.append(javaStringValueOf($1))" },
      { b + "toString:()" + L, "$r.toString()" }, { b + "setLength:(I)V", "$r.setLength($1)" }, { b + "charAt:(I)C", "$r.charAt($1)" }, { b + "length:()I", "$r.length()" },
      { "java/util/Vector.<init>:()V", "JavaVector.new$()" }, { "java/lang/System.currentTimeMillis:()J", "hostCurrentTimeMillis()" }, { "org/w3c/dom/events/EventException.<init>:(S" + L + ")V", "W3CEventException.new$HS($1, $2)" }, { "java/util/Vector.<init>:(I)V", "JavaVector.new$I($1)" }, { "java/util/Vector.<init>:(II)V", "JavaVector.new$II($1, $2)" }, { "java/util/Stack.<init>:()V", "JavaStack.new$()" },
      { "java/util/Hashtable.<init>:()V", "new JavaHashtable<unknown, unknown>()" }, { "java/util/Hashtable.<init>:(I)V", "new JavaHashtable<unknown, unknown>($1)" },
      { "java/lang/Integer.<init>:(I)V", "$1" }, { "java/lang/Integer.intValue:()I", "$d" }, { "java/lang/Integer.parseInt:(" + L + ")I", "parseJavaInt($1)" }, { "java/lang/Integer.toString:(I)" + L, "String($1)" }, { "java/lang/Boolean.booleanValue:()Z", "$d" },
      { s + "equalsIgnoreCase:(" + L + ")Z", "javaEqualsIgnoreCase($r, $1)" }, { s + "compareTo:(" + L + ")I", "javaStringCompare($r, $1!)" },
      { "java/io/PrintWriter.<init>:(Ljava/io/OutputStream;)V", "JavaPrintWriter.new$OutputStream($1)" }, { "java/io/PrintWriter.print:(" + L + ")V", "$r.print$S($1)" }, { "java/io/PrintWriter.print:(C)V", "$r.print$C($1)" }, { "java/io/PrintWriter.print:(I)V", "$r.print$I($1)" },
      { "java/util/ResourceBundle.getBundle:(" + L + ")Ljava/util/ResourceBundle;", "getBundle($1)" }, { "java/util/ResourceBundle.getBundle:(" + L + "Ljava/util/Locale;)Ljava/util/ResourceBundle;", "getBundleForLocale($1, $2)" }, { "java/util/ResourceBundle.getString:(" + L + ")" + L, "$r.getString($1)" },
      { "java/text/MessageFormat.format:(" + L + "[" + O + ")" + L, "messageFormat($1, $2)" }, // A virtual call, which reaches an override; the topmost class that uses it declares the untagged
      // clone() { return javaClone(this); } that stands for Object.clone.
      { "java/lang/Object.clone:()" + O, "$r.clone()" },
      { "java/lang/Object.equals:(" + O + ")Z", "javaEquals($d, $1)" }, { "java/lang/Object.hashCode:()I", "javaObjectHashCode($d)" }, { "java/lang/Object.toString:()" + L, "javaStringValueOf($d)" },
    };
    for (String[] e : t) JDK_CALLS.put(e[0], e[1]);
  }
}
