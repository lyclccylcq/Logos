# 条件语句 if、else 与 switch

## 基本原理

分支决定哪段代码会执行。`if` 接受布尔条件，`switch` 适合把一个值与多个固定选项匹配。用一组 `if / else if / else` 时，从上到下只执行第一个命中的分支。

## 条件判断

```java snippet
int n = 8;
String result;
if (n > 0) {
    result = "正数";
} else if (n < 0) {
    result = "负数";
} else {
    result = "零";
}
System.out.println(result);
```

输出 `正数`。如果多个条件都可能成立而且需要分别处理，就写多个独立的 `if`。只在两个值之间选择时，可以用 `n > 0 ? "正数" : "非正数"`。

## 匹配固定选项

```java snippet
int key = 2;
switch (key) {
    case 1: System.out.println("A"); break;
    case 2: System.out.println("B"); break;
    default: System.out.println("未知");
}
```

输出 `B`。这里用 Java 8 的写法。`case` 指定候选值，`break` 退出 `switch`，`default` 在没有匹配项时执行。去掉第二个 `break`，程序会接着打印“未知”。

## 延伸核对

[Java 教程 · if 与 else](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/if.html) · [switch 语句](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/switch.html)
