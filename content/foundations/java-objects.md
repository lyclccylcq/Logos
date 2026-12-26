# 对象引用与方法的值传递

## 同一对象的多个引用

**小案例 · 引用别名**　从另一个名字写入，原来的名字能看到吗？

```java snippet
int[] a = {1};
int[] b = a;
b[0] = 7;
System.out.println(a[0]);
```

输出 `7`。赋值复制了指向数组的引用，两次访问落在同一格。

**小案例 · 对象封装**　钱包有 10 元，取钱方法先判断金额不能为负数。调用取钱方法传入 −3 会被拒绝。把余额字段设为私有，就能阻止外部绕过这道检查直接改数。

**回到账户**　两个人操作同一个账户，一人存钱，另一人查询，怎样才能看到同一份余额？

如果一个账户有余额和存取款规则，仅用几个独立变量很容易漏掉约束。类把数据和操作放在同一个类型中；对象是按这个类型创建的具体实例。两个 `Account` 对象可以拥有不同余额。封装意味着通过明确的方法维护状态，而不是让所有代码随意修改字段。

账户定义和调用可以一起放进 main 运行。为集中观察赋值过程，假设金额都是合法的小整数。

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

**小案例 · 复制引用后修改对象**　方法 `void mark(int[] p) { p[0] = 5; }` 收到一份指向数组的引用。传入 `int[] a = {1};` 并调用 mark(a)，调用方读 a[0] 得 5。

**小案例 · 形参重新赋值**　方法 `void reset(int[] p) { p = new int[]{9}; }` 把形参改指别处。传入 `int[] a = {1};` 并调用 reset(a)，原来的 a[0] 仍是 1。

**小案例 · 两种写入的顺序**　方法可以改纸上的数字。让方法改用另一张纸，调用者手里的纸会换掉吗？

```java snippet
class Writer {
    void write(int[] p) { p[0] = 2; p = new int[]{9}; }
}
int[] paper = {1};
new Writer().write(paper);
System.out.println(paper[0]);
```

输出 `2`。形参拿到引用的副本。第一步改到了原数组，第二步只给形参换了引用。

**回到账户**　设 a 指向余额为 15 的 Account。deposit 会把存款加到余额上，balance() 读取余额。

```java snippet
class Account {
    int balance;
    Account(int initial) { balance = initial; }
    void deposit(int n) { balance += n; }
    int balance() { return balance; }
}
class Counter {
    void change(Account x) {
        x.deposit(2);
        x = new Account(0);
    }
}
Account a = new Account(15);
new Counter().change(a);
System.out.println(a.balance());
```

输出 `17`。第一次存款写进原账户，第二步只是让形参 x 改指余额为 0 的新账户。

调用方法时，实参的值被复制到形参变量。对于对象参数，被复制的是引用值；所以形参能访问原对象，但给形参重新赋值不能替换调用方的变量。这是后面理解局部变量表、对象共享和并发问题的基础。

## 用一份可以运行的程序分清两种改变

**小案例 · 修改共享对象**　两人看同一块计分板。

```java snippet
int[] board = {3};
int[] guest = board;
guest[0] = 6;
System.out.println(board[0]);
```

输出 `6`。写入发生在同一块计分板上，两人都能看到新分数。

**小案例 · 换一个引用**　借书人改读另一本书，书架上原来那本的页码会变吗？

```java snippet
int[] shelf = {12};
int[] reader = shelf;
reader = new int[]{40};
System.out.println(shelf[0]);
```

输出 `12`。reader 改指另一本书，书架上的那本仍停在第 12 页。

**小案例 · 共享后分离**　先共用，再分开。

```java snippet
int[] a = {1};
int[] b = a;
b[0]++;
b = new int[]{8};
System.out.println(a[0] + " " + b[0]);
```

输出 `2 8`。加一时只有一个数组，第二次 new 后有了两个数组。

**回到存款流程**　用 deposit 修改余额，再用 new 另开账户，分别观察操作前后的余额。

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

## 用 == 验证两个引用是否指向同一个对象

**小案例 · 对象身份**　两个杯子的容量相同，能说明是同一个杯子吗？

```java snippet
int[] cup = {300};
int[] other = {300};
int[] alias = cup;
System.out.println((cup == other) + " " + (cup == alias));
```

输出 `false true`。比较引用时，只看是否指向同一对象。

**回到账户**　执行 `Account a = new Account(10); Account b = a;`，a 和 b 都指向余额为 10 的账户。先经 b 存入 5，再调用 change，经形参向原账户存入 2 后让形参转向新账户。原账户有 17。

把 `System.out.println(a == b);` 放到调用 change 之后，得到 true。比较的是 a 和 b 是否指向同一个账户。另建 `Account c = new Account(17);`，即使余额也恰好是 17，`a == c` 仍为 false。先画出对象，再按赋值语句标出指向它的变量，能区分“余额一样”和“同一个账户”。

## 自检与推演

给 `change` 的参数改成 `final`，哪一行无法编译？是重新赋值的一行；`deposit` 仍然可以执行。接着画出 `a`、`b`、`x` 三个变量到对象的箭头，区分修改字段与修改箭头，你就有了学习 JVM 内存和对象生命周期的基本图景。

## 延伸核对

参考菜鸟教程的[对象和类](https://www.runoob.com/java/java-object-classes.html)。

[dev.java：对象与类](https://dev.java/learn/classes-objects/) · [Java 语言规范：方法调用](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.12)
