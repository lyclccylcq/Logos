# 用接口传递行为

## 从一个布尔表达式到一个接口

**小案例 · 布尔判断**　把“大于零”交给另一个人反复使用。

```java snippet
class Positive { boolean accepts(int n) { return n > 0; } }
Positive rule = new Positive();
System.out.println(rule.accepts(-2) + " " + rule.accepts(3));
```

输出 `false true`。判断所需的信息只有一个整数，对外只需约定一个返回布尔值的方法。

**小案例 · 函数式接口**　`interface Gate { boolean allow(int n); }` 只有一个抽象方法。把 `Gate adult = age -> age >= 18;` 放进方法，执行 `adult.allow(17)` 得到 false。接口让不同判断具有同一个入口。

**回到积分**　书店在活动中给部分订单发双倍积分。每笔订单先有一份基础分，活动第一天只给偶数分翻倍，第二天改成只给超过 2 分的订单翻倍。两天都要逐笔检查、给符合条件的订单算积分，再列出获奖结果。能否只替换“符合条件”的判断，保留同一段遍历代码？

判断规则接收一个整数，返回一个布尔值。用 `interface Rule { boolean accepts(int n); }` 把这件事写成约定。收银程序调用 `rule.accepts(n)`，具体算 `n % 2 == 0` 还是 `n > 2`，取决于传进来的对象实现了哪一种判断。

以前传给方法的参数通常是一份数据。这里还传入一个能够执行判断的对象，调用者因此可以选择方法内部使用的行为。

## 同一段遍历，两种判断

**小案例 · 遍历骨架**　从 [2, 4, 6] 依次取数，每次只把当前数交给一次判断函数。即使全不通过，判断函数仍会收到三个数，顺序不变。

**小案例 · 替换规则**　球上写着 1、2、3。逐个查看，按奇数挑得到 1、3，按大于 1 挑得到 2、3。只换判断规则，取球顺序和收集动作都不动。

**回到发积分**　四笔基础分是 1、2、3、4。第一种规则只给偶数翻倍，第二种只给大于 2 的数翻倍，未入选的跳过。

保存为 `Award.java`，运行 `javac Award.java` 和 `java Award`。先看共同的 award 方法，再看两次调用分别传进什么。

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Award {
    interface Rule { boolean accepts(int n); }
    static class Even implements Rule {
        public boolean accepts(int n) { return n % 2 == 0; }
    }
    static class AboveTwo implements Rule {
        public boolean accepts(int n) { return n > 2; }
    }
    static List<Integer> award(List<Integer> scores, Rule rule) {
        List<Integer> points = new ArrayList<>();
        for (int n : scores) {
            if (rule.accepts(n)) points.add(n * 2);
        }
        return points;
    }
    public static void main(String[] args) {
        List<Integer> scores = Arrays.asList(1, 2, 3, 4);
        System.out.println(award(scores, new Even()));
        System.out.println(award(scores, new AboveTwo()));
    }
}
```

## 调用发生在哪一步

**小案例 · 延迟执行**　创建一个会响的按钮，创建时会响吗？

```java snippet
Runnable bell = () -> System.out.print("叮");
System.out.print("就绪");
bell.run();
```

输出 `就绪叮`。赋值时只保存动作，执行 run 才发出声音。

**小案例 · 结果隔离**　一个筛选方法每次都创建空列表。先筛 [1, 2] 中的偶数得 [2]，再筛 [3] 中的偶数得 []。如果复用同一个列表又不清空，第二次就会错留 2。

**回到逐笔判断**　基础分依次为 1、2、3、4。Even 判断偶数，AboveTwo 判断大于 2。每次接受一笔，就把翻倍结果加进列表。

| 基础分 | Even 接受吗 | AboveTwo 接受吗 |
| ---: | --- | --- |
| 1 | 否 | 否 |
| 2 | 是，记 4 | 否 |
| 3 | 否 | 是，记 6 |
| 4 | 是，记 8 | 是，记 8 |

第一行输出 `[4, 8]`，第二行输出 `[6, 8]`。创建 Even 时还没有处理任何分数。进入循环后，每读到一个数，才会调用它的 accepts 方法。每次执行 award 都创建一个新的结果列表，两次结果不会彼此累积。

## 自检与推演

**新规则是基础分至少 3 分，需要修改循环吗？** 不需要。再提供一个实现 Rule 的类，让 accepts 返回 `n >= 3`，把它的实例传给 award 即可。像 Rule 这样只要求实现一个抽象方法的接口，可以用 Java 8 的 Lambda 表达式把规则写得更短。下一节专门看这种写法。

## 延伸核对

[Java 接口](https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html) · [Java 教程中的行为参数示例](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html)
