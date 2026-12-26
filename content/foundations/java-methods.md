# 方法的声明、调用与重载

## 方法签名与参数

**小案例 · 方法签名**　`int add(int x, int y)` 的名字是 add，参数类型依次为 int、int。把形参改名为 a、b 后仍是同一签名，不能在一个类里再定义一遍。

**小案例 · 形参与实参**　调用 `twice(4)` 时，4 如何进入方法？

```java snippet
class MathBox { int twice(int n) { return n * 2; } }
System.out.println(new MathBox().twice(4));
```

输出 `8`。声明里的 n 是形参，调用时给出的 4 是实参，return 把乘积交回调用处。

**小案例 · 静态方法**　`Math.max(2, 7)` 得到 7。max 声明为 static，调用时直接写类名，不用先创建一个 Math 对象。

**回到小票**　小票要列出每本书的实付价格，购物车预览也要显示同样的数字。若在两个地方各写一遍判断，哪天规则从每三本半价改成每四本半价，很容易只改到其中一处。先找出两处共同的问题。一件商品原价多少？在这一单里排第几？知道这两个数，就能按约定求出本次应付的分数。

我们希望写出 `int paid = due(1500, 3);`。括号里的 1500 和 3 是调用者提供的实际参数。从这行就能推断，名为 due 的方法需要接收两个整数，还要把一个整数交还给调用者。定义它时写成 `static int due(int price, int number)`。

price 和 number 是形参，相当于给每次调用准备的两个局部名字。括号前面的 int 是返回值类型，static 允许先通过类来调用这个方法，无需创建收银员对象。在同一个类的其他静态方法里可以直接写 due。方法声明和 main 在类里并列放置，定义时不会立刻进行打折计算。

## 调用顺序与返回位置

**小案例 · 嵌套调用**　把两次调用套起来，先把里层替换成结果。

```java snippet
System.out.println(Math.max(2, Math.abs(-5)));
```

输出 `5`。abs 先返回 5，max 再从 2 和 5 中选出 5，最后打印。

**小案例 · 返回位置**　`int result = 10 + Math.abs(-2);` 中，abs 交回 2 后回到加号右边。未完成的表达式变成 10 加 2，result 最终为 12。

**回到整单结算**　购物篮按顺序存放价格。total 求总额，due 根据单价和序号求每本应付额，第三本半价。

保存为 `Receipt.java`，执行 `javac Receipt.java` 和 `java Receipt`。先用手指停在 main 中的 `total(basket)`，沿着调用走，每遇到 return 就回到刚才停下的位置，把调用表达式替换成返回的值。

```java
public class Receipt {
    static int due(int price, int number) {
        if (number % 3 == 0) return price / 2;
        return price;
    }

    static int total(int[] prices) {
        int sum = 0;
        for (int i = 0; i < prices.length; i++) {
            int paid = due(prices[i], i + 1);
            sum += paid;
        }
        return sum;
    }

    public static void main(String[] args) {
        int[] basket = {1200, 800, 1500, 900};
        int amount = total(basket);
        System.out.println(amount);
        System.out.println(due(1500, 3));
    }
}
```

| 进入 due 的次序 | price | number | 返回给 total 的值 | 加完后的 sum |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1200 | 1 | 1200 | 1200 |
| 2 | 800 | 2 | 800 | 2000 |
| 3 | 1500 | 3 | 750 | 2750 |
| 4 | 900 | 4 | 900 | 3650 |

第三次调用执行第一个 return，直接结束这一次 due，下面的 `return price` 不会执行。它只结束当前方法，外层循环仍要继续处理第四本。直到 total 执行自己的 return，main 里的 amount 才取得 3650。最后 main 又单独调用了一次 due，于是屏幕先出现 3650，再出现 750。整个程序总共调用了五次 due。

## 返回值与参数的变化

**小案例 · 返回值**　`int n = Math.min(5, 8);` 让 n 得到 5，即使屏幕上一字都没打印。调用方收到了可继续计算的值。

**小案例 · void**　`System.out.println(5);` 会显示 5。它的返回类型为 void，因此不能把整次打印调用赋给 int 变量。

**小案例 · 基本类型传参**　减去一个名额，为什么总名额没变？

```java snippet
class Room { int book(int n) { return --n; } }
int seats = 5;
int left = new Room().book(seats);
System.out.println(seats + " " + left);
```

输出 `5 4`。方法只改了形参 n，把减完的值交给了 left。

**小案例 · 修改数组元素**　方法把数组的第一格清零，调用方会看到什么？

```java snippet
class Clear { void run(int[] a) { a[0] = 0; } }
int[] stock = {5};
new Clear().run(stock);
System.out.println(stock[0]);
```

输出 `0`。传进去的是引用的副本，方法写的仍是原数组的第一格。

**回到结算方法**　设 `int[] basket = {1200, 800, 1500};`。`total(int[] prices)` 逐本取出价格，第三本半价，其余原价。`int amount = total(basket);` 要求方法返回累加器 sum 中的 2750 分。

把 `return sum;` 换成 `System.out.println(sum);`。屏幕输出是一个动作，调用者需要的却是能放进 amount 的整数。由于 total 声明要返回 int，这样改完无法编译。若某方法只负责展示、不产生可供调用者使用的值，可以声明返回类型为 void，例如只展示金额的 `void print(int n) { System.out.println(n); }`。

假设定价方法 `due(int price, int number)` 在第三本返回 `price / 2`，调用处用 `int paid = due(prices[i], i + 1);` 接收。改成在方法内给 price 赋新值再返回，效果相同。传进来的是 `prices[i]` 当时的整数副本，改 price 不会改原数组。若直接在 total 中写 `prices[i] = paid`，则会改到 basket 指向的那份数组。连续调用两次 total，第三本可能被再次打折。能否重复调用而不影响后面的计算，取决于你改了哪里。

## 方法重载

**小案例 · 按类型重载**　`Math.abs` 可以接收不同类型。

```java snippet
System.out.println(Math.abs(-3) + " " + Math.abs(-1.5));
```

输出 `3 1.5`。编译器按实参类型分别选中接收 int 和 double 的同名方法。

**小案例 · 按个数重载**　定义 `int cost(int p) { return p; }` 和 `int cost(int p, int n) { return p*n; }`。在同一对象上调用 cost(4) 得 4，cost(4, 3) 得 12。参数个数已经足以确定选择。

**回到折扣方法**　`due(int price, int number)` 按单价和序号计算会员价。

有些顾客不参加活动。可以在类里增加 `static int due(int price) { return price; }`，用一个参数表示原价结算。`due(1500)` 与 `due(1500, 3)` 根据参数个数就能区分。这叫重载。若另写一个只有返回类型变成 long、名字和参数列表完全一样的方法，Java 无法靠返回类型把它们区分成两个重载。

## 自检与推演

**把 `due(prices[i], i + 1)` 改为 `due(prices[i], i)` 会发生什么？** 0 和 3 都能被 3 整除，变成第一本 600、第四本 450，合计 3350。单独运行 `due(1500, 3)` 仍得 750。错在调用者传入了下标。

**若把 sum 的声明搬进循环呢？** 循环体外的 return 将看不到 sum。局部变量的可用范围受声明所在的代码块限制。下一课要让一次方法调用结束后购物车仍记得已经扫了几本，就需要把这份状态交给对象。

## 延伸核对

参考菜鸟教程的[Java 方法](https://www.runoob.com/java/java-methods.html)与[方法重载实例](https://www.runoob.com/java/method-overloading.html)。调用过程可以对照 [Java 语言规范中的方法调用](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
