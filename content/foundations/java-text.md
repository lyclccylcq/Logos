# String 与 StringBuilder

每段短代码都可以单独放进 `main` 方法运行。最后再用一个完整程序整理书店小票。

## 字符、下标与子串

**小案例 · 取出区号**　电话号码 `"010-88"` 里，短横线在哪一格？

```java snippet
String phone = "010-88";
int cut = phone.indexOf('-');
int size = phone.length();
char first = phone.charAt(0);
System.out.println(
    size + " " + first + " " + cut
);
```

输出 `6 0 3`。下标从 0 开始。第一格是字符 `'0'`，短横线占第 4 格，所以下标是 3。找不到时 `indexOf` 返回 −1，截取之前要先处理这种情况。

**小案例 · 截取一段**　要从 `"ABCDE"` 中取出 B 和 C，终点应该填几？

```java snippet
String letters = "ABCDE";
String a = letters.substring(1, 3);
String b = letters.substring(3);
System.out.println(a + " " + b);
```

输出 `BC DE`。`substring(1, 3)` 包含下标 1 和 2，到 3 就停下。省去终点时会一直取到末尾。两段共用边界 3，刚好既不重复也不漏字。

**回到小票**　把 `"空岛,1200"` 看成 7 格。逗号在下标 2，所以 `substring(0, 2)` 取到书名“空岛”，`substring(3)` 跳过逗号取到 `"1200"`。这还是文本，要加 300 分，先用 `Integer.parseInt("1200")` 转为整数。

## split 分割与空字段

**小案例 · 没填的第二栏**　一行有姓名和电话两栏。小林没留电话，导出成 `"小林,"`，还能读出两栏吗？

```java snippet
String line = "小林,";
String[] parts = line.split(",", -1);
int n = line.split(",").length;
System.out.println(
    n + " " + parts.length
    + " " + parts[1].isEmpty()
);
```

输出 `1 2 true`。默认切分会丢掉末尾的空字符串。传入 −1，第二格就会保留，值是空字符串 `""`，因此可以对它调用 `isEmpty()`。

**回到小票**　`"空岛,"` 表示书名已填，价格留空。保留两格才能给它标上“待补价”。`"空岛"` 连逗号都没有，切完只有一格，应该按格式错误处理。

## 字符串的内容比较

**小案例 · 两个人输入同一个名字**　两次输入都得到“阿青”。用两个 `new String` 明确造出两个对象，看看两种比较各问了什么。

```java snippet
String a = new String("阿青");
String b = new String("阿青");
System.out.println(a == b);
```

输出 `false`。对两个引用使用 `==`，问的是它们是否指向同一个对象。这里创建了两个对象。如果改为 `String b = a;`，它们就指向同一个对象了。

**小案例 · 核对口令的文字**　只关心输入的文字是否与提示一致，可以直接比较内容。

```java snippet
String input = new String("出发");
boolean ok = "出发".equals(input);
System.out.println(ok);
```

输出 `true`。`String.equals` 逐一比较字符内容。两个相同的字符串字面量会共享对象，只拿字面量试 `==` 也能得到 `true`，容易把两种判断混淆。

**回到小票**　店员只想找书名为“空岛”的行。假设从文件读出的书名是 `String title = new String("空岛");`，用 `"空岛".equals(title)` 会选中它。书名为“海边”时结果为 `false`，直接跳过这一行。

## String 的不可变性与 StringBuilder

**小案例 · 为什么空格还在？**　给名字加一对方括号，让两端的空格看得见。

```java snippet
String name = " 小林 ";
name.trim();
System.out.println("[" + name + "]");
```

输出 `[ 小林 ]`。`trim()` 返回去掉两端普通空格后的结果。`String` 的内容不能原地改动，这次调用的返回值又被丢掉了，所以打印的仍是原文。

```java snippet
String name = " 小林 ";
String clean = name.trim();
System.out.println("[" + clean + "]");
```

输出 `[小林]`。现在 `clean` 保存了处理结果，`name` 仍保留原来的空格。

**小案例 · 在末尾添字**　想把“早”补成“早安”，直接往同一个 `StringBuilder` 里追加。

```java snippet
StringBuilder word =
    new StringBuilder("早");
word.append("安");
System.out.println(word);
```

输出 `早安`。`append` 改动了 `word` 指向的缓冲区，即使没有重新赋值，新增的字也保留了下来。

**小案例 · 留一份修改前的记录**　假设路线起初只有 A，保存一次文字，再加上 B。

```java snippet
StringBuilder route =
    new StringBuilder("A");
String saved = route.toString();
route.append("B");
System.out.print(saved + " ");
System.out.println(route);
```

输出 `A AB`。`toString()` 把调用那一刻的内容保存成不可变的字符串。之后再改缓冲区，已经取出的 `saved` 仍然是 `"A"`。

**回到小票**　现在只看一张小票的书名栏。先去掉空格，保存书名，再把价格写进报告。

```java snippet
String title = " 空岛 ".trim();
StringBuilder report =
    new StringBuilder();
report.append(title);
String first = report.toString();
report.append(" 1200");
System.out.print(first + " / ");
System.out.println(report);
```

输出 `空岛 / 空岛 1200`。书名里多余的空格已经去掉，`first` 只留书名，`report` 多了价格。把这个做法用到多行报告里，写完第一行就调用 `toString()`，得到的那份记录也不会跟着增加第二行。

## 逐行读取与综合案例

**小案例 · 一次读一行**　把两种颜色分两行写，先问有没有下一行，再取走它。`\n` 表示换行。

```java snippet
String colors = "红\n蓝";
try (Scanner s = new Scanner(colors)) {
    while (s.hasNextLine()) {
        String color = s.nextLine();
        String tag = "[" + color + "]";
        System.out.print(tag);
    }
}
```

输出 `[红][蓝]`。`hasNextLine()` 只检查，`nextLine()` 才取走一行。第二行取完，检查结果变成 `false`，循环结束。（需导入 `java.util.*`）

**回到小票**　收银机每行导出书名、英文逗号和以分为单位的价格。只列出“空岛”，有价格就照写，价格空着就标“待补价”。先约定书名里没有逗号、引号或换行。带转义的正式 CSV 文件需要懂相应格式的解析器。

保存为 `Labels.java`，运行 `javac -encoding UTF-8 Labels.java` 和 `java Labels`。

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

## 自检与推演

**把第二行换成 `"空岛,   "` 呢？** 切分后价格含空格，直接问 isEmpty 为假。先 trim 再问就为真，仍显示待补价。

**如果标题里包含一个补充平面的表情，length() 一定等于肉眼看见的字符数吗？** 不一定。Java 的 String 以 UTF-16 代码单元计长度，一个这样的码点占两个单元。按固定下标截断可能只留下其中一半。需要按码点移动时可用 offsetByCodePoints，显示时还要考虑多个码点合成一个可见字符的情况。

## 延伸核对

参考菜鸟教程的 [String 类](https://www.runoob.com/java/java-string.html)、[split 方法](https://www.runoob.com/java/java-string-split.html)与 [StringBuilder](https://www.runoob.com/java/java-stringbuffer.html)。核对 [Scanner 的读取方法](https://docs.oracle.com/javase/8/docs/api/java/util/Scanner.html)。
