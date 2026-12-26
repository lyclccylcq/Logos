# 常用函数式接口与组合

## 接口的输入与返回类型

**小案例 · Predicate 判断**　检查是否够两位。

```java snippet
Predicate<String> ok = s -> s.length() >= 2;
System.out.println(ok.test("雨"));
```

输出 `false`。test 接收一个字符串，交回真假。（需导入 `java.util.function.*`）

**小案例 · Function 转换**　把字符串变成整数长度。

```java snippet
Function<String, Integer> size = String::length;
System.out.println(size.apply("春雨"));
```

输出 `2`。apply 的输入与输出可以是不同类型。（需导入 `java.util.function.*`）

**小案例 · Consumer 消费**　把一个值送给打印动作。

```java snippet
Consumer<String> print = System.out::println;
print.accept("完成");
```

输出 `完成`。accept 接收字符串并执行打印，不提供返回值。（需导入 `java.util.function.*`）

**小案例 · Supplier 供给**　不传输入就取得一个默认值。

```java snippet
Supplier<String> label = () -> "访客";
System.out.println(label.get());
```

输出 `访客`。get 没有参数，调用时才求结果。（需导入 `java.util.function.*`）

**小案例 · 函数组合**　先加一再翻倍。

```java snippet
Function<Integer, Integer> add = n -> n + 1;
Function<Integer, Integer> twice = n -> n * 2;
System.out.println(add.andThen(twice).apply(3));
```

输出 `8`。andThen 把第一步得出的 4 作为第二步的输入。（需导入 `java.util.function.*`）

**小案例 · 接口分工**　谁产生数据，谁判断，谁转换，谁只负责展示？

```java snippet
Supplier<Integer> source = () -> 3;
Predicate<Integer> valid = n -> n > 0;
Function<Integer, Integer> twice = n -> n * 2;
Consumer<Integer> show = System.out::println;
int n = source.get();
if (valid.test(n)) show.accept(twice.apply(n));
```

输出 `6`。先取得 3，判断为真，转换为 6，最后打印。只有最后的动作没有返回值。（需导入 `java.util.function.*`）

**回到文本处理**　输入 java，先判断有效性，再转大写、加括号，必要时才生成备用文字。

Predicate 接收值并返回真假；Function 将一个值转换成另一个值；Consumer 接收值并执行操作，不返回结果；Supplier 不接收参数，在调用时提供一个结果。类型参数描述签名，例如 `Function<String, Integer>` 把字符串变为整数。接口名称本身并不保证无副作用、线程安全或调用便宜。

| 接口 | 抽象方法 | 一个具体用途 |
| --- | --- | --- |
| `Predicate<T>` | boolean test(T value) | 检查课程是否已发布 |
| `Function<T,R>` | R apply(T value) | 将课程转换为标题 |
| `Consumer<T>` | void accept(T value) | 输出或保存课程 |
| `Supplier<T>` | T get() | 按需创建一个对象 |

### 示例 · 组合两个转换函数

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

## 短路、异常与执行时机

**小案例 · and 短路**　空串没有第一个字符，为什么这里不会越界？

```java snippet
Predicate<String> hasText = s -> !s.isEmpty();
Predicate<String> startsA = s -> s.charAt(0) == 'A';
System.out.println(hasText.and(startsA).test(""));
```

输出 `false`。第一个判断失败后第二个不会执行，交换两者会让空串访问第 0 位。（需导入 `java.util.function.*`）

**小案例 · or 短路**　用 `s -> s == null` 作第一个 Predicate，用 `s -> s.isEmpty()` 作第二个。两者经 or 组合后测试 null，第一个已经为真，因此不会在 null 上调用方法。

**小案例 · 异常中断**　整数解析函数与翻倍函数按顺序组合。输入“?”时解析先抛 NumberFormatException，后面的翻倍函数根本收不到整数。

**小案例 · 按需调用**　`java.util.function.Supplier<Object> make = Object::new;` 保存构造动作。两次 make.get() 会产生两个对象，Supplier 本身没有缓存第一次的结果。

**回到组合校验**　先排除空值，再检查文本长度，合成规则后仍要调用 test 才开始判断。

Predicate 的 `and`、`or` 会按短路规则决定是否需要第二个条件。顺序会影响异常与开销：先确认字符串不为 `null`，再检查它的长度，和反过来不是同一个安全性。组合不负责吞掉异常，如果前一步抛出异常，后一步通常不会正常执行。

