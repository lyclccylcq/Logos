# Stream 的执行过程：源、中间操作、终止与短路

## Stream 表达计算，不是另一份集合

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

`filter`、`map` 等中间操作建立计算描述，`collect`、`count`、`forEach`、匹配等终止操作触发计算。流完成终止操作后，不能再把同一个流当作可重复读的集合。要重新计算，应从数据源建立新的流，或在需要时显式保存结果。

调试输出也要谨慎：Stream 实现可以在不影响结果的前提下省略一些计算，因此不能依赖中间操作中的副作用作为业务协议。上面的日志是教学观察，不是审计或消息发送方案。

## map、flatMap 与排序

`map` 为每个元素产生一个结果；`flatMap` 把每个元素产生的流展开到同一层。课程对应多个标签时，`map` 会得到多个标签集合，`flatMap` 则得到标签序列。`distinct` 根据相等语义去重，`sorted` 要为有序输出保存或处理足够数据；它们与简单无状态映射的成本不同。

`findFirst` 与 `findAny` 的约束也不同，尤其在并行场景。是否有 encounter order 来自数据源和操作，不要认为所有 Set 或所有并行流都必然保持插入次序。

## 自检与推演

把例子中的 `limit(1)` 分别放在筛选前、映射后、排序后，写出每个结果和需要处理的元素范围。再构造两门课程的标签列表，用 `flatMap` 去重后收集。最后解释为何对一个已终止的流再次 `count()` 会失败。

## 延伸核对

[Java 8 Stream API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html) · [Stream 操作与流水线](https://docs.oracle.com/javase/8/docs/api/java/util/stream/package-summary.html)
