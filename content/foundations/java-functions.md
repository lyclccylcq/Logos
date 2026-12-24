# Lambda、函数式接口与 Stream 为什么能连起来

签到活动要给偶数编号的报名者发双倍积分。我们已经会遍历列表，现在先把需求拆开。有人负责挨个取编号，有人负责判断是否合格，有人负责算积分。下次活动换成“编号大于 2”，我们希望只改判断这一处。

```java
import java.util.*;
import java.util.function.Predicate;

public class Award {
    static List<Integer> award(List<Integer> ids, Predicate<Integer> rule) {
        List<Integer> points = new ArrayList<>();
        for (int id : ids) {
            if (rule.test(id)) points.add(id * 2);
        }
        return points;
    }
    public static void main(String[] args) {
        List<Integer> ids = Arrays.asList(1, 2, 3, 4);
        System.out.println(award(ids, n -> n % 2 == 0));
    }
}
```

把上例保存为 `Award.java`，运行 `javac Award.java` 和 `java Award`，输出 `[4, 8]`。这里使用 `java.util` 的列表类型和 `java.util.function.Predicate`。箭头左边的 n 是将来传进来的一个编号，右边计算除以 2 的余数是不是 0。调用 award 时传入的是一条可以多次使用的规则。循环遇到 1 时才第一次调用 `test(1)`，返回 false，遇到 2 返回 true，才记录 4 分。把实参换成 `n -> n > 2`，同一段循环会留下 6 和 8。

进一步看，连“取下一个编号”和“把结果加进列表”都能交给库。下面对照刚才的循环，找一找 if 的条件和乘法分别搬到了哪一行。

## 先把行为作为参数

给一组数字筛选偶数时，循环流程可以复用，变化的是判断规则。函数式接口只有一个抽象方法，用一个类型表示可传入的行为；Lambda 用更简洁的语法提供实现。`Predicate<T>` 接收一个值并返回真假，`Function<T,R>` 转换值，`Consumer<T>` 执行消费操作。

```java
List<Integer> numbers = List.of(1, 2, 3, 4);
Predicate<Integer> even = n -> n % 2 == 0;
List<Integer> doubled = numbers.stream()
    .filter(even)
    .map(n -> n * 2)
    .toList(); // [4, 8]；toList() 需要 Java 16+
```

如果使用 Java 8，先把 `List.of(1, 2, 3, 4)` 换成 `Arrays.asList(1, 2, 3, 4)`，再把末尾换为 `.collect(Collectors.toList())`。方法是否可用、返回集合是否可修改，都应按具体 API 版本核对，不能把所有 Stream 写法都当成 Java 8 原生支持。

## 一条流水线如何执行

Stream 描述从数据源到结果的计算过程，通常不保存另一份全部数据。`filter` 和 `map` 是中间操作，终止操作触发遍历。上例可以理解为：读 `1`，筛掉；读 `2`，保留并得到 `4`；读 `3`，筛掉；读 `4`，得到 `8`。不要把每一步都想成先创建一个完整中间列表。终止后的流也不能随意重新使用。

`map` 改变单个元素的表示；`flatMap` 把每个元素产生的多个结果展开。例如一篇文章对应多个标签时，`map` 产生“标签列表的流”，`flatMap` 产生“标签的流”。理解输入与输出类型，比背方法名称更直接。

## 为什么尽量避免隐藏的副作用

Lambda 可以读取外部的有效 final 局部变量；限制变量重新赋值，并不使被引用对象自动不可变。在 `parallelStream` 中向同一个普通 `ArrayList` 追加元素，可能产生竞争。并行计算还涉及拆分、线程调度和合并成本，并不总比串行快。优先让中间操作描述纯转换，用合适的归约或收集器合并结果。

`Optional<T>` 表达“可能有值”，帮助调用方显式处理缺失；它不替代全部空值规则，也不应该只拿来包装后马上 `get()`。例如 `findFirst().orElse(defaultValue)` 明确了找不到时的处理方式，`orElseGet` 则可以按需计算替代值。

## 自检与推演

在流水线中增加输出语句，观察终止操作前后发生了什么。把 `filter` 与 `map` 交换，结果是否相同，转换次数是否相同？写下每一步元素的类型。最后比较 `orElse(expensive())` 与 `orElseGet(() -> expensive())` 的计算时机。

**核对顺序。** 先判断只有 2、4 通过，乘法做两次。先乘则四个数都变成偶数，结果变为 `[2, 4, 6, 8]`。前者筛的是报名编号，后者筛的是已算好的积分。两步输入输出都能是整数，编译器无法替你决定业务含义。对于已存在的值，`orElse` 的实参仍要先算出来才能调用方法，`orElseGet` 接收的函数体则无需执行。

## 延伸核对

参考菜鸟教程的 [Lambda 表达式](https://www.runoob.com/java/java8-lambda-expressions.html) 与 [Java 8 Stream](https://www.runoob.com/java/java8-streams.html)。

[dev.java：Lambda](https://dev.java/learn/lambdas/) · [Stream API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Stream.html)
