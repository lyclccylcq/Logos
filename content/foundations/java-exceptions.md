# 异常处理与异常传播

## 异常的抛出与传播

**小案例 · throw 主动抛出**　方法收到负人数时执行 `if (n < 0) throw new IllegalArgumentException("人数为负");`。传入 −1，方法会沿异常路径离开，后面的普通语句不会执行。

**小案例 · 异常传播**　谁来处理无效输入？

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

**小案例 · try 执行边界**　在 try 里先打印 A，再把“？”解析为整数，最后打印 B。若外面的 catch 只记录错误，屏幕只有 A。失败点之后的 B 不会执行。

**小案例 · catch 选择**　把非数字文本传给整数解析器。

```java snippet
try { Integer.parseInt("无"); }
catch (NumberFormatException e) { System.out.print("格式"); }
catch (IllegalArgumentException e) { System.out.print("参数"); }
```

输出 `格式`。异常符合第一个匹配类型后就不再尝试第二个。父类捕获放在前面会让子类分支无法到达。

**小案例 · finally 收尾**　方法提前返回时，收尾动作还做吗？

```java snippet
class Task {
    int read() {
        try { return 7; }
        finally { System.out.print("收尾"); }
    }
}
System.out.println(new Task().read());
```

输出 `收尾7`。方法已经算出返回值，但要先执行 finally，调用方才拿到 7。

**小案例 · 异常流程对照**　把打印动作放在不同位置，看看哪几个会发生。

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

**小案例 · 逐项捕获**　三次输入 1、x、3，怎样保住最后一个数？

```java snippet
int sum = 0;
for (String s : new String[]{"1", "x", "3"}) {
    try { sum += Integer.parseInt(s); }
    catch (NumberFormatException e) { continue; }
}
System.out.println(sum);
```

输出 `4`。每次循环单独处理异常，跳过 x 后还会处理 3。把捕获放到整个循环外就只会加到 1。

**小案例 · 整批捕获**　依次处理 1、x、3，在 for 外只包一层 try，出错时在循环外捕获。解析 x 失败就跳离循环，已经加上的 1 不会自动撤销，3 也没有机会加入。

**小案例 · 受检异常**　`new java.io.FileReader("a.txt")` 打开不存在的文件时可能抛出 FileNotFoundException。写在一个既不捕获也不声明异常的方法里，编译就不能通过。

**小案例 · 非受检异常**　方法只写 `int n = Integer.parseInt("茶");` 可以编译，运行时却会抛出 NumberFormatException。编译器没有强制要求捕获它。

**小案例 · throws 声明传播**　方法 `void copy() throws java.io.IOException` 声明可能把读写失败交给调用者。调用它的普通方法若既不捕获也不声明传播，编译就不能通过。throws 本身不会制造异常。

**回到坏账行**　四行价格为 1200、待补、−50、800。规则是跳过格式错误和负数，最终应计入 2000 分。

假如整个 for 都放在同一对 try 花括号内，第二行失败时控制流跳到循环外的 catch。处理完也不会自动回到第三行，因此累计只到 1200。这适合发现第一处错误就停止的要求。若要整批成功才生效，还应先在临时结果中验证所有行，或用事务一起提交。跳出循环本身不会撤销第一行已经产生的写入。

文件不存在也属于失败，但这时根本取不到任何一行。`IOException` 这类受检异常通常需要捕获或在方法声明中用 `throws IOException` 告知调用者。`throws` 写明可能传播的异常，`throw` 出现在执行路径中，真正抛出一个异常对象。金额解析失败和负数校验抛出的两类异常属于运行时异常，编译器不强制处理。是否能够继续导入，仍要按数据要求决定。

## 自检与推演

**把“待补”改成空字符串，程序会少检查一行吗？** 空串仍占数组中的一格，解析会失败，finally 仍会运行，最后仍打印 `4 2000`。

**改为只有成功时才增加 checked 会怎样？** 第二行出错后 checked 仍为 1，第三行会再次报告第 2 行。可以另加一个计数器专门表示成功数。下一课把数组换成文件，观察失败时谁负责关闭读取器。

## 延伸核对

参考菜鸟教程的[异常处理](https://www.runoob.com/java/java-exceptions.html)和[文件与 I/O](https://www.runoob.com/java/java-files-io.html)。核对 [NumberFormatException 的继承关系](https://docs.oracle.com/javase/8/docs/api/java/lang/NumberFormatException.html)。
