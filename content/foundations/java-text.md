# String 与 StringBuilder

收银机导出的每一行用英文逗号隔开书名和以分为单位的价格。第一行写的是 `" 空岛 , 1200 "`，第二行的书名也是空岛，价格却空着。我们要去掉多余的空格，找出这本书，并告诉店员哪行需要补价格。先约定书名里没有逗号、引号或换行。带转义的正式 CSV 文件需要懂相应格式的解析器。

## 字符、下标与子串

先只看字符串 `"空岛,1200"`。它的 `length()` 为 7，编号从 0 到 6。`charAt(0)` 取第一个代码单元，得到字符 `'空'`。`indexOf(',')` 返回第一次找到的下标 2。`substring(0, 2)` 从 0 开始，停在 2 前，得到书名。`substring(3)` 从逗号后一格取到结尾，得到文本 `"1200"`。拿它与 300 做加法之前还要转换成整数。

为什么右端不包含在内？两段相邻区域 `[0, 2)` 和 `[2, 7)` 刚好拼回原文，中间不重复也不漏，长度分别是右端减左端。若找不到逗号，indexOf 返回 −1。这时要先处理格式错误，不能把 −1 当作正常下标。

## split 分割与空字段

下面让 Scanner 从程序里准备好的字符串逐行读取，这样每次运行输入都相同。`\n` 在 Java 字符串里表示换行。用 `hasNextLine()` 先询问有没有下一行，`nextLine()` 才真正取走它。保存为 `Labels.java`，运行 `javac -encoding UTF-8 Labels.java` 和 `java Labels`。

```java
import java.util.Scanner;

public class Labels {
    public static void main(String[] args) {
        String source = " 空岛 , 1200 \n空岛,\n海边,800";
        StringBuilder report = new StringBuilder();
        try (Scanner rows = new Scanner(source)) {
            while (rows.hasNextLine()) {
                String row = rows.nextLine();
                String[] fields = row.split(",", -1);
                if (fields.length != 2) continue;
                String title = fields[0].trim();
                if (!"空岛".equals(title)) continue;
                String price = fields[1].trim();
                report.append(title).append(" ");
                report.append(price.isEmpty() ? "待补价" : price);
                report.append('\n');
            }
        }
        System.out.print(report.toString());
    }
}
```

第一行切出 `" 空岛 "` 和 `" 1200 "`。两端都是普通空格，trim 后得到“空岛”和“1200”。第二行切出 `"空岛"` 和空串，后者仍然存在，可以调用 isEmpty。第三行标题不同，continue 让程序直接开始检查下一行。最后打印两行。

```text
空岛 1200
空岛 待补价
```

试把 `split(",", -1)` 改成 `split(",")`。默认行为会去掉结果末尾的空字符串，第二行现在只有一个字段，长度检查把它跳过，店员再也看不到待补价提醒。分隔参数按正则表达式解释，若改用竖线分隔，还要在 Java 源码里写成 `"\\|"` 以匹配竖线本身。

## 字符串的内容比较

写下 `String a = new String("空岛"); String b = new String("空岛");`。两次 new 建立了不同对象，所以 `a == b` 为 false，`a.equals(b)` 为 true。若只拿两个相同字面量试，字符串常量可能共享同一个对象，恰好比较相等，很难暴露错误。用打字输入的书名做内容判断，应选 equals。

## String 的不可变性与 StringBuilder

再看 `row.trim()`。String 的内容一旦建立就不会原地改变，只调用而不接住返回值，row 仍保持原样。报告不断增加内容，于是上例用同一个 StringBuilder 反复 append，直到输出才取出字符串。若第一行写完调用 `toString()` 留一份记录，再追加第二行，那份记录仍然只有第一行。

## 自检与推演

**把第二行换成 `"空岛,   "` 呢？** 切分后价格含空格，直接问 isEmpty 为假。先 trim 再问就为真，仍显示待补价。

**如果标题里包含一个补充平面的表情，length() 一定等于肉眼看见的字符数吗？** 不一定。Java 的 String 以 UTF-16 代码单元计长度，一个这样的码点占两个单元。按固定下标截断可能只留下其中一半。需要按码点移动时可用 offsetByCodePoints，显示时还要考虑多个码点合成一个可见字符的情况。

## 延伸核对

参考菜鸟教程的 [String 类](https://www.runoob.com/java/java-string.html)、[split 方法](https://www.runoob.com/java/java-string-split.html)与 [StringBuilder](https://www.runoob.com/java/java-stringbuffer.html)。核对 [Scanner 的读取方法](https://docs.oracle.com/javase/8/docs/api/java/util/Scanner.html)。
