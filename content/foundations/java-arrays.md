# 数组的声明、下标与遍历

## 数组下标从 0 开始

**小案例 · 数组声明**　`int[] sizes;` 声明一个能指向整数数组的变量。给它赋值 `new int[3]` 后才有 3 格可以用。

**小案例 · 下标取值**　三支铅笔分别长 9、7、5 厘米。

```java snippet
int[] lengths = {9, 7, 5};
System.out.println(lengths[0] + " " + lengths[2]);
```

输出 `9 5`。最左边下标是 0，最右边下标等于长度减 1。

**回到书价**　顾客依次买了标价 1200、800、1500、900 分的四本书。继续按会员每第三本半价结算。给每一本单独起名 price1、price2，循环里的 i 再怎么变化也不会自动变成变量名。我们需要能用一个整数选择相应数据的容器。

`int[] prices = {1200, 800, 1500, 900};` 声明了一个保存整数数组引用的变量。方括号写在类型后面表示数组。写在变量后面，例如 `prices[2]`，则表示访问其中的一格。数组已经有四个位置，`prices.length` 就是 4。

| 顾客说的序号 | Java 下标 i | prices[i] | 本次是否半价 |
| ---: | ---: | ---: | --- |
| 1 | 0 | 1200 | 否 |
| 2 | 1 | 800 | 否 |
| 3 | 2 | 1500 | 是 |
| 4 | 3 | 900 | 否 |

顾客序号等于下标加一。如果直接按下标 i 判断，`i % 3 == 0` 会选中下标 0 和 3，打折的是第一本和第四本。正确做法是先把下标转换成顾客的序号，再判断序号能否被 3 整除。

## 数组初始化与遍历

**小案例 · 默认初始化**　`int[] scores = new int[2];` 创建两格，读取 `scores[1]` 得到 0。即使没逐格赋值，整数数组的每格也都有初值。

**小案例 · 按下标遍历**　让每一格的值等于自己的位置加一。

```java snippet
int[] ids = new int[2];
for (int i = 0; i < ids.length; i++) ids[i] = i + 1;
System.out.println(Arrays.toString(ids));
```

输出 `[1, 2]`。下标既定位要写的格子，也参与计算。toString 把整排内容转成可读文字。（需导入 `java.util.*`）

**小案例 · 增强 for**　只要值、不用知道是哪一天时，可以逐个取出。

```java snippet
int[] steps = {3, 4, 2};
int sum = 0;
for (int n : steps) sum += n;
System.out.println(sum);
```

输出 `9`。增强 for 每轮读取一格，三次累加后得到总数。

**回到购物篮**　原价依次为 1200、800、1500、900 分。要给第三本半价，就得知道当前这一格的序号。

在 `Basket.java` 里写下这个程序。运行 `javac Basket.java` 和 `java Basket`。`new int[prices.length]` 按原价数组的长度另外创建四个位置，开始时每个位置都是整数 0。

```java
import java.util.Arrays;

public class Basket {
    public static void main(String[] args) {
        int[] prices = {1200, 800, 1500, 900};
        int[] paid = new int[prices.length];
        for (int i = 0; i < prices.length; i++) {
            int number = i + 1;
            paid[i] = number % 3 == 0 ? prices[i] / 2 : prices[i];
        }
        int total = 0;
        for (int amount : paid) total += amount;
        System.out.println(Arrays.toString(prices));
        System.out.println(Arrays.toString(paid));
        System.out.println(total);
    }
}
```

```text
[1200, 800, 1500, 900]
[1200, 800, 750, 900]
3650
```

第一轮写完，paid 是 `[1200, 0, 0, 0]`。第三轮 i 为 2，number 为 3，程序读取 prices 的第 2 号位置，除以二，再写入 paid 的同一位置。第二个循环只要把已经算好的钱加起来，不需要知道下标，所以用增强 for 逐个取出一个值放进 amount。若在这里给 amount 重新赋值，数组里原来的那一格不会跟着改。

