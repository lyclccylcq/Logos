# Stream 的中间操作与终止操作

## 基本原理

`Stream` 描述数据从来源到结果的处理步骤。中间操作返回新的流，通常等到终止操作才逐个处理元素。一次消费结束后需要从数据源重新创建流。

## 创建和执行

```java snippet
List<Integer> nums = Arrays.asList(1, 2, 3, 4);
List<Integer> result = nums.stream()
    .filter(n -> n % 2 == 0)
    .map(n -> n * 10)
    .collect(Collectors.toList());
System.out.println(result);
```

输出 `[20, 40]`。`stream()` 从列表创建流，`filter` 留下 2 和 4，`map` 乘以 10，`collect` 收集成列表。也能直接用 `Stream.of(1, 2, 3)` 创建流。（需导入 `java.util.*`、`java.util.stream.*`）

## 常用操作

| 类型 | 方法 | 作用 |
| --- | --- | --- |
| 中间 | `filter`、`map` | 按条件保留、逐个转换 |
| 中间 | `flatMap` | 将每个元素产生的流展开到同一层 |
| 中间 | `distinct`、`sorted`、`limit(n)` | 去重、排序、最多保留 n 项 |
| 终止 | `count()`、`collect` | 计数、收集结果 |
| 终止 | `findFirst()`、`anyMatch` | 找第一项、判断是否有匹配项 |

`findFirst()` 在空流上返回空的 `Optional`。`anyMatch` 一旦能确定结果就可以提前结束，不能依赖每个元素都经过判断来完成额外的写入。

## 先判断结果是否存在

`Optional` 可以装一个非空结果，也能表示这次没有找到。把 `findFirst()` 的结果接上 `.orElse(0)` 可以在本课的整数例子中给出备用值。若 0 本身也可能是真实结果，需要区分两者时就先判断是否存在。

## 延伸核对

参考菜鸟教程的 [Stream](https://www.runoob.com/java/java8-streams.html)。

[Java 8 Stream API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html) · [Stream 操作与流水线](https://docs.oracle.com/javase/8/docs/api/java/util/stream/package-summary.html)
