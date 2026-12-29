# 方法的声明、调用与重载

## 基本原理

方法是一段有名字、可以反复调用的代码。定义方法时声明的参数叫形参，调用时传入的值或表达式叫实参。调用时把实参的值交给形参，执行结束后回到调用处。方法可以用 `return` 交回结果，`void` 表示没有返回值。

## 声明与调用

```java program
class Addition {
    static int add(int a, int b) {
        return a + b;
    }
    public static void main(String[] args) {
        int n = add(2, 3);
        System.out.println(add(n, 1));
    }
}
```

输出 `6`。`static` 表示可直接通过类调用，无需创建对象。`int` 是返回类型，`a` 和 `b` 是形参。第一次把 2、3 传进去，返回的 5 赋给 `n`。第二次先算出 6，再交给打印方法。`return` 本身不会打印。

## 传参和重载

- 基本类型参数收到值的副本。修改形参 `a` 不会改动调用处的整数变量。传入数组时复制的是引用，方法可以通过它改动数组元素。
- 同一个类里可以再声明 `add(int a, int b, int c)` 或 `add(double a, double b)`。编译器根据实参个数和类型等信息选择重载。
- 只改形参名字或返回类型不能区分重载。调用实例方法时，先取得对象，再用 `对象.方法名(实参)` 调用。

## 延伸核对

参考菜鸟教程的[Java 方法](https://www.runoob.com/java/java-methods.html)与[方法重载实例](https://www.runoob.com/java/method-overloading.html)。调用过程可以对照 [Java 语言规范中的方法调用](https://docs.oracle.com/javase/specs/jls/se8/html/jls-15.html#jls-15.12)。
