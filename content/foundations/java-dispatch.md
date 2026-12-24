# 会员和普通顾客走同一条结账流程，折扣由谁决定？

前面有两个版本的收银程序，都要按顺序取书、计算单价、加到总额。不同的是，普通顾客付原价，会员每第三本半价。现在店里准备增加员工优惠。如果每次加一种规则都修改结账循环，就要反复确认原本已经正确的遍历和相加没有受影响。

## 先写出结账程序真正需要的能力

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

## 同一个对象，为什么最后两行的回答不同？

先看前两行。普通规则收到四次调用，四本都按原价，总计 4400 分。第二次传入的是会员对象，虽然 total 的形参只声明为 Pricing，执行 `rule.due(1500, 3)` 时仍会找到 Member 重写的方法，第三本付 750，总计 3650。这种通过同一接口调用、根据接收对象选取具体实现的行为就是多态。`@Override` 让编译器替我们检查是否真的改写了已有的方法。

再看后两行。两个 label 的参数类型不同，属于重载。编译器先看实参表达式的声明类型。传入 member，两种签名都能接收，但 Member 那一个更具体，输出 member。传入 rule，编译时只知道它是 Pricing，不能假定一定能交给只接受会员的方法，于是输出 pricing。运行时两个变量指向同一个对象，已经选定的重载签名仍不会跟着变。

| 调用 | 先检查什么 | 决定结果的关键 |
| --- | --- | --- |
| `label(rule)` | 哪个参数列表能接收 Pricing | 选中接受 Pricing 的重载 |
| `rule.due(1500, 3)` | Pricing 有没有这个签名 | 接收者是 Member，执行它的重写 |

## 什么时候需要抽象类，什么时候只要接口？

假设每种规则都要先检查原价非负，再算优惠，最后检查应付没有超过原价。可以让一个抽象基类实现 Pricing，把这些共同步骤写进一个方法，把真正变化的部分留给 `abstract int discount(...)`。抽象类不能直接 new，具体子类需要补全还没实现的方法。父类可以保存每个实例的公共字段。Java 类只有一个直接父类，但能实现多个接口。

如果以后普通顾客也参加新活动，会员的其他几本还要不要跟着普通规则变化？上面写了 `super.due`，它们会受父类修改影响。若两种规则应当独立，让 Member 直接实现 Pricing 即可。Counter 只接收并使用规则对象，这种组合方式让收银流程可以独立于具体规则演进。

## 自检与推演

**给每本书减 100 分，最低收零分，能否不改 total？** 增加一个实现 Pricing 的类，在 due 里返回 `Math.max(0, price - 100)`。用它处理这四本书得到 4000 分。再送入一本 60 分的小册子，检查结果为零。

**把 Member 的第二个参数改成 long 会怎样？** 保留 `@Override` 会得到编译错误。去掉标注后新声明变成另一个重载，接口所要求的两个 int 版本仍从 Regular 继承，原来的会员测试会退回 4400。

## 延伸核对

参考菜鸟教程的[多态](https://www.runoob.com/java/java-polymorphism.html)、[抽象类](https://www.runoob.com/java/java-abstraction.html)和[方法覆盖实例](https://www.runoob.com/java/method-override.html)。两种选择发生的阶段可查 [Java 方法调用规范](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
