# 反射与方法调用

## 基本原理

反射让程序在运行时查询类型和成员。`Class` 表示一个运行时类型，`Method` 描述一个方法。方法名已知且能直接调用时，写 `s.substring(1)` 更清晰，编译器也能检查参数。

## 获取类型与方法

```java snippet
String s = "ABC";
Class<?> type = s.getClass();
Method method = type.getMethod("substring", int.class);
String result = (String) method.invoke(s, 1);
System.out.println(result);
```

输出 `BC`。`s.getClass()` 取得对象的运行时类型。已知类型可以写 `String.class`。`getMethod` 按方法名和参数类型查找公开方法，`int.class` 对应参数 `int`，与 `Integer.class` 不同。（需导入 `java.lang.reflect.*`）

## 调用与常见异常

- `method.invoke(s, 1)` 的第一个参数是接收调用的对象，其后才是实参。静态方法可以传 `null` 作为接收者。基本类型的返回值会装箱。
- `NoSuchMethodException` 表示没有找到匹配的公开方法，先核对名字和签名。
- `IllegalAccessException` 表示当前调用者没有相应的访问权限。`InvocationTargetException` 包装目标方法抛出的异常，用 `getCause()` 取出原因。

示例所在方法可声明 `throws ReflectiveOperationException`。若从外部输入选择要调用的方法，应只允许事先确定的类型和方法。

## 三种入口

已知类型写 `String.class`。已有字符串 s 就用 `s.getClass()`。运行时拿到可信的全限定类名，可以用 `Class.forName("java.lang.String")`，这个重载还会请求初始化。再用 getMethod 找成员、invoke 调用。只想让编译器检查普通调用时，直接写方法名更清楚。

## 顺着类型再走一步

已知 `String.class`，用 `String.class.getSuperclass()` 查直接父类，会得到 Object 的类型信息。用 `getDeclaredMethods()` 看当前类声明的方法，包含非公开方法，却不包括单纯从父类继承来的方法。`getMethods()` 则侧重公开可见的方法，包括继承来的公开方法。

也可以用 `getDeclaredFields()` 看当前类声明的字段，用 `getDeclaredConstructor()` 找无参构造器。能读到元数据，不代表普通调用一定有权访问。判断一个结果时分开说“查到哪个成员”和“这次调用能否成功”。

[Class 的成员查询](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Class.html)

## 延伸核对

参考菜鸟教程的[反射](https://www.runoob.com/java/java-reflection.html)与 [getClass 方法](https://www.runoob.com/java/java-object-getclass.html)。核对 [Class.getMethod](https://docs.oracle.com/javase/8/docs/api/java/lang/Class.html#getMethod-java.lang.String-java.lang.Class...-) 与 [Method.invoke](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Method.html#invoke-java.lang.Object-java.lang.Object...-)。
