# 接口、继承与多态

## 接口与实现类

**小案例 · 接口约定**　方法 `void start(Runnable job) { job.run(); }` 只要求参数有 run 这个操作。传入打印“好”的任务便能看到“好”，传入普通字符串则不能编译。

**小案例 · 实现接口**　Java 的 Runnable 接口约定了 `run()`。调用者只管按开关。

```java snippet
class Bell implements Runnable {
    public void run() { System.out.println("叮"); }
}
Runnable button = new Bell();
button.run();
```

输出 `叮`。接口规定可以调用什么，Bell 实现了实际动作。

**小案例 · 继承**　父类提供名字，子类没有另写。

```java snippet
class Base { String name() { return "原名"; } }
class Child extends Base {}
System.out.println(new Child().name());
```

输出 `原名`。子类继承了父类可访问的方法。

**小案例 · super 调用**　子类改写标签，又想保留父类的文字。

```java snippet
class Base { String tag() { return "A"; } }
class Extra extends Base {
    String tag() { return super.tag() + "+"; }
}
System.out.println(new Extra().tag());
```

输出 `A+`。super.tag() 在父类实现中取到 A，再由子类加工。

**回到收银台**　店里有两个版本的收银程序，都要按顺序取书、计算单价、加到总额。不同的是，普通顾客付原价，会员每第三本半价。现在店里准备增加员工优惠。如果每次加一种规则都修改结账循环，就要反复确认原本已经正确的遍历和相加没有受影响。

在循环里遮住决定折扣的那一行。给定一本书的原价、序号，程序只需要拿到一个整数实付价。这恰好能写成一个方法签名。把它放进 `interface Pricing`，相当于约好所有定价规则都能回答同样的问题。调用者只依赖这个约定，具体的规则类通过 `implements` 提供方法体。

普通顾客不打折，直接给回 price。会员只有每第三本的处理不同，可以继承普通规则，重写定价方法，在其他时候通过 super 使用父类的计算。下面用继承演示这两步。保存为 `Counter.java`，运行 `javac Counter.java` 和 `java Counter`。

```java
interface Pricing {
    int due(int price, int number);
}

class Regular implements Pricing {
    public int due(int price, int number) {
        return price;
    }
}

class Member extends Regular {
    @Override
    public int due(int price, int number) {
        if (number % 3 == 0) return price / 2;
        return super.due(price, number);
    }
}

public class Counter {
    static int total(int[] prices, Pricing rule) {
        int sum = 0;
        for (int i = 0; i < prices.length; i++) {
            sum += rule.due(prices[i], i + 1);
        }
        return sum;
    }

    static String label(Pricing rule) { return "pricing"; }
    static String label(Member rule) { return "member"; }

    public static void main(String[] args) {
        int[] prices = {1200, 800, 1500, 900};
        Member member = new Member();
        Pricing rule = member;
        System.out.println(total(prices, new Regular()));
        System.out.println(total(prices, rule));
        System.out.println(label(member));
        System.out.println(label(rule));
    }
}
```

## 方法重写与重载

**小案例 · 重写与运行时分派**　父类引用指向子类对象时，调用哪个实现？

```java snippet
class Animal { String sound() { return "?"; } }
class Cat extends Animal {
    @Override String sound() { return "喵"; }
}
Animal pet = new Cat();
System.out.println(pet.sound());
```

输出 `喵`。签名相同，运行时按实际的 Cat 对象执行重写方法。拼错方法名时 @Override 会让编译器报错。

**小案例 · 重载与静态类型**　同一个字符串放进 Object 变量后，选哪个参数列表？

```java snippet
class Show {
    int pick(Object o) { return 1; }
    int pick(String s) { return 2; }
}
Object value = "茶";
System.out.println(new Show().pick(value));
```

输出 `1`。编译器看实参表达式的声明类型 Object，调用接收 Object 的版本。

**小案例 · 重写和重载对照**　让父类变量指向子类对象，看看两个选择发生在哪一步。

```java snippet
class A { String say() { return "A"; } }
class B extends A { String say() { return "B"; } }
class Pick {
    String name(A x) { return "参数A"; }
    String name(B x) { return "参数B"; }
}
A x = new B();
System.out.println(new Pick().name(x) + " " + x.say());
```

