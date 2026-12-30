import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.BiPredicate;
import java.util.function.Predicate;
import java.util.stream.Collectors;

public class Rules {
    public static void main(String[] args) {
        String title = "ABC";
        Predicate<String> bound = title::startsWith;
        BiPredicate<String, String> free = String::startsWith;
        System.out.println(bound.test("A") + " " + free.test("ABC", "A")
            + " " + free.test("A", "ABC"));

        List<String> words = Arrays.asList("A", "ABC", "DE");
        int letters = words.stream().filter(s -> s.length() >= 2)
            .map(String::length).reduce(0, Integer::sum);
        System.out.println("letters " + letters);
        System.out.println(((9 - 4) - 2) + " " + (9 - (4 - 2)));

        List<StringBuilder> original = Arrays.asList(
            new StringBuilder("A"), new StringBuilder("C"));
        List<StringBuilder> copy = original.stream()
            .filter(s -> s.length() > 0 && s.charAt(0) == 'A')
            .collect(Collectors.toCollection(ArrayList::new));
        copy.get(0).setCharAt(0, 'B');
        copy.clear();
        System.out.println(original + " " + copy);
    }
}
