# 异常处理与异常传播

## 基本原理

异常表示操作未能正常完成。抛出异常后，程序跳过当前路径的剩余语句，沿调用链查找匹配的 `catch`。找到后执行处理逻辑，未捕获的异常继续向调用方传播。

## 捕获与清理

```java snippet
try {
    int n = Integer.parseInt("x");
    System.out.print(n);
} catch (NumberFormatException e) {
    System.out.print("格式错误");
} finally {
    System.out.println("，结束");
}
```

输出 `格式错误，结束`。转换失败后跳过了 `print(n)`。多个 `catch` 按顺序匹配，具体异常写在父类型前面。正常离开或因异常、返回语句离开 `try` 时都会执行 `finally`。避免在其中返回，以免覆盖已有结果或异常。

## 抛出与声明

- `throw new IllegalArgumentException("n 必须非负");` 立即抛出一个异常对象。
- `void read() throws IOException` 在方法声明中说明调用方可能收到的异常。受检异常要捕获或声明继续抛出。
- `RuntimeException` 及其子类等属于非受检异常，编译器不强制捕获或声明。
- 批量处理时，想跳过一项后继续，就在循环体内捕获该项的异常。把 `catch` 放在整个循环外，发生异常时会退出循环。

## 从报错定位出错步骤

Throwable 下有 Error 和 Exception 两支。Error 常表示运行环境或资源出了严重问题。RuntimeException 及其子类、Error 及其子类都不受编译器强制捕获检查。遇到受检的 IOException 需要处理或声明，处理不了时别直接吞掉。

| 可复现的错误 | 首先核对 |
| --- | --- |
| NumberFormatException | 要转成数字的字符串 |
| NullPointerException | 接收调用的引用有没有值 |
| ArrayIndexOutOfBoundsException | 下标是否在 0 到长度减一之间 |
| ArithmeticException | 整数除数是否为零 |
| ClassCastException | 对象的实际类型是否符合强制转换 |

## 延伸核对

参考菜鸟教程的[异常处理](https://www.runoob.com/java/java-exceptions.html)和[文件与 I/O](https://www.runoob.com/java/java-files-io.html)。核对 [NumberFormatException 的继承关系](https://docs.oracle.com/javase/8/docs/api/java/lang/NumberFormatException.html)。
