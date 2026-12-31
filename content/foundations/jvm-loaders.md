# 从类名到真正的定义者

## 基本原理

同一个虚拟机中的普通类由二进制名和定义它的加载器共同识别。一个加载器可能自己定义，也可能把查找委托给别的加载器。先确定谁最终提供类型，才能解释两个同名对象为何可能无法相互转换。

## 跟踪一次委派

在普通 JDK 21 应用中，可先认识引导、平台和应用加载器。默认的父级委派会先检查已经加载的类，再尝试父级，最后才自己查找。模块化之后，平台加载器和应用加载器要结合模块归属和可见范围处理，不能只记一张旧版扩展目录图。

```java program
class WhichLoader {
    public static void main(String[] args) {
        System.out.println(String.class.getClassLoader() == null);
    }
}
```

输出 `true`。在普通 HotSpot 启动中，String 的引导加载器用 null 表示。把 String 改成 WhichLoader 再运行，普通命令行应用由应用加载器加载，预期为 false。平台核心类不能靠项目里放一份同名文件就随意替换。

## 对比两份插件

画两个插件加载器，各自定义一次 `demo.Task`。两个名字一样，类型身份却不同。若两个插件都需要通过 Task 通信，可让它们委派到共同加载器中的接口，各自只定义实现。遇到“类型无法转成同名类型”时先看类的完整名字、定义者和依赖路径。

## 用一个类文件试两种委派

打开 notes-jvm，先编译 Plugin.java 和 Loaders.java。Loaders 在同一目录建两个新加载器，先让它们都把平台加载器当成父级。这个父级通常找不到练习目录内的 Plugin。执行 `java Loaders` 核对四个问题。

| 观察 | 平台父级 | 换成应用父级 |
| --- | --- | --- |
| 第一个加载器再取同名类，仍是同一类型 | true | true |
| 两个加载器拿到的类型名称相同 | true | true |
| 两份类型对象相同 | false | true |
| 第二份类型创建的对象是第一份的实例 | false | true |

第二次把 getPlatformClassLoader 改成 getSystemClassLoader 后重新编译。此时同一应用加载器能提供 Plugin，两边都拿到它定义的类。只查“谁发起请求”容易漏掉这个差异。

## 模块改变了哪些判断

从 JDK 9 起，内置加载器要结合模块归属查找类，旧扩展加载器的位置由平台加载器承接。有些类由指定模块的加载器提供，不能简化成每一次都沿一条固定的父链从头到尾搜索。模块之间还要考虑可读性、导出的包和供反射使用的开放范围。requires 表示依赖，exports 指定对外的包，opens 可让对应包按声明对深层反射开放。

练习中的 String 属于 java.base，应用本身从普通类路径启动，位于未命名模块。自建一个叫 String 的类可以放在自己命名的包里。试图把它当成平台的 java.lang.String 会受到模块包归属、平台类加载和受保护包定义等限制。即使只是为了同名练习，也应使用自己的包。

[模块化与内置加载器](https://openjdk.org/jeps/261) · [ClassLoader](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html) · [模块声明](https://docs.oracle.com/javase/specs/jls/se21/html/jls-7.html#jls-7.7)

## 将“找不到”拆成三个可以验证的错误

选做 notes-jvm 的 modules 练习。notes.api 提供 Label 接口，notes.provider 提供 Plain 实现，notes.app 通过 ServiceLoader 查找。读各自的 module-info.java，沿 README 的命令编译到 out，再启动。正常输出为 notes.app 和 MODULE。

| 只改变一项 | 到哪一步出问题 | 解释 |
| --- | --- | --- |
| 从接口模块去掉 exports | 编译 | 另两个模块看不到接口所在包 |
| 从调用模块去掉 uses | 运行时调用服务发现 | 模块没有声明使用该服务，触发 ServiceConfigurationError |
| 运行时只允许应用和它所需的模块等 | 程序能运行但显示 missing | 例子里的提供模块不在本次可观察范围，找不到实现 |

提供者用 provides 和 with 声明具体实现。应用只需依赖接口并声明所用服务，普通调用不必直接创建实现类。三种变化在 JDK 21 的命令行环境可分别重现。每次都恢复上一处修改，使用新的输出目录。

[ServiceLoader 模块约定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ServiceLoader.html) · [javac 编译模块](https://docs.oracle.com/en/java/javase/21/docs/specs/man/javac.html)

## 延伸核对

[JVMS · 创建与加载](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html#jvms-5.3) · [JDK 21 · ClassLoader](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html)
