# Map 接口与 HashMap

## 键、值和映射

**小案例 · 键与值**　一个门牌只能登记一个当前住户，但 1 号和 2 号都可以登记为“小林”。这样有两个不同的键，映射数量为 2，即使值完全相同。

**小案例 · put 覆盖**　把同一张桌的座位数改掉。

```java snippet
Map<String, Integer> seats = new HashMap<>();
seats.put("A", 2);
System.out.println(seats.put("A", 4) + " " + seats.size());
```

输出 `2 1`。第二次 put 返回旧值 2。新值为 4，键仍只有一个。（需导入 `java.util.*`）

**小案例 · get 查值**　用号码 8 一步找到衣服的颜色。

```java snippet
Map<Integer, String> coats = new HashMap<>();
coats.put(8, "蓝");
System.out.println(coats.get(8));
```

输出 `蓝`。8 是键，蓝是这个键对应的值。（需导入 `java.util.*`）

**回到册数**　扫描了 A17、B04、A17，一共三本书。用 Set 去重后可知有两种书号。现在顾客撤销最后一本 A17，收银机还得知道柜台上剩几本 A17。给每种书号配一个可以更新的数字，就能把这个问题算清楚。

`Map<K, V>` 记录从键到值的对应关系。本例用 `Map<String, Integer>`。键是不会重复出现的书号，值是该书号的册数。两个不同的书号完全可以各有一册。`Integer` 是整数对应的包装类，作为类型参数可以写在尖括号里。我们约定只保存正整数，卖完或撤销到零时移除这个键。

先看三个基本操作。`put("A17", 1)` 写入一对记录。再执行 `put("A17", 2)`，同一个键对应的值被替换。此时 `get("A17")` 读到 2，`size()` 仍是 1，因为只记录了一种书号。

## 先查旧值，再写新值

**小案例 · 缺省值**　查询尚未登记的票数。

```java snippet
Map<String, Integer> votes = new HashMap<>();
System.out.println(votes.getOrDefault("甲", 0) + " " + votes.size());
```

输出 `0 0`。找不到键就返回给定的默认值，表里没有写入记录。（需导入 `java.util.*`）

**小案例 · 读改写计数**　第一次加分时表中还没有组名。

```java snippet
Map<String, Integer> score = new HashMap<>();
score.put("甲", score.getOrDefault("甲", 0) + 2);
score.put("甲", score.get("甲") + 3);
System.out.println(score.get("甲"));
```

输出 `5`。缺省从零起步，再把 2 更新成 5，同一个键只保留最新的值。（需导入 `java.util.*`）

**回到扫码**　输入依次是 A17、B04、A17。每次读出这个书号已有的数量再加一。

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

**小案例 · 删除键**　茶单里只剩“乌龙”一项。

```java snippet
Map<String, Integer> teas = new HashMap<>();
teas.put("乌龙", 1);
System.out.println(teas.remove("乌龙") + " " + teas.size());
```

输出 `1 0`。remove 交回旧值，并把映射从表中取走。（需导入 `java.util.*`）

**小案例 · 缺键与 null**　把“到货日”登记为未知。

```java snippet
Map<String, String> info = new HashMap<>();
info.put("到货日", null);
System.out.println(info.get("到货日") + " " + info.containsKey("到货日"));
```

输出 `null true`。这个键存在，只是值为 null。单看 get 区分不了这两种情况。（需导入 `java.util.*`）

**小案例 · 零值与删除对照**　把余量写成零，键会消失吗？

```java snippet
Map<String, Integer> stock = new HashMap<>();
stock.put("茶", 0);
System.out.print(stock.containsKey("茶") + " ");
stock.remove("茶");
System.out.println(stock.containsKey("茶"));
```

输出 `true false`。值为零仍是一条记录，remove 才会删除这条映射。（需导入 `java.util.*`）

**回到撤单**　书号 A17 有 2 册，B04 有 1 册。只在表里保留正数。

对记录册数的 counts 撤销一次 A17，就写回 1。再撤销一次，使用 `counts.remove("A17")`。这样 `size()` 就等于还有货的书号种数。若保留一个值为 0 的键，这个等式就失效了。

HashMap 允许显式放入 `null`。本例能用 `old == null` 判断首次出现，靠的是册数只取正整数的约定。如果允许未知数量，就要用 `containsKey(code)` 区分没有记录和已登记但数量未知。

## 自检与推演

**只把第一行换成 B04，最后三行输出是什么？** B04、B04、A17 共两种书号，A17 一册，B04 两册，输出依次是 2、1、2。程序没有依赖 HashMap 的遍历顺序。

## 延伸核对

[菜鸟教程 · HashMap](https://www.runoob.com/java/java-hashmap.html) · [Map 的查询与更新](https://docs.oracle.com/javase/8/docs/api/java/util/Map.html)
