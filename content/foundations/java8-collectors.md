# Stream 收集与归约

## 终止操作与结果类型

**小案例 · reduce 归约**　`java.util.stream.Stream.of(2, 5).reduce(0, Integer::sum)` 先用 0 加 2，再加 5，交回整数 7。

**小案例 · collect 收集**　保留每一项。

```java snippet
List<String> names = Stream.of("甲", "乙").collect(Collectors.toList());
System.out.println(names.size());
```

输出 `2`。收集器把元素加进结果容器，调用者还能读取每个名字。（需导入 `java.util.*`、`java.util.stream.*`）

**小案例 · groupingBy 分组**　按长度把名字分堆。

```java snippet
Map<Integer, List<String>> m = Stream.of("甲", "乙", "小林")
    .collect(Collectors.groupingBy(String::length));
System.out.println(m.get(1));
```

输出 `[甲, 乙]`。长度为 1 的两个名字进入同一组。（需导入 `java.util.*`、`java.util.stream.*`）

**小案例 · counting 计数**　`java.util.stream.Stream.of("甲", "甲").collect(java.util.stream.Collectors.counting())` 得到 2，重复的两次出现都会计入。

**小案例 · toMap 重复键**　两笔同名商品怎样合并？

```java snippet
Map<String, Integer> qty = Stream.of("茶", "茶")
    .collect(Collectors.toMap(s -> s, s -> 1, Integer::sum));
System.out.println(qty.get("茶"));
```

输出 `2`。第三个参数给出同键冲突时的合并规则。没有合并规则的两参数写法遇到重复键会抛异常。（需导入 `java.util.*`、`java.util.stream.*`）

**小案例 · 结果类型对照**　只要总和还是保留每一项？

```java snippet
int total = Stream.of(2, 3).reduce(0, Integer::sum);
List<Integer> list = Stream.of(2, 3).collect(Collectors.toList());
System.out.println(total + " " + list);
```

输出 `5 [2, 3]`。reduce 把两项合成一个数，collect 在这里把两项装进一个列表。（需导入 `java.util.*`、`java.util.stream.*`）

**回到单词统计**　java、jvm、java 可以按词计数，也可以把长度 4、3、4 合成总长 11。

归约把多个元素合并为一个结果。`reduce` 常用于不可变值的聚合，`collect` 支持可变结果容器的创建、累积与合并。选择哪个接口前，先明确空输入结果、合并规则、重复键和顺序，而不是只看哪一行更短。

```java
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

public class CollectLesson {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("java", "jvm", "java");
        Map<String, Long> counts = words.stream().collect(
            Collectors.groupingBy(Function.identity(), Collectors.counting()));
        System.out.println(counts.get("java")); // 2
        int total = words.stream().mapToInt(String::length).sum();
        System.out.println(total); // 11
        Map<String, Integer> lengths = words.stream().collect(
            Collectors.toMap(Function.identity(), String::length,
                (left, right) -> left));
        System.out.println(lengths.size()); // 2
    }
}
```

这里 `groupingBy` 先按字符串分组，`counting` 统计每组数量。`toMap` 的合并函数明确重复键如何处理；若省略合并规则且遇到重复键，会抛异常。不能仅因为使用 HashMap 就假定重复键一定静默覆盖。

## reduce 的结合律与单位元

**小案例 · 结合律**　`(2 × 3) × 4` 与 `2 × (3 × 4)` 都得 24。因此分段相乘后再合并，不受这里的分组方式影响。

**小案例 · 单位元**　算乘积从 1 开始，`1 × 7` 仍是 7。若每一段从 0 开始，乘积都会变成 0，合并再多次也补不回 7。

**小案例 · 归约条件对照**　加法满足 `(2 + 3) + 4 = 2 + (3 + 4) = 9`，补一个 0 结果也不变。减法却有 `(8 - 3) - 1 = 4` 和 `8 - (3 - 1) = 6`。任意拆组再合并会改变减法结果。

**小案例 · 平均值合并**　一组只有 10，另一组有 4、4。合并总分和人数得到 18/3=6。直接平均两个组均值却会得到 7，因为两组人数不同。

**回到分组统计**　把单词总长度分段相加，每段从 0 开始。若各段大小不同，合并平均值还要带上数量。

