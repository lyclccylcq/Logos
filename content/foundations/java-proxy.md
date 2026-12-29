# 接口与动态代理

## 基本原理

代理是替其他对象接收调用的对象。JDK 动态代理会在运行时创建一个实现指定接口的对象。通过代理调用接口方法时，调用先进入调用处理器 `InvocationHandler`。处理器可以在转发前后加操作，也可以自行计算返回值。

## 创建与调用代理

用 `Runnable` 作为接口。目标对象在运行时打印 B，处理器先打印 A。

```java snippet
Runnable target = new Runnable() {
    public void run() { System.out.print("B"); }
};
InvocationHandler handler = (proxy, method, params) -> {
    System.out.print("A");
    return method.invoke(target, params);
};
Runnable wrapped = (Runnable) Proxy.newProxyInstance(
    target.getClass().getClassLoader(), new Class<?>[]{Runnable.class}, handler);
wrapped.run();
```

输出 `AB`。`newProxyInstance` 依次接收类加载器、接口数组和处理器。返回值要转换成调用方使用的接口类型。（需导入 `java.lang.reflect.*`）

## 转发方法和结果

`(proxy, method, params) -> { ... }` 是处理器的简写。三个参数分别是代理对象、被调用的方法和实参数组。无参调用的 `params` 可以为 `null`。

`method.invoke(target, params)` 把调用交给真实对象，返回值再交给调用方。把接收者写成 `proxy` 会再次进入处理器。直接调用 `target.run()` 则只打印 B。若目标方法抛出异常，可捕获 `InvocationTargetException` 后用 `getCause()` 获取原异常。

## 延伸核对

[Proxy 的创建与调用](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Proxy.html) · [InvocationHandler 的方法参数](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/InvocationHandler.html)
