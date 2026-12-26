# Set 接口与 HashSet

## 成员与重复元素

**小案例 · 重复判定**　把两个各自新建、文字都是“东”的字符串放进 HashSet，最终只有一项。字符串按内容判等，两次 new 并不会自动产生两个集合成员。

**小案例 · contains 查询**　查一个没有登记过的号码。

```java snippet
Set<Integer> ids = new HashSet<>();
System.out.println(ids.contains(2) + " " + ids.size());
```

输出 `false 0`。contains 只查询成员，没有顺便添加 2。（需导入 `java.util.*`）

**小案例 · 签到去重**　同一工号刷了两次，名单里有几人？

```java snippet
Set<Integer> ids = new HashSet<>();
ids.add(7); ids.add(7);
System.out.println(ids.size() + " " + ids.contains(7));
```

输出 `1 true`。集合只保留一个 7，contains 可以查出它已经存在。（需导入 `java.util.*`）

**回到书签发放**　书店给买过指定书目的顾客发一张书签，同一书号买了两册也只发一张。小票依然是 A17、B04、A17。发放前要问的是“这个书号以前出现过吗”。保留三行原始小票，另外用一个容器记住已出现的书号，就不用每次都从第一行重新查。

`Set` 表达一组不重复的元素。这里创建一个 `HashSet<String>`，用书号字符串的内容判断两次扫码是否代表同一种书。`add(code)` 同时做一次尝试和一次报告。集合中原来没有这个书号，就加入并返回 `true`。已经有了，集合保持原样，返回 `false`。

判断资格只看是否出现过。比如先扫描 B04 再扫描 A17，最终拥有的两个书号相同。HashSet 没有承诺按扫码顺序列出它们，也没有按下标取第三项的操作。

## 用 add 的返回值决定是否发放

**小案例 · add 返回值**　第一次登记和第二次登记怎样区分？

```java snippet
Set<String> seen = new HashSet<>();
System.out.println(seen.add("甲") + " " + seen.add("甲"));
```

输出 `true false`。add 的结果说明这一次是否真的增加了成员。（需导入 `java.util.*`）

**回到扫码**　小票上 A17、B04、A17 依次出现，同一个书号只发一张书签。

将代码保存为 `Bookmarks.java`。运行 `javac Bookmarks.java` 和 `java Bookmarks`，先看循环里打印了几行，再数一数其中有几个 true。

```java
import java.util.HashSet;
import java.util.Set;

public class Bookmarks {
    public static void main(String[] args) {
        String[] scans = {"A17", "B04", "A17"};
        Set<String> seen = new HashSet<>();
        for (String code : scans) {
            boolean first = seen.add(code);
            System.out.println(code + " " + first);
        }
        System.out.println(seen.size());
        System.out.println(seen.contains("C09"));
    }
}
```

| 当前输入 | 加入前是否存在 | 打印 | 加入后有几种 |
| --- | --- | --- | ---: |
| A17 | 否 | A17 true | 1 |
| B04 | 否 | B04 true | 2 |
| A17 | 是 | A17 false | 2 |

最后两行分别是 `2` 和 `false`。`contains` 只询问成员是否存在，不会把没找到的 C09 加进去。表格能按扫码次序排列，是因为循环读的是输入数组。直接遍历 seen 得到的是两种书号，无法再现三次扫码。

## 先定清楚什么算同一种

**小案例 · 统一输入格式**　`"101".equals("101 ")` 得到 false，先分别 trim 再比较才是 true。录入之前先约定两端空格是否有意义，集合才知道哪些输入应该合并。

**小案例 · 选择去重依据**　两本书都叫“山”，书号分别是 7、9。用书名登记只得到一个成员，用书号登记则有两个。若两种版本都要发放，应该按书号登记。

**回到书号**　规定书号两端的普通空格是录入误差。

假如输入换成 `"A17"` 和 `"A17 "`，第二个书号末尾有个空格，两个字符串内容不同。如果业务规定书号两端不允许空格，就在加入前统一调用 `code.trim()`。若用书名代替书号，同名的不同版本又会合并。选什么值放进集合，会直接改变发放数量。

## 自检与推演

**顾客撤销最后一本 A17，可以直接执行 `seen.remove("A17")` 吗？** 原小票还保留第一本 A17。Set 中只有一份存在记录，删掉就会误判。可以从剩下的小票重建集合，也可以把每种书的册数一起记下来。下一节用 Map 保存这个数字。

## 延伸核对

[菜鸟教程 · HashSet](https://www.runoob.com/java/java-hashset.html) · [Set 的成员操作](https://docs.oracle.com/javase/8/docs/api/java/util/Set.html)
