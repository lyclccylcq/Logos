# 四类函数式接口：按输入与输出理解组合

## 先画签名，再记名称

Predicate 接收值并返回真假；Function 将一个值转换成另一个值；Consumer 接收值并执行操作，不返回结果；Supplier 不接收参数，在调用时提供一个结果。类型参数描述签名，例如 `Function<String, Integer>` 把字符串变为整数。接口名称本身并不保证无副作用、线程安全或调用便宜。

| 接口 | 抽象方法 | 一个具体用途 |
| --- | --- | --- |
| Predicate<T> | boolean test(T value) | 检查课程是否已发布 |
| Function<T,R> | R apply(T value) | 将课程转换为标题 |
| Consumer<T> | void accept(T value) | 输出或保存课程 |
| Supplier<T> | T get() | 按需创建一个对象 |

## 一个可运行的组合例子

保存为 `FunctionLesson.java`，编译运行，输出顺序为 `true`、`[JAVA]`、`7`、`new`。

```java
import java.util.function.*;

public class FunctionLesson {
    public static void main(String[] args) {
        Predicate<String> nonempty = s -> !s.isEmpty();
        Predicate<String> shortText = s -> s.length() < 8;
        System.out.println(nonempty.and(shortText).test("java"));

        Function<String, String> upper = String::toUpperCase;
        Function<String, String> bracket = s -> "[" + s + "]";
        System.out.println(upper.andThen(bracket).apply("java"));

        Consumer<Integer> output = System.out::println;
        output.accept(7);
        Supplier<String> fallback = () -> "new";
        System.out.println(fallback.get());
    }
}
```

`andThen` 先执行调用者，再执行参数函数；`compose` 则先执行传入函数。例如 `upper.andThen(bracket)` 先大写再加括号。组合是否合法取决于前一步输出能否作为后一步输入。不要只背“先后顺序”，应画出类型从左到右的变化。

## 短路、异常和执行时机

Predicate 的 `and`、`or` 会按短路规则决定是否需要第二个条件。顺序会影响异常与开销：先确认字符串不为 `null`，再检查它的长度，和反过来不是同一个安全性。组合不负责吞掉异常，如果前一步抛出异常，后一步通常不会正常执行。

Supplier 的“按需”指调用 `get()` 时执行行为，不表示它自动缓存结果。`Supplier<List<String>> factory = ArrayList::new` 每次调用通常创建新列表；如果写成返回某个已有列表，则会反复返回同一引用。是否复用来自你的实现，不能从 Supplier 类型推导。

## 特化接口与装箱

`IntPredicate` 接收基本类型 `int`，`IntUnaryOperator` 对整数进行一元变换；它们可减少某些装箱开销，但要结合具体场景。`UnaryOperator<T>` 的输入和输出是同一类型，`BinaryOperator<T>` 接收两个同类型参数并返回同类型结果。不要把 BinaryOperator 写成任意两个类型输入、任意第三种类型输出，那更接近 BiFunction 的一般模型。

## 自检与推演

分别用 Function 表达“字符串转整数”“整数乘二”，写出组合后的类型与结果。给非空检查和长度检查交换顺序，使用 `null` 解释差异。最后画出两次 `factory.get()` 的对象关系，确认你要的是新对象还是共享对象。

## 延伸核对

[Java 8 java.util.function](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html) · [Function 组合规则](https://docs.oracle.com/javase/8/docs/api/java/util/function/Function.html)
