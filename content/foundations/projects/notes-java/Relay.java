import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;

class Relay {
    interface Label { String text(int id); }

    static class Fixed implements Label {
        private final Label next;
        Fixed(Label next) { this.next = next; }
        public String text(int id) { return "fixed " + next.text(id); }
    }

    public static void main(String[] args) {
        Label target = id -> "note " + id;
        Label dynamic = (Label) Proxy.newProxyInstance(
            Label.class.getClassLoader(), new Class<?>[]{Label.class},
            (self, method, arguments) -> {
                if (method.getDeclaringClass() == Object.class) {
                    switch (method.getName()) {
                        case "equals": return self == arguments[0];
                        case "hashCode": return System.identityHashCode(self);
                        case "toString": return "Label proxy";
                        default: throw new AssertionError(method);
                    }
                }
                try {
                    return "dynamic " + method.invoke(target, arguments);
                } catch (InvocationTargetException wrapped) {
                    throw wrapped.getCause();
                }
            });
        System.out.println(target.text(2));
        System.out.println(new Fixed(target).text(2));
        System.out.println(dynamic.text(2));
    }
}
