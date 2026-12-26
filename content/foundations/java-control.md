# for、while 循环与退出条件

## 循环变量与每轮输入

**小案例 · 循环变量**　`for (int k = 2; k <= 6; k += 2)` 中若只打印 k，就依次看到 2、4、6。每轮的输入由更新式给出。

**小案例 · 跨轮累加**　从 1 加到 3，哪些值要留到下一轮？

```java snippet
int sum = 0;
for (int n = 1; n <= 3; n++) sum += n;
System.out.println(sum);
```

输出 `6`。n 依次为 1、2、3，sum 依次变成 1、3、6。把 sum 放在循环外才能保留累计值。

**回到逐本结账**　要给六本书分别定价，依次改变的只有序号，再把每本的实付金额加到总额里。让计算机反复执行同一段语句，这就叫循环。

约定每本 1200 分，活动只对会员开放。先填出序号、除以 3 的余数和实际价格。

| 第几本 | 余数 | 会员应付 | 普通顾客应付 |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 1200 | 1200 |
| 2 | 2 | 1200 | 1200 |
| 3 | 0 | 600 | 1200 |
| 4 | 1 | 1200 | 1200 |
| 5 | 2 | 1200 | 1200 |
| 6 | 0 | 600 | 1200 |

每行的序号比上一行多 1，直到超过总本数。用 member 表示顾客是否为会员，i 表示当前是第几本。满足 `member && i % 3 == 0` 才打折。只写 `i == 3` 会漏掉第六本。

## for 的初始化、条件与更新

**小案例 · 初始化**　`for (int i = 5; i < 7; i++)` 的循环体若打印 i，会得到 5、6。起点 5 只在进入循环前设置一次。

**小案例 · 循环条件**　`for (int i = 2; i < 2; i++)` 一次也不执行。第一次检查就失败，循环体没有机会改 i。

**小案例 · 更新式**　从 0 开始，每轮打印后执行 `i += 3`，条件是 `i < 7`。打印的是 0、3、6，更新到 9 后退出。

**小案例 · for 执行顺序**　从 3 开始，每次减 1。

```java snippet
for (int n = 3; n > 0; n--) {
    System.out.print(n);
}
```

输出 `321`。起点只设置一次，每轮先检查再打印，最后减 1。减到 0 时检查失败。

**小案例 · return 提前返回**　方法 `void show(int n) { if (n < 0) return; System.out.println(n); }` 在 n 为负时立即结束。调用 `show(-1)` 没有输出，调用 `show(0)` 才打印 0。

**回到书本编号**　有 `int count = 6;` 本书要处理，从 1 扫到 6，编号为 3、6 时会员半价。

读 `for (int i = 1; i <= count; i++)` 时，先把 i 设为 1，这一步只做一次。每轮开始前检查 i 是否小于等于 count。成立时执行花括号里的循环体，结束后 `i++` 给序号加 1，再回到条件检查。条件第一次就不成立时，一轮也不执行。

保存为 `Checkout.java`，执行 `javac Checkout.java` 和 `java Checkout`。先遮住每行输出的最后一列，拿自己的累计数核对。

```java
public class Checkout {
    public static void main(String[] args) {
        boolean member = true;
        int count = 6;
        int total = 0;
        for (int i = 1; i <= count; i++) {
            int due;
            if (member && i % 3 == 0) {
                due = 600;
            } else {
                due = 1200;
            }
            total += due;
            System.out.println(i + " " + due + " " + total);
        }
    }
}
```

```text
1 1200 1200
2 1200 2400
3 600 3000
4 1200 4200
5 1200 5400
6 600 6000
```

`total += due` 把本轮应付金额加到已有总额里。第一轮进入循环时 total 为 0，第三轮进入时已有 2400，算完半价变成 3000。若把 `int total = 0;` 移到循环体开头，每轮都会忘掉前面所有金额。due 却只代表当前这本书，每一轮都需要单独定价。

