# 集合框架概览

## 从定长数组到可增长的容器

**小案例 · 临时多来一个人**　数组只有两个空位，第三个名字放在哪里？试试能增长的列表。

```java snippet
List<String> names = new ArrayList<>();
names.add("林"); names.add("陈"); names.add("赵");
System.out.println(names.size());
```

输出 `3`。每次 add 在末尾新增一个位置，不必事先把人数猜对。（需导入 `java.util.*`）

**回到扫码**　数组能保存一排书号，为什么还要学集合？原始收银记录里有书名和价格。现在给每种书一个书号，扫描一次就写下一行书号。第一本是 A17，第二本是 B04，第三本又是 A17。同一本书可以买两册，所以每次扫码都算一条记录。收银员事先不知道顾客还会拿来几本书。

用 `String[] codes = new String[2]` 可以先放两次扫码结果。第三次扫描时，数组的长度仍然是 2，访问 `codes[2]` 就越界了。要保留这三条记录，可以建一个更长的数组，把原来的两项复制过去，再放入新值。之后还得另外记录究竟用了几格。

集合框架是 Java 提供的一组接口、实现类和操作工具。我们先用一种能随时追加元素的列表。列表自己管理存储空间，调用者只管把下一次扫描结果交给它。

## 接口声明操作，实现类创建对象

**小案例 · 两种列表，同一种取法**　同样是存放一个数，换用另一种列表还可以调用 get 吗？

```java snippet
List<Integer> a = new ArrayList<>();
List<Integer> b = new LinkedList<>();
a.add(7); b.add(7);
System.out.println(a.get(0) + b.get(0));
```

输出 `14`。List 规定取放操作，两种实现都能完成它们。（需导入 `java.util.*`）

**回到书号列表**　扫码要按顺序保留重复书号，可以把每个书号存成一个 String。

看声明 `List<String> codes = new ArrayList<>();`，可以从等号两边分别读。

- 左边的 `List` 是列表接口，约定了按位置取值、追加等操作。`<String>` 表示这里的一个元素是一段文本，放入数字 17 会被编译器拒绝。
- 右边的 `ArrayList` 是具体实现。`new` 创建一份空列表，`<>` 让编译器根据左边推断元素类型。左边换个变量名，不会改变右边创建的对象。

保存为 `Scans.java`，运行 `javac Scans.java` 和 `java Scans`。每看到一次 `add`，就在纸上往右添一格。

```java
import java.util.ArrayList;
import java.util.List;

public class Scans {
    public static void main(String[] args) {
        List<String> codes = new ArrayList<>();
        codes.add("A17");
        codes.add("B04");
        codes.add("A17");
        System.out.println(codes);
        System.out.println(codes.size());
    }
}
```

输出的第一行是 `[A17, B04, A17]`，第二行是 `3`。第三次添加时，原来两格的值和次序都还在。`size()` 数的是已经放入的元素，和实现内部预留多少位置无关。

## 按要保留的信息选择接口

**小案例 · 三次投票**　收到“红、蓝、红”。要复原顺序用 List，要知道出现了哪两色用 Set，要查红色有几票用 Map，要按到达顺序一张张取走就用先进先出队列。

**回到店内分工**　小票上依次是 A17、B04、A17。

用同一张小票，店里四个岗位关心的问题各不相同。先读表的第一列，想一想每个岗位可以丢掉哪些信息。

| 要回答的问题 | 接口 | 这张小票能给出的答案 |
| --- | --- | --- |
| 第三次扫到什么？ | List 列表 | 第三项是 A17 |
| 是否买过 A17？ | Set 集合 | 买过，共有两种书号 |
| A17 买了几册？ | Map 映射 | A17 对应 2，B04 对应 1 |
| 先扫的先打包，下一本取哪本？ | Queue 队列，采用先进先出策略 | 取走第一本 A17，后面还有两本 |

`Collection` 是 List、Set 和 Queue 的共同父接口。这三类容器都能按元素遍历。Map 单独定义键和值之间的对应关系，不继承 Collection。用哪一种，取决于要保留的位置、成员资格、对应关系或处理次序。

## 自检与推演

**只知道 A17 有两册、B04 有一册，能还原第三次扫描吗？** 把第二次和第三次扫描交换一下，数量统计没有变，第三次却成了 B04。要处理“撤销上次扫码”，就需要保留扫描顺序。下一节用 List 实现这一步。

## 延伸核对

[菜鸟教程 · Java 集合框架](https://www.runoob.com/java/java-collections.html) · [Java 集合框架中的接口](https://docs.oracle.com/javase/tutorial/collections/interfaces/index.html)
