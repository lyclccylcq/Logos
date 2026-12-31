import java.util.*;
import java.util.stream.Stream;

public class Values {
    static int calls;

    static String backup() {
        calls++;
        return "backup";
    }

    public static void main(String[] args) {
        Optional<String> value = Optional.of("A");
        System.out.println(value.orElse(backup()) + " " + calls);
        System.out.println(value.orElseGet(Values::backup) + " " + calls);
        Optional<String> missing = Optional.ofNullable(null);
        System.out.println(missing.orElseGet(Values::backup) + " " + calls);
        try {
            Optional.<String>of(null).orElseGet(Values::backup);
        } catch (NullPointerException expected) {
            System.out.println("failed at of " + calls);
        }

        List<StringBuilder> input = Arrays.asList(new StringBuilder("x"), new StringBuilder("y"));
        Stream<StringBuilder> filtered = input.stream().filter(s -> s.toString().equals("x"));
        filtered.forEach(s -> s.append("!"));
        System.out.println(input);
        try {
            filtered.count();
        } catch (IllegalStateException expected) {
            System.out.println("consumed");
        }
    }
}
