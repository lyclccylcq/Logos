# Map 接口与 HashMap

扫描了 A17、B04、A17，一共三本书。上节用 Set 知道有两种书号。现在顾客撤销最后一本 A17，收银机还得知道柜台上剩几本 A17。给每种书号配一个可以更新的数字，就能把这个问题算清楚。

## 键、值和映射

`Map<K, V>` 记录从键到值的对应关系。本例用 `Map<String, Integer>`。键是不会重复出现的书号，值是该书号的册数。两个不同的书号完全可以各有一册。`Integer` 是整数对应的包装类，作为类型参数可以写在尖括号里。我们约定只保存正整数，卖完或撤销到零时移除这个键。

先看三个基本操作。`put("A17", 1)` 写入一对记录。再执行 `put("A17", 2)`，同一个键对应的值被替换。此时 `get("A17")` 读到 2，`size()` 仍是 1，因为只记录了一种书号。

## 先查旧值，再写新值

保存为 `Copies.java`，运行 `javac Copies.java` 和 `java Copies`。把循环中的每一步对照下面的表格。这里使用 HashMap 来实现 Map，整个程序只按书号查询。

```java
import java.util.HashMap;
import java.util.Map;

public class Copies {
    public static void main(String[] args) {
        String[] scans = {"A17", "B04", "A17"};
        Map<String, Integer> counts = new HashMap<>();
        for (String code : scans) {
            Integer old = counts.get(code);
            if (old == null) {
                counts.put(code, 1);
            } else {
                counts.put(code, old + 1);
            }
        }
        System.out.println(counts.size());
        System.out.println(counts.get("A17"));
        System.out.println(counts.get("B04"));
    }
}
```

| 读到的键 | get 返回 | put 写入 | 目前保存的对应关系 |
| --- | --- | ---: | --- |
| A17 | null | 1 | A17 → 1 |
| B04 | null | 1 | A17 → 1，B04 → 1 |
| A17 | 1 | 2 | A17 → 2，B04 → 1 |

程序依次打印 `2`、`2`、`1`。前两个 2 的含义不同。第一个数键的个数，第二个只读 A17 的册数。第一次查找拿到 `null` 时，直接做 `old + 1` 会试图把空引用变成整数，导致异常，所以要先分支。

## 什么时候要删除键

从表格最后一行开始撤销一次 A17，就写回 1。再撤销一次，使用 `counts.remove("A17")`。这样 `size()` 就等于还有货的书号种数。若保留一个值为 0 的键，这个等式就失效了。

HashMap 允许显式放入 `null`。本例能用 `old == null` 判断首次出现，靠的是开头约定。如果允许未知数量，就要用 `containsKey(code)` 区分没有记录和已登记但数量未知。

## 自检与推演

**只把第一行换成 B04，最后三行输出是什么？** B04、B04、A17 共两种书号，A17 一册，B04 两册，输出依次是 2、1、2。程序没有依赖 HashMap 的遍历顺序。

## 延伸核对

[菜鸟教程 · HashMap](https://www.runoob.com/java/java-hashmap.html) · [Map 的查询与更新](https://docs.oracle.com/javase/8/docs/api/java/util/Map.html)
