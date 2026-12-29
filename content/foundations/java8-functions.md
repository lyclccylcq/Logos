# 常用函数式接口与组合

## 基本原理

函数式接口只要求实现一个抽象方法，可以用它给一段操作指定类型。`java.util.function` 提供常用函数式接口。先判断是否需要输入，再判断是否返回结果。`T` 代表输入类型，`R` 代表结果类型。

## 创建与调用

导入 `java.util.function.*` 后，可以用 Lambda 或方法引用初始化。

| 用途 | 初始化 | 调用与结果 |
| --- | --- | --- |
| 判断 | `Predicate<String> ok = s -> !s.isEmpty();` | `ok.test("A")` 得到 `true` |
| 转换 | `Function<String, Integer> len = String::length;` | `len.apply("AB")` 得到 `2` |
| 执行动作 | `Consumer<String> log = System.out::println;` | `log.accept("A")` 打印 A，无返回值 |
| 提供结果 | `Supplier<String> name = () -> "A";` | `name.get()` 得到 `"A"` |

只处理基本类型时可以使用 `IntPredicate`、`IntConsumer` 等专用接口来避免装箱。

## 组合操作

```java snippet
Function<Integer, Integer> add = n -> n + 1;
Function<Integer, Integer> twice = n -> n * 2;
System.out.println(add.andThen(twice).apply(3));
```

输出 `8`。`add.andThen(twice)` 先加一再翻倍。`add.compose(twice)` 先翻倍再加一，输入 3 得到 7。（需导入 `java.util.function.*`）

两个判断可以用 `p.and(q)` 或 `p.or(q)` 组合。前者在 `p` 为假时跳过 `q`，后者在 `p` 为真时跳过 `q`。`p.negate()` 对判断结果取反。

## 延伸核对

参考菜鸟教程的 [函数式接口](https://www.runoob.com/java/java8-functional-interfaces.html)。

[Java 8 java.util.function](https://docs.oracle.com/javase/8/docs/api/java/util/function/package-summary.html) · [Function 组合规则](https://docs.oracle.com/javase/8/docs/api/java/util/function/Function.html)
