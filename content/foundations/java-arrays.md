# 数组的声明、下标与遍历

## 基本原理

数组把同一类型的元素按位置排列，创建后长度固定。下标从 0 开始，长度为 `n` 时，允许访问的位置满足 `0 <= i && i < n`。

## 初始化

`int[] a = new int[3];` 创建三个元素，默认都是 0。已知初始值时可直接写 `int[] a = {2, 4, 6};`。布尔数组的默认值是 `false`，引用类型数组的默认值是 `null`。

## 读写与遍历

```java snippet
int[] a = {2, 4, 6};
a[1] = 5;
int sum = 0;
for (int x : a) sum += x;
System.out.println(a.length + " " + sum);
```

输出 `3 13`。`a[1]` 是第二项。`a.length` 是字段，不加括号。增强 `for` 依次读取各项，给局部变量 `x` 重新赋值不会写回数组。要修改各项可写 `for (int i = 0; i < a.length; i++) a[i]++;`。

## 复制与边界

`int[] b = a;` 复制引用，修改 `b[0]` 也会改变 `a[0]`。要独立修改数组，用 `a.clone()` 或 `java.util.Arrays.copyOf(a, 5)`。后者指定新长度，多出的整数位置补 0，对象数组只复制元素引用。

`new int[0]` 长度为 0，没有下标 0。`null` 表示没有数组对象，连 `length` 也不能访问。取末项之前先检查 `a != null && a.length > 0`。

## 延伸核对

参考菜鸟教程的[数组](https://www.runoob.com/java/java-array.html)和[循环结构](https://www.runoob.com/java/java-loop.html)。核对 [Arrays 工具类](https://docs.oracle.com/javase/8/docs/api/java/util/Arrays.html)中的复制和输出方法。
