# Stream 收集与归约

## 基本原理

收集和归约是两种把流中的元素合成最终结果的操作。`collect` 按收集器的规则建立结果容器、加入元素并合并部分结果。`reduce` 用同一种运算把多个元素逐步合成一个值。两者都会消费流。

## 收集元素

```java snippet
List<String> words = Arrays.asList("A", "BB", "A");
Map<Integer, Long> counts = words.stream()
    .collect(Collectors.groupingBy(String::length, Collectors.counting()));
System.out.println(counts.get(1) + " " + counts.get(2));
```

输出 `2 1`。`groupingBy` 用长度作为键，`counting()` 统计每组个数并返回 `Long`。（需导入 `java.util.*`、`java.util.stream.*`）

## 常用收集器与归约

- `Collectors.toList()` 收集为列表，`toSet()` 去重，`joining(",")` 用逗号连接字符串。
- `Collectors.toMap(s -> s, String::length)` 用字符串作为键，出现重复键会抛出异常。需要保留第一个值时，加上第三个参数 `(a, b) -> a`。
- `Stream.of(2, 3, 4).reduce(0, Integer::sum)` 返回 9。初始值 0 是加法的单位元，和任意数相加都不改变该数。没有初始值的 `reduce(Integer::sum)` 返回 `Optional`，可以表示空流。

并行归约会先分组再合并。操作要满足结合律，初始值要是单位元。减法换一种分组可能改变结果，因此不适合直接这样并行归约。

## 让重复键和分组方式分别出错

再建一条流，先拿长度做键，看看两个长度相同的词会留下哪个。

```java snippet
Map<Integer, String> first = Stream.of("A", "BB", "C")
    .collect(Collectors.toMap(String::length, s -> s, (oldValue, newValue) -> oldValue));
System.out.println(first.get(1) + " " + first.get(2));
```

输出 `A BB`。长度 1 先遇到 A，后遇到 C，第三个参数接到旧值 A 和新值 C，返回 A。把箭头右边改成 newValue 再运行，应看到 C BB。若删去整个第三个参数和它前面的逗号，流里仍有两个相同的键，收集时会抛出 IllegalStateException。（需导入 `java.util.*`、`java.util.stream.*`）

再单独检查归约。在纸上写 8、3、2。加法两种分组都是 13。减法先算 (8 − 3) − 2 得 3，换成 8 − (3 − 2) 得 7。并行时局部结果需要合并，不能随意将后一种计算拆组。即使使用加法，初始值若写 1，两组各加一次就会多算。先检查结合律，再检查单位元。

## 延伸核对

参考菜鸟教程的 [Stream 收集示例](https://www.runoob.com/java/java8-streams.html)。

[Java 8 Collector 契约](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collector.html) · [Collectors API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Collectors.html)
