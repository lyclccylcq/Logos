# Lambda 表达式与方法引用

## 基本原理

Lambda 是可以作为参数传递的一段行为。方法引用用 `::` 直接引用一个匹配的现有方法或构造方法。赋值或传参时需要函数式接口作为目标类型，它决定参数类型和返回类型。创建实例时只保存行为，调用接口方法时才执行。

## 定义和调用

```java snippet
int factor = 2;
IntUnaryOperator scale = n -> n * factor;
System.out.println(scale.applyAsInt(4));
```

输出 `8`。箭头左边的 `n` 是输入，右边的表达式给出返回值。`IntUnaryOperator` 接收一个 `int` 并返回一个 `int`。外部局部变量 `factor` 必须是 `final` 或赋值后没有再改变。（需导入 `java.util.function.*`）

## 常见写法

| 目的 | Lambda | 等价的方法引用 |
| --- | --- | --- |
| 调用静态方法 | `s -> Integer.parseInt(s)` | `Integer::parseInt` |
| 对输入调用实例方法 | `s -> s.length()` | `String::length` |
| 使用已有对象 | `s -> System.out.println(s)` | `System.out::println` |
| 创建对象 | `() -> new StringBuilder()` | `StringBuilder::new` |

无参写 `() -> ...`，多参写 `(a, b) -> a + b`。需要多条语句时用花括号，有返回值就明确写 `return`，如 `n -> { int x = n + 1; return x * 2; }`。

## 这次是谁收到调用

`s -> s.length()` 由调用者稍后传来字符串，可写成 `String::length`。如果已经有字符串 cat，写 `"cat"::length` 就把接收者固定了，执行时无需再提供字符串。运行 notes-java 的 Actions.java，先只看第一行。左边输入 AB 得到 2，右边不再给输入，结果为 3。

单个能推断类型的参数可以省掉括号，如 `s -> s.length()`。显式写类型时需要 `(String s) -> s.length()`。方法引用中类名或已有对象后面都用双冒号。`obj.run()` 表示现在调用，`obj::run` 表示提供一个之后可以调用的行为。

[JLS · Lambda 参数](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.27.1) · [方法引用](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13)

## 延伸核对

参考菜鸟教程的 [Lambda 表达式](https://www.runoob.com/java/java8-lambda-expressions.html)。

[Java 8 Lambda 教程](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html) · [Java 8 方法引用](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)
