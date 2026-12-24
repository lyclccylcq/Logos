# 类、对象、引用与方法调用

## 为什么需要对象

上一课让两位顾客各用一辆购物车。现在换一个情形。两个人操作同一个账户，一人存钱，另一人查询，怎样才能看到同一份余额？

如果一个账户有余额和存取款规则，仅用几个独立变量很容易漏掉约束。类把数据和操作放在同一个类型中；对象是按这个类型创建的具体实例。两个 `Account` 对象可以拥有不同余额。封装意味着通过明确的方法维护状态，而不是让所有代码随意修改字段。

下面两段是阅读用的片段，完整程序放在下一小节，方便直接编译。为集中观察赋值过程，假设金额都是合法的小整数。

```java
class Account {
    private int balance;
    Account(int initial) { balance = initial; }
    void deposit(int amount) { balance += amount; }
    int balance() { return balance; }
}
Account a = new Account(10);
Account b = a;
b.deposit(5);
System.out.println(a.balance()); // 15
```

`new Account(10)` 创建对象，构造器设置初始状态。`a` 和 `b` 是两个变量，赋值后保存能访问同一对象的引用值。`b.deposit(5)` 修改的是那个对象的字段，因此通过 `a` 观察到的余额也变化。

## Java 的参数传递始终是值传递

```java
static void change(Account x) {
    x.deposit(2);       // 通过复制的引用修改同一个对象
    x = new Account(0); // 只改变当前参数变量
}
change(a);
System.out.println(a.balance()); // 17，不是 0
```

调用方法时，实参的值被复制到形参变量。对于对象参数，被复制的是引用值；所以形参能访问原对象，但给形参重新赋值不能替换调用方的变量。这是后面理解局部变量表、对象共享和并发问题的基础。

## 用一份可以运行的程序分清两种改变

将下面的完整程序保存为 `Accounts.java`，依次执行 `javac Accounts.java` 和 `java Accounts`。把 A、B 当成纸上画的对象编号，运行时无需给对象写这两个名字。

```java
class Account {
    private int balance;
    Account(int initial) { balance = initial; }
    void deposit(int amount) { balance += amount; }
    int balance() { return balance; }
}

public class Accounts {
    static void change(Account x) {
        x.deposit(2);
        x = new Account(0);
        x.deposit(100);
        System.out.println(x.balance());
    }
    public static void main(String[] args) {
        Account a = new Account(10);
        Account b = a;
        b.deposit(5);
        change(a);
        System.out.println(b.balance());
    }
}
```

| 刚做完的动作 | a、b 指向 | x 指向 | 哪个余额变了 |
| --- | --- | --- | --- |
| 通过 b 存入 5 | A | 尚无 x | A 从 10 到 15 |
| 进入 change | A | A | 都没变 |
| 通过 x 存入 2 | A | A | A 从 15 到 17 |
| 给 x 赋新值 | A | B | 新建 B，余额 0 |
| 通过 x 存入 100 | A | B | B 从 0 到 100 |

先打印 100，方法返回后再打印 17。假如传入时复制了整个账户，最后只能看到 15。假如 x 能直接替换 a，方法返回后读取 `a.balance()` 就会得到 100。把最后一行的 b 换成 a 再运行，两个猜测都能排除。

再试一次，去掉 `x = new Account(0)`。现在第三次存入也沿着 x 找到了 A，两行都变成 117。判断结果只需检查等号有没有改变箭头，方法有没有沿着箭头改变对象。稍后把这些变量分别画进两次调用的栈帧，你还能解释为什么 x 先消失，A 仍可用。

## 接口、继承和多态解决什么问题

接口描述可调用的能力，例如 `Payment.pay()`；实现类决定具体怎么做。父类型变量可以引用子类型对象，调用可重写的实例方法时，会根据对象的实际类型选择实现，这就是常见的运行时多态。重载则是在同名方法中根据编译时类型、参数数量等选择签名，不要把二者混淆。字段访问和静态方法也不能照搬实例方法重写的规则。

继承表达类型关系，组合表达一个对象使用另一个对象。设计一个支付服务时，通过组合持有 `Payment` 接口通常比给各种支付方式叠加继承层次更容易替换和测试。

## 相等与不可变

引用类型的 `==` 比较引用是否指向同一对象（或同为 `null`），内容相等通常由 `equals` 定义。重写 `equals` 时必须同时遵守 `hashCode` 契约。`final` 引用禁止变量改指另一个对象，并不自动禁止对象内部字段变化。不可变对象需要限制可变状态和外部别名，例如防御性复制传入的可变集合。

## 自检与推演

给 `change` 的参数改成 `final`，哪一行无法编译？是重新赋值的一行；`deposit` 仍然可以执行。接着画出 `a`、`b`、`x` 三个变量到对象的箭头，区分修改字段与修改箭头，你就有了学习 JVM 内存和对象生命周期的基本图景。

## 延伸核对

参考菜鸟教程的[对象和类](https://www.runoob.com/java/java-object-classes.html)及[多态](https://www.runoob.com/java/java-polymorphism.html)。

[dev.java：对象与类](https://dev.java/learn/classes-objects/) · [Java 语言规范：方法调用](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.12)
