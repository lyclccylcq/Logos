# 对象引用与方法的值传递

## 基本原理

引用是能让程序找到对象的值。多个变量可以持有指向同一对象的引用。`b = a` 复制这个值，两个变量此时指向同一对象。对引用使用 `==` 可以判断它们是否指向同一对象或是否都为 `null`。

## 创建与共享对象

```java snippet
int[] a = {1};
int[] b = a;
b[0] = 2;
System.out.println(a[0] + " " + (a == b));
```

输出 `2 true`。这里只有一个数组。执行 `b = new int[]{3};` 后，`b` 指向另一个数组，`a[0]` 仍为 2。要先判断对象是否存在，可用 `a != null`。

## 给方法传递引用

Java 始终按值传参。传入对象时，形参得到引用值的副本。

```java program
class Change {
    static void update(int[] x) {
        x[0] = 4;
        x = new int[]{9};
    }
    public static void main(String[] args) {
        int[] a = {1};
        update(a);
        System.out.println(a[0]);
    }
}
```

输出 `4`。第一步通过 `x` 写入共享数组。第二步只让形参 `x` 指向新数组。若要让调用方改用新数组，可以返回新引用，再由调用方赋值。

## 哪一层被复制了

`final int[] a = {1};` 固定的是变量指向的数组。`a[0] = 8;` 仍可执行，`a = new int[]{2};` 则不能通过编译。判断两个数组是否共享，请画出每个引用指向的位置。

把两层数组 `int[][] a = {{1}};` 的外层复制为 `int[][] b = a.clone();`。写入 `b[0][0] = 9;` 后，a 也看得到 9，因为内层数组仍共享。普通类在支持 Cloneable 的条件下常通过 `super.clone()` 请求按字段进行浅复制，再按需要复制内部可变对象。嵌套对象的独立性需要验证。

[Object.clone 的约定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#clone())

## 延伸核对

参考菜鸟教程的[对象和类](https://www.runoob.com/java/java-object-classes.html)。

[dev.java：对象与类](https://dev.java/learn/classes-objects/) · [Java 语言规范：方法调用](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.12)
