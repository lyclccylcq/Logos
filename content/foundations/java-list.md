# List 接口与 ArrayList

## 下标与元素个数

**小案例 · size 计数**　读入两次相同的名字。

```java snippet
List<String> guests = Arrays.asList("小林", "小林");
System.out.println(guests.size());
```

输出 `2`。size 数的是元素个数，重复出现的同一个名字也占两个位置。（需导入 `java.util.*`）

**小案例 · isEmpty 判空**　从空列表开始。

```java snippet
List<String> tags = new ArrayList<>();
System.out.println(tags.isEmpty());
```

输出 `true`。元素数为 0，此时还不能取下标 0。（需导入 `java.util.*`）

**小案例 · get 定位**　在导入 java.util.Arrays 后，`Arrays.asList("甲", "乙").get(1)` 得到“乙”。取值不会把乙从列表移除。

**小案例 · 末项下标**　路线有三站，末站的下标是多少？

```java snippet
List<String> stops = Arrays.asList("东", "南", "北");
System.out.println(stops.get(stops.size() - 1));
```

输出 `北`。size 是站数 3，最后一个位置是 2。（需导入 `java.util.*`）

**回到小票**　小票上有三条记录 `[A17, B04, A17]`。顾客只想退掉最后扫码的那一本。若告诉收银机“删掉 A17”，它能分清是第一本还是第三本吗？这正是列表中位置和元素值的区别。

`List` 给每个元素一个从 0 开始的位置，允许同一个值出现在不同位置。常用实现 `ArrayList` 支持按位置读取、替换、插入和删除。先把小票展开，再看操作。

| 下标 | 0 | 1 | 2 |
| --- | --- | --- | --- |
| 书号 | A17 | B04 | A17 |

`get(2)` 读第三项，不会取走它。`size()` 返回 3，末项下标是 `size() - 1`。空列表没有末项，所以在处理撤销请求前要先问 `isEmpty()`。

## 删除位置和删除值

**小案例 · remove 按位置**　删除第二位候车人。

```java snippet
List<String> line = new ArrayList<>(Arrays.asList("甲", "乙"));
String left = line.remove(1);
System.out.println(left + " " + line);
```

输出 `乙 [甲]`。参数是整数下标，方法交回离开的元素。（需导入 `java.util.*`）

**小案例 · remove 按值**　从两支红笔中拿走一支。

```java snippet
List<String> pens = new ArrayList<>(Arrays.asList("红", "蓝", "红"));
boolean found = pens.remove("红");
System.out.println(found + " " + pens);
```

输出 `true [蓝, 红]`。传对象时只删除第一个匹配项，返回是否删到。（需导入 `java.util.*`）

**小案例 · 删除方式对照**　车上有两位小林，要让最后一位下车。

```java snippet
List<String> a = new ArrayList<>(Arrays.asList("小林", "小陈", "小林"));
List<String> b = new ArrayList<>(a);
a.remove(2);
b.remove("小林");
System.out.println(a + " " + b);
```

输出 `[小林, 小陈] [小陈, 小林]`。下标 2 指向末位。传名字则从头查找，删掉第一个匹配项。（需导入 `java.util.*`）

**回到退书**　小票依次为 A17、B04、A17，顾客要退最后一本。把两种删除方法分别用在原单的副本上。

保存为 `ReceiptList.java`，用 `javac ReceiptList.java` 编译，再运行 `java ReceiptList`。两个列表从相同的三次扫码开始，先预测哪一行会以 B04 开头。

```java
import java.util.ArrayList;
import java.util.List;

public class ReceiptList {
    public static void main(String[] args) {
        List<String> scans = new ArrayList<>();
        scans.add("A17");
        scans.add("B04");
        scans.add("A17");
        List<String> copy = new ArrayList<>(scans);
        if (!scans.isEmpty()) {
            int last = scans.size() - 1;
            System.out.println(scans.get(last));
            scans.remove(last);
        }
        copy.remove("A17");
        System.out.println(scans);
        System.out.println(copy);
    }
}
```

第一行打印 `A17`。`last` 的类型是 int，`remove(last)` 删除下标 2，第二行得到 `[A17, B04]`。另一份列表传入字符串，`remove("A17")` 从头找到第一个匹配项就删除，后面的元素向前补位，第三行得到 `[B04, A17]`。

这里特意用构造方法复制一份列表。两个列表各自维护位置，删除其中一个的元素不会让另一个变短。若写成 `copy = scans`，两个变量操作同一个列表，第二次删除后两边看到的都只剩 B04。

## 修改已有元素与插入新元素

**小案例 · set 替换**　`java.util.List<String> a = java.util.Arrays.asList("甲", "乙");` 执行 `a.set(0, "丙")` 后为 [丙, 乙]。第 0 格换了内容，长度没变。

**小案例 · add 插入**　在可增长的城市列表前插一站。

```java snippet
List<String> line = new ArrayList<>();
line.add("南");
line.add(0, "北");
System.out.println(line);
```

输出 `[北, 南]`。原来的南站往后移动，列表多出一项。（需导入 `java.util.*`）

**小案例 · 替换与插入对照**　把 B 改为 C，再在 C 前加一站。

```java snippet
List<String> line = new ArrayList<>(Arrays.asList("A", "B"));
line.set(1, "C");
line.add(1, "X");
System.out.println(line);
```

输出 `[A, X, C]`。set 替换原位置，add 让原位置及后续元素右移一格。（需导入 `java.util.*`）

**回到补录**　设可修改的列表 scans 当前为 `[A17, B04]`。若第二本扫错了，执行 `scans.set(1, "C09")` 把 B04 改成 C09，长度仍是 2。若漏扫了一本，执行 `scans.add(1, "D02")`，原来的 C09 向右移动，变成 `[A17, D02, C09]`。两种操作都写下标 1，一个替换，一个插入。

## 自检与推演

**两项的列表能否使用下标 2？** `get(2)` 和 `set(2, value)` 都要求原先有第三项，因此越界。`add(2, value)` 指定的却是最后一个元素后面的空位，可以追加。

**只想知道小票里出现过几种书号，还需要知道每个位置吗？** 不需要。下一节把三条记录放入 Set，观察第三次添加的返回值。

## 延伸核对

[菜鸟教程 · ArrayList](https://www.runoob.com/java/java-arraylist.html) · [List 的两种 remove 方法](https://docs.oracle.com/javase/8/docs/api/java/util/List.html)
