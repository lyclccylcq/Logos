# 接口与动态代理

## 调用方、代理对象和真实对象

**小案例 · 目标对象**　`Runnable bell = () -> System.out.print("响");` 定义实际动作。直接调用 bell.run() 得到“响”，还没有任何中转步骤。

**小案例 · 调用方**　方法 `void start(Runnable task) { task.run(); }` 只负责发起请求。传入一个打印 7 的任务就看到 7，调用者不需要知道任务内部使用什么实现。

**小案例 · 代理转发**　`Runnable target = () -> System.out.print("响");` 提供真实操作。再定义 `Runnable proxy = () -> { System.out.print("登记"); target.run(); };`，调用 proxy.run() 得到“登记响”。

**小案例 · 三种角色配合**　访客把请求交给门卫，门卫登记后按铃。访客只需要知道怎样请求，真正发声的仍是门铃。去掉登记，铃声应该不变。

**回到读取价格**　通过反射可以找到指定的方法，再把调用交给目标对象。店里需要在每次读取价格时留下一条记录。若价格、书名、库存三个方法都要记录，是否必须把相同的打印语句写进三个方法？先用一个方法观察怎样把记录工作放在调用的入口。

定义 `Price` 接口，只声明 `cents()`。真实对象负责返回 1200。代理对象也实现这个接口，所以收银程序可以照常调用 `cents()`。调用先到达代理，代理把方法和参数交给处理器，处理器决定如何调用真实对象，以及返回前还要做什么。

先在纸上写下调用方向。收银程序调用代理，代理进入处理器，处理器调用真实对象。价格沿相反的方向返回。真实对象只知道自己要给出价格。

## 让一次调用经过处理器

**小案例 · InvocationHandler**　假设收到的调用是 run，处理器用 `method.getName()` 取得文字 run。若它只记录名字后返回 null，并没有调用目标，日志里会有 run，实际动作却没发生。

**小案例 · 创建动态代理**　拿到接口 Runnable、能看到它的类加载器和一个打印“收到”的处理器后，交给 Proxy.newProxyInstance。创建时还没有输出，首次调用代理的 run 才打印“收到”。

**小案例 · 转交真实方法**　给 Runnable 的 run 加一个提示，随后把调用交给原对象。

```java snippet
Runnable task = () -> System.out.print("响");
Runnable proxy = (Runnable) java.lang.reflect.Proxy.newProxyInstance(
    task.getClass().getClassLoader(), new Class<?>[]{Runnable.class},
    (p, method, params) -> {
        System.out.print(method.getName());
        return method.invoke(task, params);
    });
proxy.run();
```

输出 `run响`。处理器先读出方法名，再在真实对象 task 上调用。若对代理自己重复调用，就会再次进入处理器。

**回到价格代理**　Price 接口只有 cents 方法，真实对象返回 1200。让处理器在转交前后各打印一条记录。

保存为 `PriceProxy.java`，运行 `javac PriceProxy.java` 和 `java PriceProxy`。第一条打印语句直接使用真实对象，第二次才经过代理。

```java
import java.lang.reflect.*;

public class PriceProxy {
    public interface Price { int cents(); }
    static class Book implements Price {
        public int cents() { return 1200; }
    }

    public static void main(String[] args) {
        Price book = new Book();
        System.out.println(book.cents());
        InvocationHandler log = new InvocationHandler() {
            public Object invoke(Object proxy, Method method, Object[] args)
                    throws Throwable {
                System.out.println("before " + method.getName());
                Object result = method.invoke(book, args);
                System.out.println("after " + method.getName());
                return result;
            }
        };
        Price view = (Price) Proxy.newProxyInstance(
                Price.class.getClassLoader(), new Class<?>[]{Price.class}, log);
        System.out.println(view.cents());
    }
}
```

`new InvocationHandler() { ... }` 在创建对象的同时提供接口实现。`newProxyInstance` 接收类加载器、要实现的接口列表和处理器，运行时才创建实现接口的代理，因此称为动态代理。

## 按输出追踪调用路径

**小案例 · 正常返回次序**　一个求和方法算 `2 + 3`。代理先记“开始”，拿到 5 以后记“结束”，调用者才打印结果。依次看到“开始、结束、5”，中间的计算本身没有打印。

**小案例 · 失败路径**　处理器先记“开始”，目标方法随后抛出异常。若“结束”只写在调用的下一行，就不会出现。移到 finally 才能在异常离开时也记录收尾。

**回到结账输出**　book 是价格为 1200 分的真实对象，view 是它的代理。先直接读取一次，再经代理读取一次。

第一行直接打印 `1200`。调用 `view.cents()` 时，处理器先打印 `before cents`。`method.invoke(book, args)` 把调用交给 book，取得结果，随后打印 `after cents`。最后将结果交还调用方，才出现第二个 `1200`。

这里把 after 写在 invoke 成功之后。如果被调用的方法抛出异常，它不会执行。想记录所有退出情况就需要用上异常课的 finally。示例只追踪成功调用，省略了应用中对目标异常的解包和转换。

## 自检与推演

**把 `method.invoke(book, args)` 的 book 换成 proxy 为什么不对？** proxy 是刚才拦截这次调用的代理。再次调用它会重新进入同一个处理器，无法到达真正返回价格的 Book。代理只接管经过它的调用，手里的 book 仍可直接使用。

## 延伸核对

[Proxy 的创建与调用](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/Proxy.html) · [InvocationHandler 的方法参数](https://docs.oracle.com/javase/8/docs/api/java/lang/reflect/InvocationHandler.html)
