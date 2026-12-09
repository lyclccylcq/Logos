# Lambda、函数式接口与 Stream 为什么能连起来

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

如果使用 Java 8，可把末尾换为 `.collect(Collectors.toList())`。方法是否可用、返回集合是否可修改，都应按具体 API 版本核对，不能把所有 Stream 写法都当成 Java 8 原生支持。

## 一条流水线如何执行

Stream 描述从数据源到结果的计算过程，通常不保存另一份全部数据。`filter` 和 `map` 是中间操作，终止操作触发遍历。上例可以理解为：读 `1`，筛掉；读 `2`，保留并得到 `4`；读 `3`，筛掉；读 `4`，得到 `8`。不要把每一步都想成先创建一个完整中间列表。终止后的流也不能随意重新使用。

`map` 改变单个元素的表示；`flatMap` 把每个元素产生的多个结果展开。例如一篇文章对应多个标签时，`map` 产生“标签列表的流”，`flatMap` 产生“标签的流”。理解输入与输出类型，比背方法名称更直接。

## 为什么尽量避免隐藏的副作用

Lambda 可以读取外部的有效 final 局部变量；限制变量重新赋值，并不使被引用对象自动不可变。在 `parallelStream` 中向同一个普通 `ArrayList` 追加元素，可能产生竞争。并行计算还涉及拆分、线程调度和合并成本，并不总比串行快。优先让中间操作描述纯转换，用合适的归约或收集器合并结果。

`Optional<T>` 表达“可能有值”，帮助调用方显式处理缺失；它不替代全部空值规则，也不应该只拿来包装后马上 `get()`。例如 `findFirst().orElse(defaultValue)` 明确了找不到时的处理方式，`orElseGet` 则可以按需计算替代值。

## 自检与推演

在流水线中增加输出语句，观察终止操作前后发生了什么。把 `filter` 与 `map` 交换，结果是否相同，转换次数是否相同？写下每一步元素的类型。最后比较 `orElse(expensive())` 与 `orElseGet(() -> expensive())` 的计算时机。

## 延伸核对

[dev.java：Lambda](https://dev.java/learn/lambdas/) · [Stream API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Stream.html)
