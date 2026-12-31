# 返回之前的清理与断言

## 基本原理

异常传播、正常返回都可能离开一个代码块。finally 用来安排离开前要做的事。断言用于开发时核对内部假设。外部输入是否合法、文件是否打开等问题，必须在正常执行路径中处理。

## 跟踪一次返回

```java program
class ExitOrder {
    static int read() {
        int n = 7;
        try { return n; }
        finally { n++; System.out.print("A"); }
    }
    public static void main(String[] args) {
        System.out.println(read());
    }
}
```

输出 `A7`。先取出待返回的 7，再执行 finally。此时改变局部变量不会重算先前的返回表达式。如果进程被强制结束，就不能保证清理代码有机会执行。

## 名字相近的三件事

final 限制赋值、重写或继承。finally 属于异常处理。finalize 是已经弃用并计划移除的旧终结机制，不能用来保证及时关闭文件。可关闭资源优先使用下一课的 try-with-resources。

`assert n >= 0;` 适合检查内部“计数不应为负”的假设。默认可能关闭，运行 `java -ea ExitOrder` 才要求启用应用断言。把该语句插入 n 初始化之后再改成负数试一次。校验用户输入请显式判断并报告错误。

## 故意让 finally 抹掉一次结果

单独编译 notes-java 中的 Exit.java，执行 `java Exit`。先输出 try finally 9，随后是 end。try 里已经求出了 7，finally 自己又 return 9，这次突然结束覆盖了先前的返回。它同样可能盖住一个还没传出去的异常。上一个示例的 finally 只改局部变量，两个结果要分开解释。

再执行 `java -ea Exit`。这次程序在检查 n 是否为 7 时抛出 AssertionError，打印不到 end。删掉 finally 中的 `return 9;`，重新编译并用相同选项运行，结果是 try finally 7 和 end。

assert 适合检查程序内部本应成立的条件。默认可能不启用，所以不要把必需的赋值、权限判断、请求参数校验或清理操作放在断言表达式里。

[try 与 finally 的完成顺序](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.2) · [断言语句](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.10)

## 延伸核对

[JLS · try 与 assert](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html) · [JEP 421](https://openjdk.org/jeps/421)
