# List 接口与 ArrayList

## 基本原理

列表是一组按位置排列、允许重复的元素。Java 用 `List` 接口规定列表的读写操作。第一个元素的下标是 0，最后一个是 `size() - 1`。`ArrayList` 用可以扩容的数组保存这些元素。

## 初始化

导入 `java.util.List` 和 `java.util.ArrayList`，用 `new` 创建一个空的字符串列表。

```java
List<String> list = new ArrayList<>();
```

`List<String>` 规定可用的操作和元素类型，`ArrayList` 是具体实现。`new ArrayList<>(10)` 只预留容量，初始元素个数仍为 0。

## 常用操作

按顺序执行。`add` 添加元素，`get` 读取元素，`set` 替换已有元素并返回旧值。

| 调用 | 返回值 | 执行后的列表 |
| --- | --- | --- |
| `list.add("A")` | `true` | `[A]` |
| `list.add("A")` | `true` | `[A, A]` |
| `list.add(1, "B")` | 无 | `[A, B, A]` |
| `list.get(1)` | `B` | `[A, B, A]` |
| `list.set(1, "C")` | `B` | `[A, C, A]` |
| `list.size()` | `3` | `[A, C, A]` |
| `list.remove("A")` | `true` | `[C, A]` |
| `list.remove(0)` | `C` | `[A]` |
| `list.contains("C")` | `false` | `[A]` |
| `list.clear()` | 无 | `[]` |
| `list.isEmpty()` | `true` | `[]` |

`get(i)` 和 `set(i, value)` 要求下标已经存在。`add(i, value)` 会把原位置及后面的元素右移一格，允许在 `i == size()` 时追加。

## remove 的两种用法

`remove(int)` 按下标删除并返回被删的元素。`remove(Object)` 删除第一个相等的元素，返回是否删到。对 `List<Integer>` 调用 `remove(1)` 会删第二项，要删数值 1 应写 `remove(Integer.valueOf(1))`。

## 延伸核对

[菜鸟教程 · ArrayList](https://www.runoob.com/java/java-arraylist.html) · [List 的两种 remove 方法](https://docs.oracle.com/javase/8/docs/api/java/util/List.html)
