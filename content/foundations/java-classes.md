# 类、字段与构造方法

## 实例字段与局部变量

**小案例 · 实例字段**　新建两只计数器，各有 `int count;`。只给第一只的 count 加 1，就得到 1 和 0。每个实例各自保留一份值。

**小案例 · 局部变量**　方法 `int next() { int n = 0; return ++n; }` 连续调用两次都返回 1。每次调用都会重新创建并初始化 n。

**小案例 · 字段和局部量对照**　按两次按钮，哪一个数会留下来？

```java snippet
class Counter {
    int count;
    void tap() { int step = 1; count += step; }
}
Counter c = new Counter();
c.tap(); c.tap();
System.out.println(c.count);
```

输出 `2`。每次调用都重新创建局部变量 step，对象字段 count 却保留了上次的值。

**回到结账窗口**　一整单可以用 total 方法遍历价格数组一次结清。如果两个窗口交错扫码，每位会员都应在自己的第三本享受半价。甲扫了一本，乙扫了一本，甲接着扫第二本。若全店共用一个计数器，甲的第二本就会因为全店已经扫过三本而被误打折。我们需要让每张订单拥有自己的计数和金额。

拿两张小票分别写上顾客名、已经扫过的数量、当前累计金额。这三项是每张小票需要一直记住的，放在类里称为字段。刚扫到的单价和本轮折后价只在一次计算中有用，放在方法里当作参数和局部变量。再给小票加上一个操作 scan，负责同时更新数量与金额。这样其他代码不需要每次都记住先加哪一个数。

在 `Shop.java` 里保存下列两个类。文件内只有 Shop 是公开的顶层类，所以文件按它的名字命名。执行 `javac -encoding UTF-8 Shop.java` 会得到两个 class 文件，运行 `java Shop` 进入 main。

```java
class Cart {
    private final String owner;
    private int count;
    private int total;
    private static int created;

    Cart(String owner) {
        this.owner = owner;
        created++;
    }

    void scan(int price) {
        if (price < 0) return;
        count++;
        int paid = count % 3 == 0 ? price / 2 : price;
        total += paid;
    }

    String receipt() {
        return owner + " " + count + " " + total;
    }

    static int createdCount() {
        return created;
    }
}

public class Shop {
    public static void main(String[] args) {
        Cart a = new Cart("甲");
        Cart b = new Cart("乙");
        a.scan(1200);
        b.scan(800);
        a.scan(800);
        a.scan(1500);
        System.out.println(a.receipt());
        System.out.println(b.receipt());
        System.out.println(Cart.createdCount());
    }
}
```

## 构造方法与 new

**小案例 · 对象创建**　`Object a = new Object(); Object b = new Object();` 创建两个对象。即使两者没有可见的业务字段，`a == b` 仍为 false。

**小案例 · 构造方法**　同一个构造方法能做出两块不同的名牌。

```java snippet
class Tag {
    String name;
    Tag(String text) { name = text; }
}
Tag a = new Tag("甲");
Tag b = new Tag("乙");
System.out.println(a.name + b.name);
```

输出 `甲乙`。每次 new 分配一个对象，构造方法给这个对象的字段赋初值。

**小案例 · 静态字段**　把下面的完整程序存为 Boxes.java，编译后运行 `java Boxes`。

```java program
class Boxes {
    static int made;
    Boxes() { made++; }
    public static void main(String[] args) {
        new Boxes();
        new Boxes();
        System.out.println(Boxes.made);
    }
}
```

输出 `2`。made 属于类，创建两只盒子更新的是同一份总数。

**小案例 · 默认构造方法**　`class Tag {}` 没写构造方法，可以直接 `new Tag()`。若只声明 `Tag(String s) {}`，编译器就不再补无参版本，必须传入文字或自己添加无参构造方法。

**回到购物车**　甲乙各建一个 Cart，owner 记顾客名，count 记已扫码数量，静态字段 created 统计创建次数。

执行 `Cart a = new Cart("甲");` 时，一份新的对象有自己的 owner、count、total。整数实例字段具有默认值 0。接着执行 `Cart(String owner)`，它与类同名，没有返回类型，称为构造方法。`this` 指当前正在初始化的对象。`this.owner = owner` 左边指定这个对象的字段，右边使用传入的形参。构造完成后，变量 a 得到这份对象的引用。

`Cart b = new Cart("乙");` 得到另外一个对象，它的 count 也从 0 开始。created 前面有 static，表示这个字段属于类，两个构造过程访问同一份值。第二次做完它已经是 2。这里假设单线程、同一份类定义，只数创建过几个对象。如果需要统计仍然营业的窗口，还得在关闭时另记状态。

若现在写 `new Cart()`，编译器找不到无参构造方法。普通类没有显式声明构造方法时编译器才会提供默认构造方法。想支持未具名顾客，可以在类中再写 `Cart() { this("访客"); }`，把设置名字和计数的工作委托给已有构造方法。

## this 与实例字段的访问

**小案例 · this 区分同名变量**　一个点要保存调用者传入的坐标。

```java snippet
class Point {
    int x;
    void move(int x) { this.x = x; }
}
Point p = new Point();
p.move(4);
System.out.println(p.x);
```

输出 `4`。等号左边的 this.x 属于 p，右边的 x 是本次收到的参数。

**小案例 · 接收对象**　两个计数器 a 和 b 各有初值 0，方法 `void hit() { this.count++; }` 给当前对象加 1。调用 b.hit() 后，a 的值仍为 0，b 变成 1。

**小案例 · private 访问边界**　独立顶层类 Wallet 将余额声明为 `private int balance = 8;`，并提供 `public int read() { return balance; }`。其他顶层类可调用 read 得 8，但直接读 balance 无法编译。

**回到扫码**　甲乙的购物车分别叫 a 和 b，scan 每次给当前车的 count 加一。

观察点号前面的对象。调用 `a.scan(800)` 时，方法体里的 count 相当于 `this.count`，这次 this 指向甲的购物车。切换到 b 调用，同一段代码就会去读乙的字段。

| 完成的调用 | 甲的本数与金额 | 乙的本数与金额 |
| --- | --- | --- |
| a.scan(1200) | 1 本，1200 | 0 本，0 |
| b.scan(800) | 1 本，1200 | 1 本，800 |
| a.scan(800) | 2 本，2000 | 1 本，800 |
| a.scan(1500) | 3 本，2750 | 1 本，800 |

最终打印 `甲 3 2750`、`乙 1 800`、`2`。字段用 private 隐藏起来，Shop 不能直接写 `a.count = 10`。对外只提供扫码和读取小票等动作，就有机会在同一处保证负价格不会增加本数。若还需要退货，应定义退货怎样影响折扣，再提供对应操作。仅仅把每个字段配一个任意赋值的方法，仍可能造出负数本的小票。

## 自检与推演

**把 count 也声明成 static 会怎样？** 甲的第二次扫码变成全店第三次，800 被算成 400。甲最后一笔则按 1500 全价，合计 3100。两张小票都会报告 4 本。

**把第二次 new 换成 `Cart b = a;` 呢？** 此时只有一份购物车，四次扫码都进入它。第三次付 400，合计 3900，两个变量都会打印 `甲 4 3900`，created 为 1。下一课继续追踪把这份引用传给另一个方法的过程。

## 延伸核对

参考菜鸟教程的[对象和类](https://www.runoob.com/java/java-object-classes.html)、[构造方法](https://www.runoob.com/java/java-constructor.html)与[封装](https://www.runoob.com/java/java-encapsulation.html)。核对 [Java 构造方法规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-8.html#jls-8.8)。