Supplier 的“按需”指调用 `get()` 时执行行为，不表示它自动缓存结果。`Supplier<List<String>> factory = ArrayList::new` 每次调用通常创建新列表；如果写成返回某个已有列表，则会反复返回同一引用。是否复用来自你的实现，不能从 Supplier 类型推导。

### 示例 · 交换组合顺序

输入来自文本框，是字符串“12”，目标是把两倍的数字打印出来。导入 `java.util.function.*`，在 main 中分别定义读取、校验、转换和打印动作。

```java
Consumer<Integer> output = System.out::println;
Supplier<String> read = () -> "12";
Predicate<String> valid = s -> s != null && s.matches("[0-9]{1,3}");
Function<String, Integer> parse = Integer::valueOf;
Function<Integer, Integer> twice = n -> n * 2;
String raw = read.get();
if (valid.test(raw)) output.accept(parse.andThen(twice).apply(raw));
```

调用 get 拿到文本，调用 test 得到 true，此时字符串还没有变成数字。接着 `parse.apply("12")` 给出整数 12，刚好能交给 twice，得到 24。最后 output.accept 只负责打印，没有一个新的 24 可以接着调用。先写下各步的输入和输出，就可以看出 `parse.andThen(twice)` 接收字符串、返回整数。`twice.andThen(parse)` 则试图把整数递给只接受字符串的 parse，连接处的类型对不上。

现在让 read 提供 `null`。这里的 valid 会在左侧判断为假时停止，连 matches 都不调用。另一种写法 `s -> !s.isEmpty()` 只排除空字符串，它先调用 `isEmpty()`，若输入 null 仍会抛异常。要尝试交换条件次序，应以 `s -> s != null` 作为第一道检查。把长度判断放在它之前，短路就来不及了。

## 特化接口与装箱

**小案例 · 基本类型特化**　判断温度是否低于零。

```java snippet
IntPredicate freezing = n -> n < 0;
System.out.println(freezing.test(-2));
```

输出 `true`。参数直接使用 int，无需先装箱为 Integer。（需导入 `java.util.function.*`）

**小案例 · 装箱边界**　`java.util.function.Function<Integer, Integer> f = n -> n + 1;` 执行 f.apply(2) 时，输入装箱，计算需要拆箱，结果再装箱。换成 IntUnaryOperator 可直接传入和返回 int。

**小案例 · UnaryOperator**　`java.util.function.UnaryOperator<String> trim = String::trim;` 接收带空格的名字，返回去掉两端空格的字符串。进出类型相同。

**小案例 · BinaryOperator**　`java.util.function.BinaryOperator<Integer> add = Integer::sum;` 的 add.apply(2, 3) 得到 5。两个输入和一个结果都是 Integer。

**小案例 · BiFunction**　`java.util.function.BiFunction<String, Integer, Boolean> fits = (s,n) -> s.length() <= n;` 调用 fits.apply("雨", 2) 得 true。这里输入和返回用了三种类型。

**回到长度筛选**　先把字符串映射为 int 长度，再交给 IntPredicate 按长度判断。

`IntPredicate` 接收基本类型 `int`，`IntUnaryOperator` 对整数进行一元变换；它们可减少某些装箱开销，但要结合具体场景。`UnaryOperator<T>` 的输入和输出是同一类型，`BinaryOperator<T>` 接收两个同类型参数并返回同类型结果。不要把 BinaryOperator 写成任意两个类型输入、任意第三种类型输出，那更接近 BiFunction 的一般模型。

## 自检与推演

分别用 Function 表达“字符串转整数”“整数乘二”，写出组合后的类型与结果。给非空检查和长度检查交换顺序，使用 `null` 解释差异。最后画出两次 `factory.get()` 的对象关系，确认你要的是新对象还是共享对象。

验证工厂是否共享列表时，可先保存两次 get 的结果，只往第一份里加一个元素，再检查第二份的大小。每次创建新列表得到 0，返回同一个初始空列表则得到 1。测试要点是两次调用间的状态是否互相影响。

## 延伸核对

参考菜鸟教程的 [函数式接口](https://www.runoob.com/java/java8-functional-interfaces.html)。

[Java 8 java.util.function](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html) · [Function 组合规则](https://docs.oracle.com/javase/8/docs/api/java/util/function/Function.html)
