# for、while 循环与退出条件

## 基本原理

循环按条件重复执行一段代码，这段代码叫循环体。用来记录进度的变量叫循环变量。先确定初始值、继续条件和每轮更新方式。每条继续执行的路径都要有机会让条件变为假，或通过跳转结束循环。

## for 循环

```java snippet
int sum = 0;
for (int i = 1; i <= 3; i++) {
    sum += i;
}
System.out.println(sum);
```

输出 `6`。`int i = 1` 只执行一次。每轮先判断 `i <= 3`，执行循环体，再用 `i++` 加一。`sum += i` 把当前数加到累计值中。

## while 和 do-while

`while` 先检查条件，可能一次都不执行。`do-while` 先执行一次，最后检查条件。

```java snippet
int n = 0;
while (n > 0) n--;
do { n++; } while (n < 0);
System.out.println(n);
```

输出 `1`。第一个循环没有进入，第二个循环执行一次。

## 跳过与退出

- `continue` 跳过本轮剩余语句。普通 `for` 会先跑更新式，`while` 会直接重新判断条件。
- `break` 退出当前循环。`return` 结束整个方法。
- 从 1 遍历到 4，打印前遇到 3 就 `continue`，输出 `124`。换成 `break`，输出 `12`。

## 从两层循环退出

Java 保留了 goto 这个单词，不能用它跳转。普通 `break` 退出最内层对应语句。若要一次离开两层循环，可以把外层写成 `outer: for (int i = 0; i < 2; i++)`，在循环体内的第二个循环遇到目标时写 `break outer;`。如果两层循环都只负责找一个结果，也可以让整个查找方法直接 return。

## 延伸核对

参考菜鸟教程的[条件语句](https://www.runoob.com/java/java-if-else-switch.html)和[循环结构](https://www.runoob.com/java/java-loop.html)。分支、跳转和变量范围可对照 [Java 语言规范中的语句](https://docs.oracle.com/javase/specs/jls/se8/html/jls-14.html)。
