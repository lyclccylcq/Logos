# Stream 的中间操作与终止操作

## 数据源与操作链

**小案例 · 数据源**　`java.util.stream.Stream.of("南", "北").count()` 产生两个元素并计数，得到 2。源头也可以是一份现成列表。

**小案例 · filter 筛选**　只让大于 2 的数通过。

```java snippet
long n = Stream.of(1, 3, 4).filter(x -> x > 2).count();
System.out.println(n);
```

输出 `2`。1 被排除，3 和 4 留下，原值没有被改写。（需导入 `java.util.stream.*`）

**小案例 · map 转换**　把每个数变成它的平方。

```java snippet
Stream.of(2, 3).map(x -> x * x).forEach(System.out::print);
```

输出 `49`。2 变成 4，3 变成 9，输出仍有两项。（需导入 `java.util.stream.*`）

**小案例 · 操作链**　让每个元素依次经过筛选和变换。

```java snippet
List<Integer> out = Stream.of(1, 2, 4)
    .filter(n -> n % 2 == 0)
    .map(n -> n + 1)
    .collect(Collectors.toList());
System.out.println(out);
```

输出 `[3, 5]`。1 被过滤掉，2 和 4 各加 1，collect 把结果装进新列表。（需导入 `java.util.*`、`java.util.stream.*`）

**回到按需读取**　给定 1 到 5，记录每次筛选与转换的输入，观察提前取得足够结果时会在哪里停下。

集合保存可访问的元素，Stream 描述如何从数据源产生结果。你可以把它想成逐个元素经过一组处理器：筛选、转换、去重、排序、归约。部分操作是有状态的，不能把所有流水线都理解成完全相同的逐元素无缓冲执行。

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class StreamLesson {
    public static void main(String[] args) {
        List<Integer> values = Arrays.asList(1, 2, 3, 4, 5);
        List<Integer> result = values.stream()
            .filter(n -> {
                System.out.println("filter " + n);
                return n % 2 == 0;
            })
            .map(n -> {
                System.out.println("map " + n);
                return n * 10;
            })
            .limit(1)
            .collect(Collectors.toList());
        System.out.println(result);
    }
}
```

顺序流在这个例子中输出 `filter 1`、`filter 2`、`map 2`，最后输出 `[20]`。并不是先筛选完五个数，再映射所有偶数。`limit(1)` 找到足够结果后可以短路。将 `limit` 移到 `filter` 前面，语义变为只考虑第一个原始元素，结果会不同。

## 惰性求值与一次消费

**小案例 · 惰性求值**　先保存操作链，稍后才请求第一个结果。

```java snippet
Stream<Integer> s = Stream.of(2, 4).filter(n -> {
    System.out.print(n); return true;
});
System.out.print("开始");
s.findFirst();
```

输出 `开始2`。filter 在终止操作开始后才执行。找到 2 即可停下，不能再拿同一个流跑第二次。（需导入 `java.util.stream.*`）

**小案例 · 一次消费**　`java.util.stream.Stream<Integer> s = java.util.stream.Stream.of(1);` 第一次调用 s.count() 得 1。再次调用 s.count() 会抛 IllegalStateException。重新取一个流才可以再次遍历。

**小案例 · limit 截断**　`java.util.stream.Stream.of(7, 8, 9).limit(2).count()` 得 2。limit 只允许前两个值继续向下游传递。

**小案例 · 操作先后**　输入 [1, 2, 4]。先 limit(1) 再筛偶数，留下空集。先筛偶数再 limit(1)，就能得到 2。截断的是当时走到该步骤的序列。

**回到计数日志**　输入 1 到 5，若只要首个偶数乘 10，读到 2 就能得到 20。把上限设为两个，则需要读到 4。

`filter`、`map` 等中间操作建立计算描述，`collect`、`count`、`forEach`、匹配等终止操作触发计算。流完成终止操作后，不能再把同一个流当作可重复读的集合。要重新计算，应从数据源建立新的流，或在需要时显式保存结果。

调试输出也要谨慎：Stream 实现可以在不影响结果的前提下省略一些计算，因此不能依赖中间操作中的副作用作为业务协议。打印每次筛选和映射的日志是教学观察，不是审计或消息发送方案。

### 示例 · limit 与 filter 的顺序

想象最后的收集器只需要一个结果。它向上游要一个值，map 要从 filter 取得一个通过的值。第一个 1 在 filter 被挡下，map 还没有收到东西，只好继续找。遇到 2 才能乘以 10。得到 20 后，limit 已经够数，可以停止。于是出现先打印两次 filter、再打印一次 map 的顺序。这里讨论的是例子中的顺序流，日志用来观察这次执行。

保持同一份输入，把限制移到不同位置。为了让排序真的改变结果，再用一次乱序输入。

| 从左到右的操作 | 输入 | 结果 |
| --- | --- | --- |
| 先取一个，再筛偶数、乘十 | 1、2、3、4、5 | 空列表 |
| 筛偶数、乘十、取一个 | 1、2、3、4、5 | [20] |
| 筛偶数、乘十、取一个 | 5、4、3、2、1 | [40] |
| 筛偶数、乘十、升序排序、取一个 | 5、4、3、2、1 | [20] |

最后一行看见 40 时不能立刻交出去，因为后面可能还有更小的数。一般的排序需要先收齐上游输出。若把 limit 移到排序之前，它只会给一个数排序。需求若是“第一条合格记录”，遇到 4 就足够。需求若是“最小的一条”，还可以直接用 `min` 逐项比较当前最小值，省去对所有结果排序的成本。

## map、flatMap 与排序

**小案例 · map 一对一**　输入两个单词“猫”和“小鸟”，各自调用 length，得到 [1, 2]。两项输入对应两项输出。

**小案例 · flatMap 展开**　把两组学生合成一个流。

```java snippet
long n = Stream.of(Arrays.asList("林"), Arrays.asList("柳", "陈"))
    .flatMap(List::stream).count();
