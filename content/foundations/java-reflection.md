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

## 延伸核对

参考菜鸟教程的[反射](https://www.runoob.com/java/java-reflection.html)与 [getClass 方法](https://www.runoob.com/java/java-object-getclass.html)。核对 [Class.getMethod](https://docs.oracle.com/javase/8/docs/api/java/lang/Class.html#getMethod-java.lang.String-java.lang.Class...-) 与 [Method.invoke](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Method.html#invoke-java.lang.Object-java.lang.Object...-)。