如果还有“数量不合法，整单不结算”的规定，可以在循环前写 `if (count < 0) { System.out.println("数量有误"); return; }`。把它放在循环体内检查会太迟，负数根本进不了第一轮。若条件互斥，例如先查负数，再查零，余下才是正数，可用 `if ... else if ... else` 让一次只走其中一段。

## 什么时候用 while，什么时候要提前退出？

**小案例 · while 前置检查**　从两次机会开始，每轮用掉一次。

```java snippet
int left = 2;
while (left > 0) {
    System.out.print(left);
    left--;
}
```

输出 `21`。减到 0 后条件变假。起初就是 0 时连第一轮也没有。

**小案例 · do while 后置检查**　条件一开始就不成立会怎样？

```java snippet
int n = 0;
do { n++; } while (n < 0);
System.out.println(n);
```

输出 `1`。先执行一次，再检查是否重复。

**小案例 · break 退出循环**　看到 3 就停止。

```java snippet
for (int n = 1; n <= 4; n++) {
    if (n == 3) break;
    System.out.print(n);
}
```

输出 `12`。到 3 时离开循环，4 也没有机会出现。

**小案例 · continue 跳过本轮**　只跳过 3，后面照常报数。

```java snippet
for (int n = 1; n <= 4; n++) {
    if (n == 3) continue;
    System.out.print(n);
}
```

输出 `124`。3 的打印被跳过，更新式仍然执行，下一轮从 4 开始。

**小案例 · 条件运算符**　`int age = 9; int fee = age < 12 ? 5 : 8;` 让 fee 得到 5。问号前为真时只求左侧候选值。

**小案例 · 两种跳转的配合**　叫号时跳过 2，叫到 4 之前结束。

```java snippet
int n = 0;
while (n < 5) {
    n++;
    if (n == 2) continue;
    if (n == 4) break;
    System.out.print(n);
}
```

输出 `13`。每次先递增，所以跳过 2 后仍能到达 3。遇到 4 就离开整个循环。

**回到余额**　每本书 1200 分，会员的第三本只需 600 分。

已知总本数时，for 把编号的起点、范围和更新写在一起。换个问题，会员带了 3500 分，最多买几本？事先不知道一共能买几本，改用余额驱动循环。这几行可以单独放进 main 运行。

```java
int left = 3500;
int bought = 0;
while (left > 0) {
    int next = bought + 1;
    int due = next % 3 == 0 ? 600 : 1200;
    if (left < due) break;
    left -= due;
    bought++;
}
System.out.println(bought + " " + left);
```

问号前面为真时取 600，否则取 1200。余额依次是 2300、1100、500。买第三本之前只有 1100，却够付半价，所以不能把循环条件写成“至少还剩 1200”。尝试第四本时，`break` 退出整个循环，输出 `3 500`。如果初始余额就是零，while 一次也不执行。`do { ... } while (条件);` 则先执行一轮再检查，更适合至少询问一次的输入流程。

`continue` 只跳过这一轮余下的工作。若余额 500 分而下一本要 1200 分，钱不够时用 continue 跳过扣款和计数，余额和本数都不变，下一轮还会对着同一本书问同一个问题，程序无法结束。判断循环是否可靠时，要找出每条分支靠什么向结束靠近。

## 自检与推演

**会员买七本、普通顾客买七本，各付多少？** 会员前六本 6000 分，再付 1200，共 7200 分。普通顾客七本全价，共 8400 分。把 member 改成 false，检查第三、第六行的价格。

**每本价格不同，循环要改在哪里？** 还可以按编号逐个处理，但不能把 1200 写死。下一课用一个数组让编号找到自己的价格。

## 延伸核对

参考菜鸟教程的[条件语句](https://www.runoob.com/java/java-if-else-switch.html)和[循环结构](https://www.runoob.com/java/java-loop.html)。分支、跳转和变量范围可对照 [Java 语言规范中的语句](https://docs.oracle.com/javase/specs/jls/se8/html/jls-14.html)。
