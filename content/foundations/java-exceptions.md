# 异常处理与异常传播

## 异常的抛出与传播

**小案例 · 把问号转成整数**　谁来处理无效输入？

```java snippet
class Parser { int read() { return Integer.parseInt("?"); } }
try { new Parser().read(); }
catch (NumberFormatException e) { System.out.println("请输入数字"); }
```

输出 `请输入数字`。parseInt 失败后，read 没有捕获异常，调用方的 catch 接手处理。

**回到收银记录**　取空列表的最后一项时可以主动抛出异常。现在处理一份有问题的收银记录。四行金额分别是 `1200`、`待补`、`-50`、`800`，单位为分。约定本次只统计有效销售，退款另外处理。店员要知道成功金额，还要知道哪几行没有算进去。把所有坏数据都改成 0，会把“这本免费”和“我们根本不知道价格”混在一起。

`Integer.parseInt("1200")` 会把四个字符解释成十进制整数 1200。执行 `Integer.parseInt("待补")` 时没有可返回的有效整数，这个方法会抛出 NumberFormatException。当前表达式无法再正常求值，接下来会寻找能处理这种异常的 catch。若当前方法找不到，就沿着调用它的那一层继续找。一直没有匹配的处理器，异常会交给线程的未捕获异常处理机制。

负数是另一种情况。`Integer.parseInt("-50")` 能正常返回。程序自己知道销售金额不能为负，因而可以主动 `throw` 一个说明原因的异常。把字符解析与业务判断拆开，店员就知道该去补价格还是核对退款记录。

## try、catch 与 finally

**小案例 · 出错也要收尾**　把打印动作放在不同位置，看看哪几个会发生。

```java snippet
try {
    Integer.parseInt("x");
    System.out.print("成功");
} catch (NumberFormatException e) {
    System.out.print("失败");
} finally {
    System.out.print("收尾");
}
```

输出 `失败收尾`。解析失败后跳过成功提示，进入 catch，随后执行 finally。

**回到逐行导入**　依次读入 1200、待补、−50、800。格式错误和负数要分别记录，成功的行继续累加。

将下面的类保存为 `ImportPrices.java`，运行 `javac -encoding UTF-8 ImportPrices.java` 和 `java ImportPrices`。readPrice 负责解释一行，main 才知道行号和整批任务的要求。

```java
public class ImportPrices {
    static int readPrice(String raw) {
        int cents = Integer.parseInt(raw.trim());
        if (cents < 0) throw new IllegalArgumentException("负金额");
        return cents;
    }

    public static void main(String[] args) {
        String[] rows = {"1200", "待补", "-50", "800"};
        long total = 0;
        int checked = 0;
        for (String row : rows) {
            int line = checked + 1;
            try {
                int price = readPrice(row);
                total += price;
            } catch (NumberFormatException e) {
                System.out.println(line + " 金额格式错误");
            } catch (IllegalArgumentException e) {
                System.out.println(line + " " + e.getMessage());
            } finally {
                checked++;
            }
        }
        System.out.println(checked + " " + total);
    }
}
```

```text
2 金额格式错误
3 负金额
4 2000
```

第一行从 try 正常走到 finally，累计变成 1200，已检查数为 1。第二行的 readPrice 还没返回就抛错，连 `int price = ...` 的赋值都没有完成，后面的累加自然不会发生。第一段 catch 打印提示，finally 再把检查数加一。第三行从负数判断处跳出，走第二段 catch。第四行正常累加 800。最后一个 4 表示检查过的行数，有效的其实只有两行。

为何不能交换两个 catch？NumberFormatException 继承自 IllegalArgumentException。若先接住父类，子类也会在这里被接住，后面的专门处理分支永远走不到，编译器会报错。先写较具体的处理，才能保留两种反馈。

## 捕获范围与循环边界

**小案例 · 中间有一行写错了**　三次输入 1、x、3，怎样保住最后一个数？

```java snippet
int sum = 0;
for (String s : new String[]{"1", "x", "3"}) {
    try { sum += Integer.parseInt(s); }
    catch (NumberFormatException e) { continue; }
}
System.out.println(sum);
```

输出 `4`。每次循环单独处理异常，跳过 x 后还会处理 3。把捕获放到整个循环外就只会加到 1。

**回到坏账行**　四行价格为 1200、待补、−50、800。规则是跳过格式错误和负数，最终应计入 2000 分。

假如整个 for 都放在同一对 try 花括号内，第二行失败时控制流跳到循环外的 catch。处理完也不会自动回到第三行，因此累计只到 1200。这适合发现第一处错误就停止的要求。若要整批成功才生效，还应先在临时结果中验证所有行，或用事务一起提交。跳出循环本身不会撤销第一行已经产生的写入。

文件不存在也属于失败，但这时根本取不到任何一行。`IOException` 这类受检异常通常需要捕获或在方法声明中用 `throws IOException` 告知调用者。`throws` 写明可能传播的异常，`throw` 出现在执行路径中，真正抛出一个异常对象。金额解析失败和负数校验抛出的两类异常属于运行时异常，编译器不强制处理。是否能够继续导入，仍要按数据要求决定。

## 自检与推演

**把“待补”改成空字符串，程序会少检查一行吗？** 空串仍占数组中的一格，解析会失败，finally 仍会运行，最后仍打印 `4 2000`。

**改为只有成功时才增加 checked 会怎样？** 第二行出错后 checked 仍为 1，第三行会再次报告第 2 行。可以另加一个计数器专门表示成功数。下一课把数组换成文件，观察失败时谁负责关闭读取器。

## 延伸核对

参考菜鸟教程的[异常处理](https://www.runoob.com/java/java-exceptions.html)和[文件与 I/O](https://www.runoob.com/java/java-files-io.html)。核对 [NumberFormatException 的继承关系](https://docs.oracle.com/javase/8/docs/api/java/lang/NumberFormatException.html)。
