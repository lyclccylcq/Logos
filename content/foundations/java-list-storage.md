# ArrayList 与 LinkedList 的存储方式

## 数组中的连续位置

**小案例 · 数组定位**　把甲、乙、丙放在数组的 0、1、2 格。已知下标 2，可以直接定位丙，不必逐个比较甲乙。

**小案例 · 中间插入**　数组里有 `[白, 蓝, 空]`。把红球插在最前面，先把蓝移到右端，再把白移到中间，才得到 `[红, 白, 蓝]`。反过来移动会覆盖蓝球。

**小案例 · 容量不足时扩容**　底层数组只有两个位置，都已被甲乙占用。要再放丙，假设新建一块有四个位置的数组，复制甲乙后把丙放到下标 2。现在有三个元素和一个空位。

**小案例 · 均摊搬移成本**　假设容量满时翻倍，从容量 1 开始追加 4 次。两次扩容分别复制 1、2 项。四次写入共额外搬 3 项，平均每次搬 0.75 项，实际搬移集中在两次追加。这里的翻倍只用于演算。

**回到小票**　用 List 给小票补一行。把 `[A17, B04, A17]` 的第二个位置留给漏扫的 C09。无论选择哪个支持插入的列表，结果都应当相同。要解释速度上的区别，可以分别数一数，找到这个位置需要走几步，留出这个空位又需要移动什么。

把 ArrayList 的底层数组画成一排格子，每格保存一个元素引用。下标 1 直接指出第二格。假设末尾还有空位，可以从右往左移动，先把末尾 A17 移到下标 3，再把 B04 移到下标 2，最后在下标 1 存入 C09。这里移动了两个已有引用，书号字符串本身没有被复制。

| 时刻 | 0 | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| 插入前 | A17 | B04 | A17 | 空 |
| 腾出位置后 | A17 | 待写 | B04 | A17 |
| 插入后 | A17 | C09 | B04 | A17 |

如果末尾没有空位，还要分配更大的数组并复制已有引用。连续在末尾追加时，这项代价只发生在部分操作上，所以常说尾部追加的均摊时间是常数级。

## 双向链表中的前后关系

**小案例 · 沿节点查找**　双向链表有 10 项，下标从 0 到 9。查下标 8 时从尾节点回退一步即可，查下标 5 仍要从某一端走到中间。

**小案例 · 已定位后的插入**　甲乙两车厢已相连。在中间加丙，先让丙记住左右邻居，再让甲的后继和乙的前驱都指向丙。得到 `甲 ⇄ 丙 ⇄ 乙`，不用挪动乙之后的车厢。

**回到补扫**　小票是 A17、B04、A17，要把 C09 接在头两项之间。

LinkedList 把元素放在节点里，每个节点记住前一个和后一个节点。若已经走到第一项和 B04 之间，插入只需要让这两个节点与新节点相互连接，后面的 A17 无需移动。但只有一个下标时，要先从较近的一端沿节点找到位置。要在很长的链表中定位正中间，仍要走过许多节点。

## 用同一段程序比较行为

**小案例 · 两种列表的结果**　在两个初始只有 2 的列表开头插入 1。

```java snippet
List<Integer> a = new ArrayList<>(Arrays.asList(2));
List<Integer> b = new LinkedList<>(Arrays.asList(2));
a.add(0, 1); b.add(0, 1);
System.out.println(a.equals(b));
```

输出 `true`。两份结果都是 [1, 2]。内容相等这件事本身没有告诉我们花了多少时间。（需导入 `java.util.*`）

**小案例 · 重复定位成本**　在四节点链表上依次 get(0)、get(1)、get(2)、get(3)，每次都重新选起点。一次拿到迭代器再连续 next 则沿已有位置向前，长列表中两种走法的总步数会明显不同。

**回到插入书号**　在下标 1 插入 C09，两种列表都要保持已有书号的相对顺序。

保存为 `InsertBook.java`，运行 `javac InsertBook.java` 和 `java InsertBook`。方法参数声明为 List，两种实现都可以传入。

```java
import java.util.ArrayList;
import java.util.LinkedList;
import java.util.List;

public class InsertBook {
    static void insert(List<String> items) {
        items.add("A17");
        items.add("B04");
        items.add("A17");
        items.add(1, "C09");
        System.out.println(items);
    }
    public static void main(String[] args) {
        insert(new ArrayList<>());
        insert(new LinkedList<>());
    }
}
```

两次都打印 `[A17, C09, B04, A17]`。运行结果能验证接口的行为。要估计代价，再把列表长度记作 n。ArrayList 从开头插入要移动 n 个引用。LinkedList 从开头插入可以直接改头部链接，但每个节点还要占用保存前后关系的空间。

## 自检与推演

**为什么按下标从头到尾调用 `get(i)` 可能很慢？** 对 LinkedList，每次 get 都要重新从一端定位。越靠近中间需要走的步数越多，总步数会随 n 的平方增长。改用 Iterator 逐项读取后，可以接着当前位置向后走，完整遍历只需线性步数。

## 延伸核对

[菜鸟教程 · LinkedList](https://www.runoob.com/java/java-linkedlist.html) · [ArrayList 的操作代价](https://docs.oracle.com/javase/8/docs/api/java/util/ArrayList.html) · [LinkedList 的定位方式](https://docs.oracle.com/javase/8/docs/api/java/util/LinkedList.html)
