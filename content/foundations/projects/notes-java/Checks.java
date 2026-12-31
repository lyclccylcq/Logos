import java.io.StringWriter;
import java.net.URI;
import java.nio.file.Files;
import java.util.List;
import javax.tools.SimpleJavaFileObject;
import javax.tools.ToolProvider;

public class Checks {
    // 第一遍只读这 11 对字符串。左边是第一次提交，右边是改过的版本。
    static final String[][] PAIRS = {
        {"abstract class Page { abstract int size() {} }",
         "abstract class Page { abstract int size(); }"},
        {"class Page { void add() { public int n = 3; } }",
         "class Page { void add() { int n = 3; } }"},
        {"abstract class Page { private abstract void show(); }",
         "abstract class Page { protected abstract void show(); }"},
        {"class Page { int next(final int n) { return ++n; } }",
         "class Page { int next(final int n) { return n + 1; } }"},
        {"class Page { void add(final int[] a) { a = new int[2]; } }",
         "class Page { void add(final int[] a) { a[0]++; } }"},
        {"class Page { int get() { int n; return n; } }",
         "class Page { int n; int get() { return n; } }"},
        {"class Page { final int n; Page(boolean ok) { if (ok) n = 1; } }",
         "class Page { final int n; Page(boolean ok) { n = ok ? 1 : 0; } }"},
        {"class Page { int n; static int get() { return n; } }",
         "class Page { int n; static int get(Page p) { return p.n; } }"},
        {"public class Page {}",
         "class Page {}"},
        {"class Base { int n; } interface Key { int n = 2; } class Page extends Base implements Key { int get() { return n; } }",
         "class Base { int n; } interface Key { int n = 2; } class Page extends Base implements Key { int get() { return super.n + Key.n; } }"},
        {"interface Key { int[] sizes = {1}; } class Page implements Key { void set() { sizes = new int[1]; } }",
         "interface Key { int[] sizes = {1}; } class Page implements Key { void set() { sizes[0] = 2; } }"}
    };

    // 以下是检查器，可先跳过。仅编译给定字符串，不运行字符串里的类。
    static boolean compiles(String text) throws Exception {
        var compiler = ToolProvider.getSystemJavaCompiler();
        if (compiler == null) throw new IllegalStateException("JDK required");
        var source = new SimpleJavaFileObject(URI.create("string:///Trial.java"),
                                               SimpleJavaFileObject.Kind.SOURCE) {
            public CharSequence getCharContent(boolean ignore) { return text; }
        };
        var dir = Files.createTempDirectory("notes-compile");
        try (var files = compiler.getStandardFileManager(null, null, null)) {
            var options = List.of("-proc:none", "-classpath", dir.toString(), "-d", dir.toString());
            return compiler.getTask(new StringWriter(), files, null,
                                    options, null, List.of(source)).call();
        } finally {
            try (var list = Files.list(dir)) {
                for (var path : list.toList()) Files.delete(path);
            }
            Files.delete(dir);
        }
    }

    public static void main(String[] args) throws Exception {
        for (int i = 0; i < PAIRS.length; i++) {
            boolean left = compiles(PAIRS[i][0]);
            boolean right = compiles(PAIRS[i][1]);
            System.out.println((i + 1) + " " + left + " " + right);
            if (left || !right) throw new AssertionError("pair " + (i + 1));
        }
    }
}
