# HashMap 的键查找与 equals、hashCode

在 Map 一课，字符串 `"A17"` 既能写入数量，也能从另一张小票中读出来重新查询。现在把书号包装成自己的 `BookId` 对象。第一次扫描创建一个对象，第二次扫描同一本书又创建一个对象，程序究竟应该把它们当成一个键还是两个键？

## 先定义什么叫同一本书

假设店内把数字编号相同的书当成同一种。两个 `new BookId(5)` 产生不同对象，`==` 会得到 false。若直接沿用 Object 的相等判断，用第二个对象查询第一笔库存就找不到。我们需要让 `equals` 比较编号，再让 `hashCode` 根据同一个编号计算哈希码。

## 把候选位置和相等判断分开

先用四个抽屉模拟查找，约定示例编号非负，用除以 4 的余数选抽屉。编号 5 和 9 都放进 1 号抽屉。查 9 时，可以跳过另外三个抽屉，但仍要在候选项中认出编号 9。两个不同编号得到同一个哈希码叫作碰撞，这不会把两种书合并。

下例刻意只返回四种哈希码，让碰撞必然发生。真实 HashMap 还会根据哈希值和表的容量确定存放位置，不能用本例的余数推断实际内部下标。

## 用两个相同编号和一次碰撞验证

保存为 `BookLookup.java`，运行 `javac BookLookup.java` 和 `java BookLookup`。先判断最后一次 put 会不会新增键。

```java
import java.util.HashMap;
import java.util.Map;

public class BookLookup {
    static final class BookId {
        private final int number;
        BookId(int number) { this.number = number; }

        @Override public boolean equals(Object other) {
            if (!(other instanceof BookId)) return false;
            BookId id = (BookId) other;
            return number == id.number;
        }

        @Override public int hashCode() { return number % 4; }
    }

    public static void main(String[] args) {
        Map<BookId, Integer> stock = new HashMap<>();
        stock.put(new BookId(5), 10);
        stock.put(new BookId(9), 20);
        stock.put(new BookId(5), 11);
        System.out.println(stock.size());
        System.out.println(stock.get(new BookId(5)));
        System.out.println(stock.get(new BookId(9)));
    }
}
```

第一次放入编号 5，数量为 10。第二次放入 9，哈希码相同但 equals 返回 false，表里有两个键。第三次又遇到 5，这次编号相等，数量更新为 11。三行输出分别是 `2`、`11`、`20`。

## 为什么要求相等的键有相同的哈希码

若两个键按 equals 相等却产生不同哈希码，查询可能在相等判断发生前就错过原记录。反过来，编号 5 和 9 说明哈希码相同并不足以证明相等。实际编写时通常用 `Integer.hashCode(number)` 保留更多区分度。

## 自检与推演

**为什么把 number 写成 final？** 在四抽屉模型中，若入表后能把 5 改成 6，原记录仍在 1 号抽屉，按 6 查却会去 2 号抽屉。这里用不可变的编号让相等判断和哈希码在存放期间保持稳定。仅把外部变量声明为 final 无法阻止对象内部字段发生变化。

## 延伸核对

[Object 中 equals 和 hashCode 的约定](https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html#hashCode--) · [HashMap 的键与性能](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)
