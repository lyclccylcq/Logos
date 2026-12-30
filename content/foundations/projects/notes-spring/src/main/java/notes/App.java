package notes;

import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public class App {
    public static void main(String[] args) {
        if (Boolean.getBoolean("wiring")) {
            Wiring.run();
            return;
        }
        try (var context = new AnnotationConfigApplicationContext(Config.class)) {
            var service = context.getBean(NotesService.class);
            System.out.println("3 " + service.preview("A"));
            service.add("A", false);
            check(service, 1, "4 commit");
            try {
                service.add("B", true);
            } catch (IllegalStateException e) {
                if (!"practice".equals(e.getMessage())) throw e;
            }
            check(service, 1, "5 rollback");
            try {
                service.addBySelf("C");
            } catch (IllegalStateException e) {
                if (!"practice".equals(e.getMessage())) throw e;
            }
            check(service, 2, "6 self call");
        }
    }

    private static void check(NotesService service, int expected, String step) {
        int actual = service.count();
        System.out.println(step + " = " + actual);
        if (actual != expected) throw new AssertionError(step + " expected " + expected);
    }
}
