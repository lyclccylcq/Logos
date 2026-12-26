# 反射与方法调用

## 直接调用与运行时查找

**小案例 · 直接调用**　已知要数几个字时，写 `"春雨".length()` 就得到 2。若配置到运行时才给出 `"length"`，可以先核对允许的名称，再选择相应方法。

**小案例 · 运行时查找**　把方法名作为字符串传入。

```java snippet
String action = "toUpperCase";
Object result = String.class.getMethod(action).invoke("ab");
System.out.println(result);
```

输出 `AB`。方法名到运行时才用于查找。对外部配置应先检查允许调用的名称。

**小案例 · 允许列表**　假定报表只允许 title 和 price，读到配置 unknown 就返回“未知列”。即使目标类还提供别的公开方法，也不应把任意字符串直接交给反射。

**回到导出表格**　店员希望导出两种表格。盘点时只看书名，收银时还要价格。如果列固定在程序里，直接调用 `book.title()` 或 `book.price()` 就能得到内容。现在表头顺序保存在配置中，程序启动后才拿到一串列名。字符串 `"price"` 怎样变成一次真正的方法调用？

一个直接办法是顺着配置走，遇到 title 就调用 `book.title()`，遇到 price 就调用 `book.price()`。若只有两列，这个办法很好用。改掉方法名却忘了改调用处，编译时就能发现。用传统的 switch 也可以表达这个选择。

```java snippet
class Book {
    String title() { return "空岛"; }
    int price() { return 1200; }
}
Book book = new Book();
String column = "title";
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

输出 `空岛`。column 选中了 title 分支，执行的是 book.title()。

每个 case 标出从哪里开始执行，break 离开 switch。若删掉第一个 break，遇到 title 时打印完书名还会顺着执行价格那一段。这里假定 column 不为 null。许多常见的配置读取问题都可以先用这种写法说清楚。

## Class 与 Method

**小案例 · Class 类型对象**　`Object x = "北";` 虽然变量写作 Object，调用 `x.getClass().getSimpleName()` 却得到 String。getClass 查的是对象在运行时的类型。

**小案例 · Method 方法描述**　知道一个动作叫什么，和执行它是两步。

```java snippet
Class<?> type = "猫".getClass();
java.lang.reflect.Method m = type.getMethod("length");
System.out.println(type.getSimpleName() + " " + m.getName());
```

输出 `String length`。Class 描述类型，Method 描述方法。到这里还没有求长度。

**小案例 · 静态嵌套类**　若顶层类 Outer 中声明 `static class Row {}`，外部用 `new Outer.Row()` 就能创建一行，不必先创建 Outer。去掉 static 后，普通内部类实例要关联外部对象。

**回到报表**　一本 Book 提供 title 和 price 两个公开无参方法，配置决定读取哪一列。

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

## getMethod 与 invoke

**小案例 · getMethod 查签名**　查找字符串按位置取字符的方法。

```java snippet
java.lang.reflect.Method m = String.class.getMethod("charAt", int.class);
System.out.println(m.getName());
```

输出 `charAt`。公开方法的参数类型是 int。查找时传入 Integer.class 不能替代 int.class。

**小案例 · invoke 指定接收者**　找到 length 后，把要处理的字符串交给它。

```java snippet
java.lang.reflect.Method m = String.class.getMethod("length");
System.out.println(m.invoke("春雨"));
```

输出 `2`。getMethod 只按签名查找，invoke 才在指定对象上执行。

**小案例 · 返回值装箱**　`String.class.getMethod("length").invoke("雨")` 得到的 Object 实际是 Integer，值为 1。原本的 int 返回值在反射交付时被装箱。

**回到三列导出**　`Book book = new Book("空岛", 1200);` 代表一册书。依次请求 price、title 和 unknown，只允许前两个列名。

第一轮 column 为 price。`getMethod("price")` 返回这个公开无参方法的描述，到此为止仍未读取任何一本书的价格。调用 `invoke(book)` 才指定要读哪本书。price 方法返回 int，反射调用把它装箱为 Integer，从 Object 类型的变量里仍能打印出 1200。第二轮按相同步骤打印空岛。第三轮列名不在允许范围内，直接打印未知列。

把书换成 `new Book("海边", 800)`，同一个价格方法也能作用于新对象，得到 800。方法描述告诉程序能做什么，接收对象提供这次需要访问的字段。调用有参数的方法还要在查找时准确给出参数类型，例如形参是 int 时用 `int.class`，不能把 `Integer.class` 当成相同的签名。

## 反射调用中的异常

**小案例 · 查找失败**　`String.class.getMethod("size")` 抛 NoSuchMethodException。String 没有公开的无参 size，连要执行的 Method 都尚未取得。

**小案例 · 执行失败**　先用 `String.class.getMethod("charAt", int.class)` 得到方法 m，再执行 `m.invoke("", 0)`。方法已经进入，但空串没有第 0 位，异常被 InvocationTargetException 包装。

**小案例 · 按失败阶段定位**　用 String 查找不存在的 `size()`，查找阶段就抛出 `NoSuchMethodException`。查找 `charAt(int)` 可以成功，但在空串上取第 0 位，invoke 会抛出 `InvocationTargetException`，用 getCause 能看到下标越界。

**回到价格列**　配置指定 price，报表程序在 Book 类型上按这个名字查找公开无参方法。

把 Book 中的 `price()` 改名为 `cents()`，其他地方不变。编译器看到的是一段合法字符串，依然可以编译。运行到第一轮查找时才会遇到 NoSuchMethodException。若方法存在并成功进入，但方法体自己抛出异常，反射调用会用 InvocationTargetException 包装它。前者要核对名称与参数，后者要查看原始原因。示例用 throws 把失败交给调用方，真正的报表程序还应指出失败列并明确导出是否完整。

实际接收配置时要限定允许导出的列，不能把任意输入直接当成可执行的方法名。如果配置只调整两个固定字段的顺序，开头的明确分支就能表达全部需求。反射带来的灵活性要和查找失败的处理成本一起考虑。

## 自检与推演

**把数组顺序改成 title、price、title，会打印什么？** 空岛、1200、空岛。每轮根据当前列查找，重复列也会重复执行。

**想知道导出耗时，该把计时放在哪？** 包住 getMethod 只测到查找。要统计实际取值的耗时，计时要覆盖 invoke，若还要统计格式化和文件写入，应把它们也放入测量范围。用代理统一添加计时时也要先确定这层代理能拦截哪些调用。

## 延伸核对

参考菜鸟教程的[反射](https://www.runoob.com/java/java-reflection.html)与 [getClass 方法](https://www.runoob.com/java/java-object-getclass.html)。核对 [Class.getMethod](https://docs.oracle.com/javase/8/docs/api/java/lang/Class.html#getMethod-java.lang.String-java.lang.Class...-) 与 [Method.invoke](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Method.html#invoke-java.lang.Object-java.lang.Object...-)。
