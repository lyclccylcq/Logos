# 泛型、装箱与通配符

## 类型检查与强制转换

**小案例 · 泛型类型检查**　取出来可以直接调用字符串方法吗？

```java snippet
List<String> labels = new ArrayList<>();
labels.add("南门");
System.out.println(labels.get(0).length());
```

输出 `2`。类型参数 String 已经说明元素类型，写入整数会在编译时被拦住。（需导入 `java.util.*`）

**小案例 · 强制类型转换**　`Object value = "雨";` 后把 value 转为 String 能取到长度 1。如果改为 `Object value = 7;`，同一个转换会在运行时抛 ClassCastException，强转不会把数字变成文字。

**回到两份统计**　收银员把书名和实付金额分别交给两段统计程序。一段取出最后一本书的名字，另一段取出最后一笔金额。取最后一项的下标算法完全相同，返回的类型却不同。我们能否只写一次，又保留编译器检查结果类型的能力？

如果用 `List<Object>` 存所有内容，允许同时放进 `"空岛"` 和 `1200`。从中取出一项，编译器只能保证它是一个对象引用。若你断言 `String name = (String) list.get(1);`，在第 1 号位置实际放的是整数包装对象时就会抛出 ClassCastException。程序直到读到这里才发现某一步放错了类型。

把声明改成 `List<String>`。尖括号约定元素应当是 String。现在误写 `titles.add(1200)` 在编译阶段就会被拒绝，读出来可以直接交给 String 变量。不过空列表、下标越界、允许放入的 null 仍然要按运行时规则处理。类型检查能解决的是一类特定错误。

## 泛型方法与装箱

**小案例 · 泛型方法**　用同一个方法原样交回不同类型。

```java snippet
class Echo { <T> T keep(T x) { return x; } }
Echo echo = new Echo();
String name = echo.keep("林");
Integer age = echo.keep(9);
System.out.println(name + age);
```

输出 `林9`。每次调用分别推断 T，返回类型与这次传入的类型一致。

**小案例 · 装箱**　`Integer n = 3;` 把基本整数包装成 Integer，随后 `n.toString()` 得到文本 3。

**小案例 · 拆箱**　`Integer count = 4; int n = count;` 让 n 得到 4。若 count 为 null，拆箱没有可读的数值，会抛出空指针异常。

**小案例 · 泛型和装箱配合**　同一个泛型方法能把文字或数字装成单元素列表。

```java snippet
List<Integer> one = Collections.singletonList(6);
int n = one.get(0);
System.out.println(n + 1);
```

输出 `7`。6 存入时装箱成 Integer，取给 int 时拆箱，随后才能做普通整数加法。（需导入 `java.util.*`）

**回到最后一项**　书名用 `List<String>`，金额用 `List<Integer>`。两个列表都要取最后一项，返回类型跟着元素类型走。

在 `Shelf.java` 中写下面的程序，使用 `javac -encoding UTF-8 Shelf.java` 和 `java Shelf`。import 导入包中的类型名。List 是接口，ArrayList 是一种具体实现，右边的空尖括号让编译器从左边推断元素类型。

```java
import java.util.ArrayList;
import java.util.List;

public class Shelf {
    static <T> T last(List<T> items) {
        if (items.isEmpty()) {
            throw new IllegalArgumentException("empty list");
        }
        return items.get(items.size() - 1);
    }

    static long sum(List<? extends Number> amounts) {
        long result = 0;
        for (Number n : amounts) result += n.longValue();
        return result;
    }

    public static void main(String[] args) {
        List<String> titles = new ArrayList<>();
        titles.add("空岛");
        titles.add("海边");
        List<Integer> paid = new ArrayList<>();
        paid.add(1200);
        paid.add(800);
        String title = last(titles);
        int amount = last(paid);
        System.out.println(title);
        System.out.println(amount);
        System.out.println(sum(paid));
    }
}
```

