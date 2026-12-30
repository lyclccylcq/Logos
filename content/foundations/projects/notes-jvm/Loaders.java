import java.net.URL;
import java.net.URLClassLoader;

class Loaders {
    public static void main(String[] args) throws Exception {
        System.out.println("base = " + String.class.getModule().getName());
        System.out.println("String bootstrap = " + (String.class.getClassLoader() == null));
        System.out.println("app named = " + Loaders.class.getModule().isNamed());
        URL home = Loaders.class.getProtectionDomain().getCodeSource().getLocation();
        ClassLoader parent = ClassLoader.getPlatformClassLoader();
        try (URLClassLoader first = new URLClassLoader(new URL[]{home}, parent);
             URLClassLoader second = new URLClassLoader(new URL[]{home}, parent)) {
            Class<?> a = first.loadClass("Plugin");
            Class<?> b = second.loadClass("Plugin");
            System.out.println("one loader = " + (first.loadClass("Plugin") == a));
            System.out.println("same name = " + a.getName().equals(b.getName()));
            System.out.println("same type = " + (a == b));
            System.out.println("compatible = " + a.isInstance(b.getConstructor().newInstance()));
        }
    }
}
