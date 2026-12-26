# Iterator 迭代器与遍历

## hasNext 和 next

**小案例 · hasNext 检查**　一张清单只有一项。

```java snippet
Iterator<Integer> it = Arrays.asList(8).iterator();
System.out.println(it.hasNext() + " " + it.hasNext());
```

输出 `true true`。两次都只是询问，还有一项没读。（需导入 `java.util.*`）

**小案例 · next 前进**　按顺序读两格。

```java snippet
Iterator<Integer> it = Arrays.asList(5, 7).iterator();
System.out.println(it.next() + " " + it.next());
```

输出 `5 7`。每次调用都会消耗迭代器的一个位置，原列表仍有两项。（需导入 `java.util.*`）

**小案例 · 检查与读取配合**　连续问两次“还有吗”，会翻过两页吗？

```java snippet
Iterator<String> it = Arrays.asList("甲", "乙").iterator();
System.out.println(it.hasNext() + " " + it.hasNext() + " " + it.next());
```

输出 `true true 甲`。检查不会前进，next 才取出当前项并向后移动。（需导入 `java.util.*`）

**回到小票**　打包前清点小票，店员要按顺序查看书号，又不想把看过的书号从小票上拿走。读一项，就在当前位置做个记号。这个记号跟随阅读过程移动，小票本身可以保持不变。Java 的迭代器就负责记录这一次遍历走到了哪里。

假定 scans 是依次存放 A17、B04、A17 的列表。调用 `scans.iterator()` 得到一次新的遍历。此时还没有读过任何元素。`hasNext()` 只回答“还能再读一个吗”，而 `next()` 取回接下来的一项并向前推进。对 `[A17, B04, A17]` 连问两遍 hasNext，得到的都是 true。随后第一次 next 仍返回 A17。

如果只是打印元素，`for (String code : scans)` 已经能完成遍历。需要在遍历时删除刚读过的元素，可以显式拿到迭代器。本例假设整批 A17 暂停销售，需要从本次订单里移除所有 A17。

## 使用迭代器删除当前元素

**小案例 · 迭代器删除**　清单有两件事，刚办完第一件。

```java snippet
List<String> todo = new ArrayList<>(Arrays.asList("取件", "寄信"));
Iterator<String> it = todo.iterator();
it.next();
it.remove();
System.out.println(todo);
```

输出 `[寄信]`。remove 针对最近一次 next 返回的那项。（需导入 `java.util.*`）

**小案例 · 下标跳项**　列表 [甲, 乙, 丙] 删掉下标 0 后，乙移到下标 0。如果接下来直接访问 1，读到丙，乙就漏掉了。

**回到暂停销售的书号**　小票是 A17、B04、A17，要删掉其中所有 A17，保留 B04。

保存为 `CheckScans.java`，运行 `javac CheckScans.java` 和 `java CheckScans`。观察删除第一项后，下一次读取会不会漏掉 B04。

```java
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class CheckScans {
    public static void main(String[] args) {
        List<String> scans = new ArrayList<>();
        scans.add("A17");
        scans.add("B04");
        scans.add("A17");
        Iterator<String> it = scans.iterator();
        while (it.hasNext()) {
            String code = it.next();
            System.out.println(code);
            if (code.equals("A17")) it.remove();
        }
        System.out.println(scans);
    }
}
```

第一次读到 A17，`it.remove()` 删除刚才返回的元素，迭代器知道下一项仍然是 B04。第二次读 B04，不删除。第三次读到另一本 A17，删除后已到末尾。输出依次为 `A17`、`B04`、`A17` 和 `[B04]`。

直接按下标递增并删掉当前位置时，原来的下一项会向前补位，下标再加一就跳过了它。使用 it.remove() 让同一个迭代器同时掌握读取和删除的位置。

## 哪些操作有先后要求

**小案例 · 读取越界**　只有一项的迭代器第一次 next 返回该项，再调用 next 就抛 NoSuchElementException。第二次取值之前，hasNext 已经为 false。

**小案例 · 删除时序**　可删除的 ArrayList 迭代器依次执行 `next() → remove() → remove()`，第二次删除会抛出 `IllegalStateException`。第一次删除后还没有读到新的元素。

**回到清点**　店员每读出一个书号，只能针对这次读取删除一次。

在第一次成功调用 next 之前，没有“刚读过的元素”可以删除。一次 next 后也只能删除一次。这里的 ArrayList 迭代器支持删除，有些不可修改的容器会拒绝这种操作。遍历时绕过迭代器直接修改 ArrayList 的长度还可能使遍历失效，不能依靠一定会抛异常来发现错误。

## 自检与推演

**把输入换成连续两本 A17，最后会剩一本吗？** 两次 next 各自返回一项，每次之后都可以删除刚读到的这项，最后输出空列表 `[]`。继续调用 next 会抛出异常，所以每次读取前都要先判断还有没有下一项。

## 延伸核对

[菜鸟教程 · Iterator](https://www.runoob.com/java/java-iterator.html) · [Iterator 的操作约定](https://docs.oracle.com/javase/8/docs/api/java/util/Iterator.html)