第一次读 `static <T> T last(List<T> items)` 可以分三处看。最前面的 `<T>` 引入一个本方法使用的类型名字。参数里的 `List<T>` 说传入的列表元素是 T。方法名前的 T 说返回的也是这个类型。调用者传入书名列表时，三处 T 就可以代入 String。传入价格列表时，T 可以代入 Integer。方法体用 size 减一得到最后一个下标，所以先后输出海边、800，最后一行输出 2000。

为什么价格列表没有写 `List<int>`？Java 泛型的类型实参要用引用类型。`paid.add(800)` 时编译器允许把 int 装箱为 Integer，赋给 int amount 时又拆箱。若列表最后一个元素是 null，返回给 Integer 变量仍然可以，拆箱成 int 时却会抛异常。下一课会看异常怎样把执行带到另外一个位置。

## 通配符的读写限制

**小案例 · 泛型不变性**　若能把 `List<Integer>` 直接当作 `List<Number>`，就可以通过后一种类型加入 1.5，破坏原列表的整数约定。编译器因此拒绝这种赋值。

**小案例 · extends 上界**　要从整数列表读取 Number。

```java snippet
List<? extends Number> src = Arrays.asList(8);
System.out.println(src.get(0).intValue());
```

输出 `8`。只知道元素类型是 Number 或其子类，不能认定它一定接受新加的 Integer。（需导入 `java.util.*`）

**小案例 · super 下界**　把整数写入一个能接收它的列表。

```java snippet
List<? super Integer> dest = new ArrayList<Number>();
dest.add(6);
Object value = dest.get(0);
System.out.println(value);
```

输出 `6`。可以写入 Integer，读回时只保证得到 Object。（需导入 `java.util.*`）

**小案例 · 通配符读写对照**　不知道列表具体装了哪种数，能安全读到什么？

```java snippet
List<? extends Number> xs = Arrays.asList(3, 5);
Number n = xs.get(0);
List<? super Integer> ys = new ArrayList<Number>();
ys.add(4);
System.out.println(n + " " + ys.get(0));
```

输出 `3 4`。extends 保证读出的值可当 Number。super 保证能写 Integer，读时只保证 Object。（需导入 `java.util.*`）

**回到金额汇总**　统计程序希望从多种数值列表取金额，也可能要把整数结果写到另一个列表。

Integer 是 Number 的子类。假如 `List<Number> numbers = paid;` 也能成立，那么经由 numbers 可以加入小数 1.5。回到 paid 的调用者仍以为每一项都能当成 Integer 取出，两份承诺冲突了。编译器因此不会让这个赋值通过。

`sum(List<? extends Number> amounts)` 只需要把元素当 Number 读，`? extends Number` 表示列表实际存储的是某一种未知的 Number 子类型。传整数列表或长整数列表都能读。反过来，不能随手加一个 Integer，因为这份列表可能专门存 Long。本例的 longValue 面向整数分，若传来带小数的金额会丢掉小数部分，需要另定精度规则。

若目标是把整数写入一个能接收它的列表，可以用 `List<? super Integer>`。其中有可能本来就放了别的对象，读取时只能依赖 Object。判断要用哪个方向时，先写明这个方法要从容器拿什么、向容器放什么。

## 自检与推演

**输入只有一项时，last 会越界吗？** size 为 1，最后下标为 0。输入为空时会走到显式抛错的分支，避免把 −1 交给 get。

**列表装的是分，为什么仍然可能算错总额？** 泛型无法识别元和分，同为 Integer 的 12 元和 1200 分都能入表。可以在进入容器前统一单位，或让金额类型本身表达单位。写程序时要同时检查类型和业务含义。

## 延伸核对

参考菜鸟教程的 [ArrayList](https://www.runoob.com/java/java-arraylist.html) 和[泛型](https://www.runoob.com/java/java-generics.html)。通配符的读写限制可对照 [Java 泛型教程](https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html)。
