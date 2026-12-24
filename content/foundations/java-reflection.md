# 导出小票时才选列，程序怎样找到对应方法？

店员希望导出两种表格。盘点时只看书名，收银时还要价格。如果列固定在程序里，直接调用 `book.title()` 或 `book.price()` 就能得到内容。现在表头顺序保存在配置中，程序启动后才拿到一串列名。字符串 `"price"` 怎样变成一次真正的方法调用？

## 先用普通调用写出最小方案

一个直接办法是顺着配置走，遇到 title 就调用 `book.title()`，遇到 price 就调用 `book.price()`。若只有两列，这个办法很好用。改掉方法名却忘了改调用处，编译时就能发现。用传统的 switch 也可以表达这个选择。

```java
switch (column) {
    case "title":
        System.out.println(book.title());
        break;
    case "price":
        System.out.println(book.price());
        break;
    default:
        System.out.println("未知列");
}
```

每个 case 标出从哪里开始执行，break 离开 switch。若删掉第一个 break，遇到 title 时打印完书名还会顺着执行价格那一段。这里假定 column 不为 null。许多常见的配置读取问题都可以先用这种写法说清楚。

## 把方法本身当作可查询的信息

设想一套通用报表程序需要处理许多种行对象，每种对象都能按约定提供公开的无参方法。Java 运行时用 Class 对象描述一个类型。反射允许程序取得这份类型描述，再按名称和参数类型查到一个 Method 对象，最后指定接收者执行它。保存为 `Export.java`，运行 `javac -encoding UTF-8 Export.java` 和 `java Export`。

```java
import java.lang.reflect.Method;

public class Export {
    public static class Book {
        private final String title;
        private final int price;
        Book(String title, int price) {
            this.title = title;
            this.price = price;
        }
        public String title() { return title; }
        public int price() { return price; }
    }

    public static void main(String[] args) throws ReflectiveOperationException {
        Book book = new Book("空岛", 1200);
        Class<?> type = book.getClass();
        String[] columns = {"price", "title", "unknown"};
        for (String column : columns) {
            if (!"title".equals(column) && !"price".equals(column)) {
                System.out.println("未知列");
                continue;
            }
            Method getter = type.getMethod(column);
            Object result = getter.invoke(book);
            System.out.println(result);
        }
    }
}
```

Book 写在 Export 内部，属于静态嵌套类。这里把它放在一起是因为示例只在导出程序中使用它。创建 Book 时不需要先创建一个 Export 实例。如果去掉 static，普通成员内部类的实例还需要关联外部类的实例，在静态 main 中就不能照抄这里的 new 写法。

## 在查找和执行之间停下来

第一轮 column 为 price。`getMethod("price")` 返回这个公开无参方法的描述，到此为止仍未读取任何一本书的价格。调用 `invoke(book)` 才指定要读哪本书。price 方法返回 int，反射调用把它装箱为 Integer，从 Object 类型的变量里仍能打印出 1200。第二轮按相同步骤打印空岛。第三轮列名不在允许范围内，直接打印未知列。

把书换成 `new Book("海边", 800)`，同一个价格方法也能作用于新对象，得到 800。方法描述告诉程序能做什么，接收对象提供这次需要访问的字段。调用有参数的方法还要在查找时准确给出参数类型，例如形参是 int 时用 `int.class`，不能把 `Integer.class` 当成相同的签名。

## 把本来能在编译时发现的错误搬到了哪里？

把 Book 中的 `price()` 改名为 `cents()`，其他地方不变。编译器看到的是一段合法字符串，依然可以编译。运行到第一轮查找时才会遇到 NoSuchMethodException。若方法存在并成功进入，但方法体自己抛出异常，反射调用会用 InvocationTargetException 包装它。前者要核对名称与参数，后者要查看原始原因。示例用 throws 把失败交给调用方，真正的报表程序还应指出失败列并明确导出是否完整。

实际接收配置时要限定允许导出的列，不能把任意输入直接当成可执行的方法名。如果配置只调整两个固定字段的顺序，开头的明确分支就能表达全部需求。反射带来的灵活性要和查找失败的处理成本一起考虑。

## 自检与推演

**把数组顺序改成 title、price、title，会打印什么？** 空岛、1200、空岛。每轮根据当前列查找，重复列也会重复执行。

**想知道导出耗时，该把计时放在哪？** 包住 getMethod 只测到查找。要统计实际取值的耗时，计时要覆盖 invoke，若还要统计格式化和文件写入，应把它们也放入测量范围。用代理统一添加计时时也要先确定这层代理能拦截哪些调用。

## 延伸核对

参考菜鸟教程的[反射](https://www.runoob.com/java/java-reflection.html)与 [getClass 方法](https://www.runoob.com/java/java-object-getclass.html)。核对 [Class.getMethod](https://docs.oracle.com/javase/8/docs/api/java/lang/Class.html#getMethod-java.lang.String-java.lang.Class...-) 与 [Method.invoke](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Method.html#invoke-java.lang.Object-java.lang.Object...-)。
