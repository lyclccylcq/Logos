# Java 8 Lambda：从匿名类到行为参数

## 先理解“把行为传进去”

一个筛选函数可以固定遍历过程，却把“什么算符合条件”作为参数。Java 用接口表达这份可调用契约，Lambda 提供实现。它不是随意放在任何位置的独立函数值，编译器需要通过目标函数式接口判断参数与返回值类型。

下面代码可保存为 `LambdaLesson.java`，在 JDK 8 或更新版本编译运行。先预测每行输出，再执行 `javac LambdaLesson.java` 与 `java LambdaLesson`。

```java
import java.util.Arrays;
import java.util.List;
import java.util.function.Predicate;

public class LambdaLesson {
    static long count(List<Integer> values, Predicate<Integer> rule) {
        long result = 0;
        for (Integer value : values) {
            if (rule.test(value)) result++;
        }
        return result;
    }
    public static void main(String[] args) {
        List<Integer> values = Arrays.asList(1, 2, 3, 4, 5);
        Predicate<Integer> even = new Predicate<Integer>() {
            @Override public boolean test(Integer n) { return n % 2 == 0; }
        };
        System.out.println(count(values, even));
        System.out.println(count(values, n -> n % 2 == 0));
        System.out.println(count(values, n -> n > 3));
    }
}
```

三行均输出 `2`。第一种写法用匿名类提供 `test` 的实现；第二种用 Lambda 提供同一行为；第三种替换判断规则，遍历器无需改变。这里抽象的是变化的行为，不能仅理解成“少写几行代码”。

## 语法与类型怎样对应

`n -> n % 2 == 0` 左边是参数，右边是返回表达式。多条语句要使用语句块；需要返回值时写 `return`。例如 `(a, b) -> { int sum = a + b; return sum; }`。参数类型通常可由目标接口推断，但重载和类型信息不足时，可能需要明确类型或中间变量。

函数式接口只有一个抽象方法，`default` 与静态方法不计入这一数量；与 `Object` 公共方法相对应的方法还要按规范判断。`@FunctionalInterface` 帮助编译器核对设计意图，不是让任意多方法接口变成函数式接口的魔法开关。

## 捕获外部变量不等于共享状态安全

Lambda 可以读取有效 final 的局部变量，含义是它没有被再次赋值。被捕获的是引用时，引用不能重新赋值不等于对象内部不可变。向外部 `ArrayList` 添加元素仍然是副作用，并行执行时需要另外处理同步与结果汇集。

`this` 的含义也不同：Lambda 中的 `this` 来自外围上下文，而匿名类有自己的实例 `this`。把匿名类机械替换成 Lambda 前，应检查行为和作用域是否真的相同。

## 方法引用是另一种表达同一调用的写法

当 Lambda 只是调用某个已有方法时，可考虑方法引用：`Integer::parseInt` 可对应接收字符串并返回整数的函数，`System.out::println` 可对应输出一个参数的消费者，`ArrayList::new` 可对应构造器调用。仍需要先知道目标接口签名，不能只根据双冒号猜参数数量。

## 自检与推演

把筛选条件改成“奇数且大于 2”，先用一条 Lambda，再用两个 Predicate 组合。解释为何给 `rule` 重新赋值和改变 `values` 内部元素是两件不同的事。再尝试在 Lambda 中修改捕获的局部计数器，观察编译器为什么拒绝。

## 延伸核对

[Java 8 Lambda 教程](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html) · [Java 8 方法引用](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)