第一行 import 让程序可以直接写 Arrays 这个类名。它提供的 toString 会按顺序把数组元素拼成可读文本。单独打印 `prices` 通常只能看到类型和标识信息。检查循环时，也可以把打印 paid 的语句放到循环内部，观察那四格怎样逐一被填满。

## 复制数组与共享引用

**小案例 · 共享引用**　`int[] x = {2}; int[] y = x; y[0] = 8;` 执行后 x 的第一格也是 8。赋值只多了一个名字。

**小案例 · 复制数组**　用 `int[] x = {2}; int[] y = x.clone();` 另做一份，再写 `y[0] = 8;`，x 的第一格仍为 2。

**小案例 · 指定副本长度**　`int[] a = {3, 4};` 在导入 java.util.Arrays 后调用 `Arrays.copyOf(a, 3)` 得到 [3, 4, 0]，第三格用整数默认值补齐。

**小案例 · 修改后的对照**　两个人共用一张成绩单，另留一张副本。

```java snippet
int[] marks = {8};
int[] shared = marks;
int[] copy = marks.clone();
shared[0] = 9;
System.out.println(marks[0] + " " + copy[0]);
```

输出 `9 8`。赋值让两个名字指向同一数组。clone 为这个整数数组另开了一份存储。

**回到原价和实付**　设原价为 `int[] prices = {1200, 800, 1500, 900};`，用 `int[] paid = prices.clone();` 单独保存折后价。

试把创建 paid 的那行换成 `int[] paid = prices;`。现在只有一个数组，两变量各有一份指向它的引用。执行 `paid[2] = 750` 后，再去读 `prices[2]` 得到的也是 750。总数仍是 3650，单看总数会误以为改写无害。核对小票必须同时核对原价。

要先复制原价再改其中几格，可以用 `Arrays.copyOf(prices, prices.length)`。对 int 数组，每一格复制的是整数。如果元素是可变的书籍对象，复制到新数组里的会是引用，两个数组仍可能访问同一本书。对象课会把这层关系画出来。

## 遍历时的下标边界

**小案例 · 有效边界**　两格数组，循环到什么时候停止？

```java snippet
int[] seats = {4, 6};
for (int i = 0; i < seats.length; i++) System.out.print(i);
```

输出 `01`。长度是 2，下标到 1 为止。写成小于等于就会尝试读不存在的第三格。

**小案例 · 空数组**　`int[] a = {};` 创建了一份没有元素的数组。读取 `a.length` 得 0，遍历时应直接跳过，访问 `a[0]` 会越界。

**小案例 · 空引用**　执行 `int[] b = null;` 后，变量 b 没有指向任何数组。读取 `b.length` 会抛出空指针异常，连长度也取不到。

**回到四本书**　把四个标价存到数组 prices，遍历时每轮只读一个价格。

四格的合法下标是 0 到 3。i 变成 4 时，`i < prices.length` 为假，程序直接退出。如果写成小于等于，就会尝试访问不存在的第 4 号位置，抛出 `ArrayIndexOutOfBoundsException`。调试时先打印 i 和 length，确认出错时下标在哪个边界。

## 自检与推演

**把原价改成空数组 `{}`。** 两个循环都不会进入，两个数组都打印 `[]`，总额为 0。一个已经创建的空数组仍然可以读取 length，若引用为 null，连这一步也做不了。

**加上第五、第六本，价格分别为 500、1001 分。** 下标 5 对应第六本，若半分向下取整，本次收 500 分，总计 4650 分。下一课把规则抽成方法，让两处结账代码共用它。

## 延伸核对

参考菜鸟教程的[数组](https://www.runoob.com/java/java-array.html)和[循环结构](https://www.runoob.com/java/java-loop.html)。核对 [Arrays 工具类](https://docs.oracle.com/javase/8/docs/api/java/util/Arrays.html)中的复制和输出方法。
