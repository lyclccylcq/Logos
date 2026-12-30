import java.util.function.*;

public class Actions {
    public static void main(String[] args) {
        Function<String, Integer> size = String::length;
        Supplier<Integer> fixed = "cat"::length;
        System.out.println(size.apply("AB") + " " + fixed.get());

        UnaryOperator<Integer> twice = n -> n * 2;
        BinaryOperator<Integer> join = Integer::sum;
        System.out.println(twice.apply(3) + " " + join.apply(3, 4));

        Predicate<String> present = s -> s != null;
        Predicate<String> longEnough = s -> s.length() >= 2;
        Consumer<Boolean> show = System.out::println;
        show.accept(present.and(longEnough).test(null));
    }
}
