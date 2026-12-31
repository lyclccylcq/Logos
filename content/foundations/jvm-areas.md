# 运行时内存、元空间与启动参数

## 基本原理

JVM 规范描述程序运行所需的逻辑区域。堆保存对象和数组，方法区保存类的结构等信息，两者由线程共享。每条线程有自己的程序计数器和虚拟机栈，还可能用到本地方法栈。实际布局由虚拟机实现决定。

## 画出谁共享哪块内存

主线程和工作线程各画一摞栈帧。让两边的局部变量都引用同一个数组。数组只画一次。再把类型定义放到共享的方法区。方法返回时对应的帧会退出，只要另一条路径仍强引用数组，它仍可用。给其中一个局部变量加 final 只限制再次赋值。

在 HotSpot 的 JDK 8 及以后版本，类元数据主要放在本地内存的元空间。永久代是旧实现的术语。不能把规范中的方法区等同于某个版本里的一块固定物理内存。

## 读一次自己的虚拟机参数

在终端执行 `java -version`，先记录提供者和版本。再在本机的 HotSpot 21 执行下行，只启动一个短暂的练习进程。

```sh
java -Xms32m -Xmx64m -XshowSettings:vm -version
```

`-Xms` 设初始堆大小，`-Xmx` 设上限。输出中查 Max. Heap Size，通常接近 64M，具体排版以本机为准。`-Xss` 涉及单个线程栈，`-XX:MaxMetaspaceSize` 限制元空间。`-X`、`-XX` 选项依赖实现和版本，不要把练习值搬到其他进程。

## 分开认版本、实现和启动选项

打开终端，先运行 `java -version`。常见的 8、11、17、21 是 JDK 发布版本。Temurin 是发行版名称，HotSpot 和 OpenJ9 描述实现。JVM 规范定义怎样解释类文件、执行指令和组织运行时区域。JDK 包含运行环境以及 javac、javap、jcmd 等工具。不能把一个实现的所有参数当成规范要求。

| 在什么位置写 | 例子 | 先查什么 |
| --- | --- | --- |
| 启动器常规选项 | -version、-cp | 使用什么版本、从哪里找类 |
| 非标准选项 | -Xmx64m、-Xss1m | 堆上限、线程栈大小 |
| HotSpot 调优选项 | -XX:+UseG1GC | 此版本能否选择该收集器 |
| 统一日志选项 | -Xlog:gc | 输出哪类运行事件 |

运行 `java -Xmx64m Observe` 时参数要放在类名前。放在类名后面时通常成了应用参数。用 notes-jvm 的 Observe 及第二个终端核对，不要只相信写在脚本里的值。

## 元空间紧张时先看谁在增加

下载 notes-jvm，按 README 运行 Observe。用第二个终端对这次练习的进程号执行 `jcmd PID GC.heap_info`。一次实测里，堆总量为 65536K，元空间一行分别显示 used 380K、committed 576K 和 reserved 1114112K。最后一个数是预留地址空间，不能把它当作当前真正使用量加到堆上。

反复创建加载器，每次都定义许多类，再用长期存活的集合留住它们，可能使相关元数据不能释放。用 `jcmd PID VM.classloader_stats` 比较同类加载器和类的数量。`-XX:MaxMetaspaceSize` 限制上限，`-XX:MetaspaceSize` 与触发元数据相关回收的初始阈值有关。后者不能当作固定初始分配量。先消除错误的持有关系，再评估上限是否适合。

[启动器参数](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html) · [诊断命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)

## 延伸核对

[JVMS 21 · 运行时区域](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5) · [HotSpot 调优指南](https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html) · [JDK 21 · java 命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html)
