# Stream 收集与并行：归约契约比写法更重要

## 终止操作怎样把元素变成结果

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

并行计算可能把输入分成多段，分别计算再合并。为了使分组方式不改变期望结果，累积与合并规则必须满足相应契约。整数加法有自然单位元 `0`；减法不满足结合律，把串行减法直接改成并行归约可能改变结果。浮点加法的舍入还会使不同分组产生细微差异，数值任务需要明确容差。

把同一个可变 `ArrayList` 当成 reduce 的共享初始值，再在多个分支里原地添加，会破坏预期的独立累积方式。可变收集应使用合适的 collector，使每个需要独立容器的分支获得自己的容器，并按规则合并。

## 为什么 parallelStream 不自动让代码安全

外部集合、日志、数据库连接和网络调用都可能带副作用。并行 `forEach` 向普通列表写入会引入竞争；即使使用线程安全容器，也不保证 encounter order 或业务事务语义。并行流还需要拆分、调度、同步和合并，小任务可能因额外开销更慢。

Java 8 的 `Collectors.toList()` 不承诺具体列表类型和所有可变性细节。Java 16 引入的 `Stream.toList()` 也不能当作 Java 8 的可替代写法，其返回列表有不同的修改约束。阅读旧原文时，先区分版本，再分析机制。

## 自检与推演

对 `[10,3,2]` 用减法归约，比较两种括号分组的结果。设计按课程类别分组、取每组平均分的收集过程，明确空组、重复课程和空值规则。最后列出把串行流改成并行流前必须检查的共享状态。

## 延伸核对

[Java 8 Collector 契约](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collector.html) · [Collectors API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collectors.html)