System.out.println(n);
```

输出 `3`。每个子流的成员都进入结果，统计的是三个人。（需导入 `java.util.*`、`java.util.stream.*`）

**小案例 · distinct 去重**　`java.util.stream.Stream.of(3, 3, 2).distinct().count()` 得到 2。两个相等的 3 只保留一个。

**小案例 · sorted 排序**　`java.util.stream.Stream.of(3, 1, 2).sorted().forEach(System.out::print);` 在顺序流中打印 123，排序决定了输出顺序。

**小案例 · findFirst 首项**　`java.util.stream.Stream.of(7, 2).findFirst().get()` 得到 7。已知流非空且有顺序，返回的是排在最前面的那项。

**小案例 · findAny 任意项**　`java.util.stream.Stream.of(7, 2).findAny().get()` 可以得到 7，也允许得到 2。即使多次运行都看到 7，调用方也不能要求它总是第一个。

**小案例 · 展开后排序**　把袋子里的号码拿出来，再排大小。

```java snippet
Stream.of(Arrays.asList(3, 1), Arrays.asList(2))
    .flatMap(List::stream).sorted().forEach(System.out::print);
```

输出 `123`。flatMap 把两个子流接成一个数字流。单用 map 只会得到两个流，无法直接按三个号码排序。（需导入 `java.util.*`、`java.util.stream.*`）

**回到课程标签**　每门课对应一组标签，需要先把各组展开才能跨课程去重。

`map` 为每个元素产生一个结果；`flatMap` 把每个元素产生的流展开到同一层。课程对应多个标签时，`map` 会得到多个标签集合，`flatMap` 则得到标签序列。`distinct` 根据相等语义去重，`sorted` 要为有序输出保存或处理足够数据；它们与简单无状态映射的成本不同。

`findFirst` 与 `findAny` 的约束也不同，尤其在并行场景。是否有 encounter order 来自数据源和操作，不要认为所有 Set 或所有并行流都必然保持插入次序。

## 自检与推演

把例子中的 `limit(1)` 分别放在筛选前、映射后、排序后，写出每个结果和需要处理的元素范围。再构造两门课程的标签列表，用 `flatMap` 去重后收集。最后解释为何对一个已终止的流再次 `count()` 会失败。

两门课的标签列表分别是 `[Java, JVM]` 和 `[JVM, GC]`。用 `courses.stream().flatMap(List::stream).distinct().collect(Collectors.toList())`，其中 courses 的类型为 `List<List<String>>`。展开得到四个标签，按首次出现次序去重后剩 Java、JVM、GC。再统计时从 courses 创建新流，已经执行过终止操作的那条流不能倒回去重新消费。

## 延伸核对

参考菜鸟教程的 [Stream](https://www.runoob.com/java/java8-streams.html)。

[Java 8 Stream API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html) · [Stream 操作与流水线](https://docs.oracle.com/javase/8/docs/api/java/util/stream/package-summary.html)
