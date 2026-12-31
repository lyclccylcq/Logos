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

## 筛选没有删行，原来的字怎么变了

运行 notes-java 的 Values.java，先读最后两行。原列表中有两个可变的 StringBuilder，内容为 x、y。filter 只让 x 通过，forEach 随后直接给这个对象追加感叹号。原列表仍含两个元素，显示却成了 [x!, y]。列表成员没有减少，同一个对象的内容已经变了。

若需要保留原数据，可让 map 产生新字符串再收集。不要在处理普通列表的流时增删来源中的元素，也不要依赖中间操作中的打印或计数一定发生。已经消费的流不再重用。练习中再次 count 被当前 JDK 检出并打印 consumed，要重算就从来源新建流。

## 观察流的来源

把两行材料分别记为 [甲, 乙] 和 [丙]。map 每行得到一个流时，外层仍有两项。flatMap 再把它们接成一个流，按原顺序可得到甲、乙、丙。若只想取一项，可在最后匹配或限制个数。持续生成的流用 limit 等条件限定工作范围。

集合与数组可以直接生成内存流。Files.list 打开的目录流还占用外部资源，应在 try-with-resources 中消费和关闭，即使只取第一项也要关闭。遇到示例中的外部不可变集合类，先核对依赖。普通入门也可以从 Arrays.asList 和 Stream.of 开始。

[流的使用范围](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html) · [流与副作用](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html) · [目录流](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html#list(java.nio.file.Path))

## 延伸核对

参考菜鸟教程的 [Stream](https://www.runoob.com/java/java8-streams.html)。

[Java 8 Stream API](https://docs.oracle.com/javase/8/docs/api/java/util/stream/Stream.html) · [Stream 操作与流水线](https://docs.oracle.com/javase/8/docs/api/java/util/stream/package-summary.html)
