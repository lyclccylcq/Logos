# 类、对象、引用与方法调用

## 为什么需要对象

如果一个账户有余额和存取款规则，仅用几个独立变量很容易漏掉约束。类把数据和操作放在同一个类型中；对象是按这个类型创建的具体实例。两个 `Account` 对象可以拥有不同余额。封装意味着通过明确的方法维护状态，而不是让所有代码随意修改字段。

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

## 接口、继承和多态解决什么问题

接口描述可调用的能力，例如 `Payment.pay()`；实现类决定具体怎么做。父类型变量可以引用子类型对象，调用可重写的实例方法时，会根据对象的实际类型选择实现，这就是常见的运行时多态。重载则是在同名方法中根据编译时类型、参数数量等选择签名，不要把二者混淆。字段访问和静态方法也不能照搬实例方法重写的规则。

继承表达类型关系，组合表达一个对象使用另一个对象。设计一个支付服务时，通过组合持有 `Payment` 接口通常比给各种支付方式叠加继承层次更容易替换和测试。

## 相等与不可变

引用类型的 `==` 比较引用是否指向同一对象（或同为 `null`），内容相等通常由 `equals` 定义。重写 `equals` 时必须同时遵守 `hashCode` 契约。`final` 引用禁止变量改指另一个对象，并不自动禁止对象内部字段变化。不可变对象需要限制可变状态和外部别名，例如防御性复制传入的可变集合。

## 自检与推演

给 `change` 的参数改成 `final`，哪一行无法编译？是重新赋值的一行；`deposit` 仍然可以执行。接着画出 `a`、`b`、`x` 三个变量到对象的箭头，区分修改字段与修改箭头，你就有了学习 JVM 内存和对象生命周期的基本图景。

## 延伸核对

[dev.java：对象与类](https://dev.java/learn/classes-objects/) · [Java 语言规范：方法调用](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.12)