并行计算可能把输入分成多段，分别计算再合并。为了使分组方式不改变期望结果，累积与合并规则必须满足相应契约。整数加法有自然单位元 `0`；减法不满足结合律，把串行减法直接改成并行归约可能改变结果。浮点加法的舍入还会使不同分组产生细微差异，数值任务需要明确容差。

把同一个可变 `ArrayList` 当成 reduce 的共享初始值，再在多个分支里原地添加，会破坏预期的独立累积方式。可变收集应使用合适的 collector，使每个需要独立容器的分支获得自己的容器，并按规则合并。

### 示例 · 合并两组平均分

要算 Java 课所有有效作答的平均分。三次记录是 60、80、100。顺序相加再除以三，答案为 80。让两个分支独立处理，左边只收到 60，右边收到 80 和 100。左边平均 60，右边平均 90。把这两个结果再平均，得到 75。哪一步丢掉了信息？

问题出在中间结果。只剩下平均分，合并时看不出右边代表两次作答，等权相加就把左边那一次的影响放大了。试着给每个分支一张双栏表，直到最后才做除法。

| 分支 | 总分 | 有效次数 |
| --- | ---: | ---: |
| 左 | 60 | 1 |
| 右 | 180 | 2 |
| 合并 | 240 | 3 |

创建容器时两列从 0 开始，读到一条记录就把分数和次数分别累加，两个分支相遇时按列相加，收尾时才返回 240/3。这正好对应 Collector 的创建、累积、合并、收尾。把输入划成 [60,80] 和 [100] 再算一次，两列仍是 240 和 3。按类别分组时，每个类别各维护这样一份统计，Java 8 也提供了 `Collectors.averagingInt` 来处理整数平均值。

约定不同作答都计入，重复上报的同一作答先按记录编号去重，缺分不当作零分。若某类别没有任何作答，就没有该分组，需要另从课程目录补出“暂无成绩”。直接在空流上调用 averagingInt 会得到 0.0，单靠这个数无法区分没有作答和考了零分。

## 并行流与共享状态

**小案例 · 共享写入**　两个线程都读到外部计数器为 0，随后各写回 1。处理了两个元素，最后却只记下 1。并行遍历时不能假定更新外部变量天然安全。

**小案例 · 并行收集**　两位店员分别记下 1、2 和 3、4，再按顺序合并。

```java snippet
List<Integer> out = Stream.of(1, 2, 3, 4).parallel()
    .collect(Collectors.toList());
System.out.println(out);
```

输出 `[1, 2, 3, 4]`。收集器管理分段结果与合并，避免多个任务同时对外部普通列表执行 add。（需导入 `java.util.*`、`java.util.stream.*`）

**小案例 · 结果顺序**　有序来源 [A, B] 并行调用 forEach 时，B 可能先打印。若用 forEachOrdered，输出动作按原顺序先 A 后 B，即使计算先后不同。

**小案例 · 集合版本差异**　Java 8 可以用 Collectors.toList()，但契约不保证可修改。Java 16 起的 Stream.toList() 明确返回不可修改列表，向它 add 会抛异常。

**回到单词统计**　并行统计 java、jvm、java 时，两个分段可能都有 java。合并时要把它们的次数相加。

外部集合、日志、数据库连接和网络调用都可能带副作用。并行 `forEach` 向普通列表写入会引入竞争；即使使用线程安全容器，也不保证 encounter order 或业务事务语义。并行流还需要拆分、调度、同步和合并，小任务可能因额外开销更慢。

Java 8 的 `Collectors.toList()` 不承诺具体列表类型和所有可变性细节。Java 16 引入的 `Stream.toList()` 也不能当作 Java 8 的可替代写法，其返回列表有不同的修改约束。阅读旧原文时，先区分版本，再分析机制。

## 自检与推演

对 `[10,3,2]` 用减法归约，比较两种括号分组的结果。设计按课程类别分组、取每组平均分的收集过程，明确空组、重复课程和空值规则。最后列出把串行流改成并行流前必须检查的共享状态。

`(10 − 3) − 2 = 5`，而 `10 − (3 − 2) = 9`。即使每个分支只在自己的线程里安全计算，改变分组也已改变结果。合并规则和共享状态要分开检查。

## 延伸核对

参考菜鸟教程的 [Stream 收集示例](https://www.runoob.com/java/java8-streams.html)。

[Java 8 Collector 契约](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collector.html) · [Collectors API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collectors.html)
