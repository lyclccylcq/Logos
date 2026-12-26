# HashMap 的键查找与 equals、hashCode

## 先定义什么叫同一本书

**小案例 · equals 判等**　两张票分别打印出相同的字。

```java snippet
String a = new String("7");
String b = new String("7");
System.out.println((a == b) + " " + a.equals(b));
```

输出 `false true`。对象有两个，按票号内容比较却相等。自定义类型也需要说明按什么字段比较。

**小案例 · hashCode 约定**　两张卡的业务编号都为 8，颜色不同。若 equals 只看编号，两个对象都用 `Integer.hashCode(8)` 就能得到相同哈希码 8。加入颜色反而可能让相等的卡分到不同位置。

**回到图书编号**　用 Map 记录册数，字符串 `"A17"` 既能写入数量，也能从另一张小票中读出来重新查询。现在把书号包装成自己的 `BookId` 对象。第一次扫描创建一个对象，第二次扫描同一本书又创建一个对象，程序究竟应该把它们当成一个键还是两个键？

假设店内把数字编号相同的书当成同一种。两个 `new BookId(5)` 产生不同对象，`==` 会得到 false。若直接沿用 Object 的相等判断，用第二个对象查询第一笔库存就找不到。我们需要让 `equals` 比较编号，再让 `hashCode` 根据同一个编号计算哈希码。

## 把候选位置和相等判断分开

**小案例 · 候选桶**　假设有 4 个桶，用非负编号除以 4 的余数定位。编号 6 的余数为 2，只需进入 2 号桶，尚不能断定里面已有编号 6。

**小案例 · 桶内核对**　按尾数放钥匙，12 号和 22 号都会进 2 号屉。拿 22 号时，尾数只负责指路，仍得核对完整号码。

**回到书号查找**　把书号当键，库存当值。先找候选位置，再核对键。

先用四个抽屉模拟查找，约定示例编号非负，用除以 4 的余数选抽屉。编号 5 和 9 都放进 1 号抽屉。查 9 时，可以跳过另外三个抽屉，但仍要在候选项中认出编号 9。两个不同编号得到同一个哈希码叫作碰撞，这不会把两种书合并。

下例刻意只返回四种哈希码，让碰撞必然发生。真实 HashMap 还会根据哈希值和表的容量确定存放位置，不能用本例的余数推断实际内部下标。

## 用两个相同编号和一次碰撞验证

**小案例 · 相等键覆盖**　用两个不同对象存同一个编号。

```java snippet
Map<String, Integer> m = new HashMap<>();
m.put(new String("A"), 1);
m.put(new String("A"), 3);
System.out.println(m.size() + " " + m.get("A"));
```

输出 `1 3`。两个键按内容相等，所以第二次写入更新了原映射。（需导入 `java.util.*`）

**小案例 · 哈希碰撞**　Java 字符串 `"Aa"` 和 `"BB"` 的哈希码恰好相同。

```java snippet
Map<String, Integer> m = new HashMap<>();
m.put("Aa", 1); m.put("BB", 2);
System.out.println(("Aa".hashCode() == "BB".hashCode()) + " " + m.size());
```

输出 `true 2`。哈希相同后还要比较内容，这两个键因此可以并存。（需导入 `java.util.*`）

**回到库存**　用 BookId 包装编号，编号相等就应查到同一笔库存。刻意让不同编号也落进同一组，检查它们能否分开。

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

**小案例 · 相等键的哈希一致性**　假定门牌 `A7` 和 `a7` 按规则相等。若分柜时区分大小写，用大写存入却拿小写去另一个柜子查，就可能漏掉。分柜和核对都应使用统一的大小写规则。

**小案例 · 可变键**　把只按编号判等和计算哈希的对象以编号 3 存进表，再把编号改成 8。下一次查找会按 8 去找，原来按 3 定位的记录可能找不到。参与判等的字段应在用作键期间保持稳定。

**回到 BookId**　两次创建的 BookId 只要编号相同，就应能互相替代来查询库存。

若两个键按 equals 相等却产生不同哈希码，查询可能在相等判断发生前就错过原记录。反过来，编号 5 和 9 说明哈希码相同并不足以证明相等。实际编写时通常用 `Integer.hashCode(number)` 保留更多区分度。

## 自检与推演

**为什么把 number 写成 final？** 在四抽屉模型中，若入表后能把 5 改成 6，原记录仍在 1 号抽屉，按 6 查却会去 2 号抽屉。这里用不可变的编号让相等判断和哈希码在存放期间保持稳定。仅把外部变量声明为 final 无法阻止对象内部字段发生变化。

## 延伸核对

[Object 中 equals 和 hashCode 的约定](https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html#hashCode--) · [HashMap 的键与性能](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)