输出 `参数A B`。重载 name 按 x 的声明类型选参数。重写的 say 按实际对象 B 选实现。

**回到两种定价**　四本标价 1200、800、1500、900 分。`Member member = new Member(); Pricing rule = member;` 让会员对象同时拥有两个不同类型的引用。

分别调用 `total(prices, new Regular())` 和 `total(prices, rule)`。普通规则收到四次调用，四本都按原价，总计 4400 分。第二次传入的是会员对象，虽然 total 的形参只声明为 Pricing，执行 `rule.due(1500, 3)` 时仍会找到 Member 重写的方法，第三本付 750，总计 3650。这种通过同一接口调用、根据接收对象选取具体实现的行为就是多态。`@Override` 让编译器替我们检查是否真的改写了已有的方法。

再比较 `label(member)` 和 `label(rule)`。两个 label 的参数类型不同，属于重载。编译器先看实参表达式的声明类型。传入 member，两种签名都能接收，但 Member 那一个更具体，输出 member。传入 rule，编译时只知道它是 Pricing，不能假定一定能交给只接受会员的方法，于是输出 pricing。运行时两个变量指向同一个对象，已经选定的重载签名仍不会跟着变。

| 调用 | 先检查什么 | 决定结果的关键 |
| --- | --- | --- |
| `label(rule)` | 哪个参数列表能接收 Pricing | 选中接受 Pricing 的重载 |
| `rule.due(1500, 3)` | Pricing 有没有这个签名 | 接收者是 Member，执行它的重写 |

## 抽象类和接口的适用场景

**小案例 · 抽象类复用流程**　每台打印机都要加方括号，具体文字由不同机型提供。

```java snippet
abstract class Printer {
    abstract String text();
    String print() { return "[" + text() + "]"; }
}
class Label extends Printer { String text() { return "新"; } }
System.out.println(new Label().print());
```

输出 `[新]`。抽象类写好通用过程，子类只补 text。如果只要求对象能打印，声明一个带 print 的接口就够了。

**小案例 · 接口组合能力**　打印机已有设备基类，还想支持放入任务队列。让它实现 Runnable 并提供 run 方法即可，调用者可以按任务使用它，不必改变它已有的父类。

**小案例 · 组合替换策略**　提醒器持有一个 Runnable 通知动作。传入响铃动作时它响铃，换成显示文字的动作时它显示文字。提醒器只负责调用 run，无须为每种通知新建子类。

**回到定价规则**　Pricing 约定输入原价和序号、输出实付金额，Regular 按原价收款，Member 继承它并给每第三本打折。

假设每种规则都要先检查原价非负，再算优惠，最后检查应付没有超过原价。可以让一个抽象基类实现 Pricing，把这些共同步骤写进一个方法，把真正变化的部分留给 `abstract int discount(...)`。抽象类不能直接 new，具体子类需要补全还没实现的方法。父类可以保存每个实例的公共字段。Java 类只有一个直接父类，但能实现多个接口。

如果以后普通顾客也参加新活动，会员的其他几本还要不要跟着普通规则变化？Member 对其他书调用父类的 `super.due`，它们会受父类修改影响。若两种规则应当独立，让 Member 直接实现 Pricing 即可。Counter 只接收并使用规则对象，这种组合方式让收银流程可以独立于具体规则演进。

## 自检与推演

**给每本书减 100 分，最低收零分，能否不改 total？** 增加一个实现 Pricing 的类，在 due 里返回 `Math.max(0, price - 100)`。用它处理这四本书得到 4000 分。再送入一本 60 分的小册子，检查结果为零。

**把 Member 的第二个参数改成 long 会怎样？** 保留 `@Override` 会得到编译错误。去掉标注后新声明变成另一个重载，接口所要求的两个 int 版本仍从 Regular 继承，原来的会员测试会退回 4400。

## 延伸核对

参考菜鸟教程的[多态](https://www.runoob.com/java/java-polymorphism.html)、[抽象类](https://www.runoob.com/java/java-abstraction.html)和[方法覆盖实例](https://www.runoob.com/java/method-override.html)。两种选择发生的阶段可查 [Java 方法调用规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
