# Set 接口与 HashSet

## 基本原理

`Set` 是 Java 中表示不重复元素集合的接口。相等的元素只保留一份。`HashSet` 是常用实现，适合去重和判断成员是否存在。它不保证遍历顺序，也没有按下标读取的 `get(i)`。

## 初始化

导入 `java.util.Set` 和 `java.util.HashSet`。左边声明可放入字符串的集合，右边创建空集合。

```java
Set<String> set = new HashSet<>();
```

已有列表时，可以把它传给 `new HashSet<>(list)`，得到去重后的集合。需要保留首次加入的次序时可改用 `LinkedHashSet`。

## 常用操作

`add` 和 `remove` 返回集合是否发生变化，`contains` 只判断元素是否存在。按顺序执行下表。

| 调用 | 返回值 | 执行后的集合 |
| --- | --- | --- |
| `set.add("A")` | `true` | `[A]` |
| `set.add("A")` | `false` | `[A]` |
| `set.contains("A")` | `true` | `[A]` |
| `set.size()` | `1` | `[A]` |
| `set.remove("A")` | `true` | `[]` |
| `set.remove("A")` | `false` | `[]` |
| `set.isEmpty()` | `true` | `[]` |

`size()` 统计不同元素的个数，`clear()` 清空集合。判断是否首次出现，直接看 `add` 的返回值即可。

## 去重时怎样判等

向空的 HashSet 依次加入 `new String("A")` 和 `new String("A")`。两个对象的引用不同，第二次 add 仍会返回 false。HashSet 先用哈希码缩小查找范围，再判断是否为同一个对象或按 equals 相等。内容相等的字符串有相同的哈希码，反过来只靠哈希码相同还不够。

`"A"`、`"a"`、`" A "` 是三个不同的字符串。若业务要求忽略两端空格和英文大小写，插入和查询时都用同样的规则处理，例如 `s.trim().toLowerCase(java.util.Locale.ROOT)`。

## 延伸核对

[菜鸟教程 · HashSet](https://www.runoob.com/java/java-hashset.html) · [Set 的成员操作](https://docs.oracle.com/javase/8/docs/api/java/util/Set.html)
