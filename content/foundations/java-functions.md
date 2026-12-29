# 用接口传递行为

## 基本原理

接口可以为一类操作规定相同的方法签名。把实现该接口的对象作为参数传入，调用方就能选择具体规则。只有一个抽象方法的接口称为函数式接口。

## 定义接口和创建对象

```java program
class Rules {
    @FunctionalInterface
    interface Test { boolean accept(int n); }
    static class Positive implements Test {
        public boolean accept(int n) { return n > 0; }
    }
    static boolean check(int n, Test rule) { return rule.accept(n); }
    public static void main(String[] args) {
        Test positive = new Positive();
        System.out.println(check(3, positive));
    }
}
```

输出 `true`。`new Positive()` 只创建规则对象，执行 `rule.accept(3)` 才真正比较大小。`@FunctionalInterface` 让编译器检查接口是否符合要求。

## 传递和替换规则

`check` 的第一个参数是待判断的数，第二个参数提供判断方法。`check(0, positive)` 返回 `false`，因为 0 不大于 0。

Java 8 起，同一接口也可用 `Test even = n -> n % 2 == 0;` 创建偶数判断规则。调用 `check(0, even)` 返回 `true`。两次调用共用 `check` 的实现，传入的规则不同。

## 延伸核对

[Java 接口](https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html) · [Java 教程中的行为参数示例](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html)
