# 数组从零开始，第三本书到底在哪一格？

顾客依次买了标价 1200、800、1500、900 分的四本书。继续按会员每第三本半价结算。给每一本单独起名 price1、price2，循环里的 i 再怎么变化也不会自动变成变量名。我们需要能用一个整数选择相应数据的容器。

## 先给四个位置编号

`int[] prices = {1200, 800, 1500, 900};` 声明了一个保存整数数组引用的变量。方括号写在类型后面表示数组。写在变量后面，例如 `prices[2]`，则表示访问其中的一格。数组已经有四个位置，`prices.length` 就是 4。

| 顾客说的序号 | Java 下标 i | prices[i] | 本次是否半价 |
| ---: | ---: | ---: | --- |
| 1 | 0 | 1200 | 否 |
| 2 | 1 | 800 | 否 |
| 3 | 2 | 1500 | 是 |
| 4 | 3 | 900 | 否 |

顾客序号等于下标加一。把上一课的判断原封不动搬来，`i % 3 == 0` 会选中下标 0 和 3，打折的是第一本和第四本。正确做法是先把下标转换成顾客的序号，再用旧规则。

## 同时保留原价和实付价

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

## 改一行，为什么原价也打了折？

试把创建 paid 的那行换成 `int[] paid = prices;`。现在只有一个数组，两变量各有一份指向它的引用。执行 `paid[2] = 750` 后，再去读 `prices[2]` 得到的也是 750。总数仍是 3650，单看总数会误以为改写无害。核对小票必须同时核对原价。

要先复制原价再改其中几格，可以用 `Arrays.copyOf(prices, prices.length)`。对 int 数组，每一格复制的是整数。如果元素是可变的书籍对象，复制到新数组里的会是引用，两个数组仍可能访问同一本书。对象课会把这层关系画出来。

## 最后一次检查为什么要用小于号？

四格的合法下标是 0 到 3。i 变成 4 时，`i < prices.length` 为假，程序直接退出。如果写成小于等于，就会尝试访问不存在的第 4 号位置，抛出 `ArrayIndexOutOfBoundsException`。调试时先打印 i 和 length，确认出错时下标在哪个边界。

## 自检与推演

**把原价改成空数组 `{}`。** 两个循环都不会进入，两个数组都打印 `[]`，总额为 0。一个已经创建的空数组仍然可以读取 length，若引用为 null，连这一步也做不了。

**加上第五、第六本，价格分别为 500、1001 分。** 下标 5 对应第六本，若半分向下取整，本次收 500 分，总计 4650 分。下一课把规则抽成方法，让两处结账代码共用它。

## 延伸核对

参考菜鸟教程的[数组](https://www.runoob.com/java/java-array.html)和[循环结构](https://www.runoob.com/java/java-loop.html)。核对 [Arrays 工具类](https://docs.oracle.com/javase/8/docs/api/java/util/Arrays.html)中的复制和输出方法。
