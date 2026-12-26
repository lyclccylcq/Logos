# 条件语句 if、else 与 switch

## if 和 else 怎样选择语句

**小案例 · if 条件**　`int n = 1; if (n > 2) n = 9;` 结束后 n 仍为 1。条件不成立，赋值语句不会执行。

**小案例 · else 备选分支**　气象台报雨时只走一条分支。

```java snippet
boolean rain = true;
if (rain) System.out.println("带伞");
else System.out.println("不用带伞");
```

输出 `带伞`。条件为真，else 后的语句会跳过。

**小案例 · 分支赋值**　`int fee; if (free) fee = 0;` 中假设 free 是运行时给定的布尔值。若接着打印 fee，编译器会拦住，因为 free 为假时还没有价格。先给 fee 赋原价可补齐这条路径。

**回到结账**　布尔表达式只能告诉我们折扣条件是否成立。现在要把这次判断变成一个实际结果。定价 1200 分的书，符合条件收 600 分，其余情况收 1200 分。一次扫码只应该选中一个价格。

`if` 后面的圆括号里写布尔表达式。结果为真，执行第一对花括号中的语句。结果为假，若有 `else` 就执行它对应的语句。两条路径走完后都会回到整个条件语句之后，下面的打印代码只要写一次。

保存为 `OneBook.java`，执行 `javac OneBook.java` 和 `java OneBook`。先只看第三本书，后面再让计算机重复这段操作。

```java
public class OneBook {
    public static void main(String[] args) {
        int price = 1200;
        int i = 3;
        boolean member = true;
        int due;
        if (member && i % 3 == 0) {
            due = price / 2;
        } else {
            due = price;
        }
        System.out.println(due);
    }
}
```

条件里 `3 % 3` 等于 0，且 member 为真，due 得到 600，输出 `600`。改成普通顾客时只走第二条路，输出 `1200`。如果删掉整个 else，编译器会发现有一条路径走到打印时 due 还没赋值。可以先写 `int due = price;`，只在满足折扣条件时改价。

## 多个条件同时成立时怎么办

**小案例 · else if 优先级**　95 分同时满足两个门槛，最终拿哪一档？

```java snippet
int score = 95;
if (score >= 90) System.out.println("金");
else if (score >= 80) System.out.println("银");
```

输出 `金`。命中第一档后就不再检查下一档。把 80 分放在前面会提前选中银奖。

**小案例 · 独立 if**　两个条件都成立会怎样？

```java snippet
int score = 95, bonus = 0;
if (score >= 90) bonus += 2;
if (score >= 80) bonus += 1;
System.out.println(bonus);
```

输出 `3`。两个 if 分别判断，两次加分都会发生。

**回到赠书**　一本原价 1200 分的书既是赠品又符合会员半价，免费规则应该先命中。

```java
int price = 1200, i = 3, due;
boolean gift = true, member = true;
if (gift) {
    due = 0;
} else if (member && i % 3 == 0) {
    due = price / 2;
} else {
    due = price;
}
```

即使第三本也符合半价条件，首个条件已经成立，程序会跳过后面两个分支。若拆成两个互相独立的 if，后一次赋值就可能覆盖前一次的 0。

## 用 switch 匹配固定选项

**小案例 · case 匹配**　`int key = 1;` 时，`switch (key) { case 1: System.out.print("水"); }` 打印“水”。key 为 2 时找不到匹配分支，没有输出。

**小案例 · default**　`switch (9) { case 1: break; default: System.out.print("?"); }` 输出问号。9 没有匹配项，所以进入默认分支。

**小案例 · break 与贯穿**　如果匹配之后没退出，后面的标签还会重新判断吗？

```java snippet
switch (1) {
    case 1: System.out.print("甲");
    case 2: System.out.print("乙"); break;
}
```

输出 `甲乙`。匹配 1 后一直执行到 break。给第一行加上 break 才会只打印甲。

**小案例 · 按键选择**　按 2 号键为什么只出茶？

```java snippet
int key = 2;
switch (key) {
    case 1: System.out.print("水"); break;
    case 2: System.out.print("茶"); break;
    default: System.out.print("无效");
}
```

输出 `茶`。找到匹配值后开始执行，break 让程序离开 switch，避免接着执行 default。

**回到价签**　收银员在原价、半价、赠书中选一个标签，程序据此决定应付金额。

```java
int price = 1200, due;
String tag = "HALF";
switch (tag) {
    case "FREE": due = 0; break;
    case "HALF": due = price / 2; break;
    default: due = price;
}
```

执行到匹配的 case 后，`break` 让程序离开 switch。其他非空标签走 default。原先由多个条件组合得到资格时，直接写 if 更容易看清判断过程。

## 自检与推演

**删掉 HALF 末尾的 break 会怎样？** 先赋值 600，又继续执行 default，把 due 写回 1200。只看有没有进入 HALF 还不够，要跟到最后一次赋值。

## 延伸核对

[Java 教程 · if 与 else](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/if.html) · [switch 语句](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/switch.html)
