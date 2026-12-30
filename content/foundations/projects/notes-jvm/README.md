# 版本、类型身份与三次观察

使用 HotSpot JDK 21，先检查 java、javac、jcmd 是否来自同一个 JDK。在 notes-jvm 解压目录执行

    javac -encoding UTF-8 Plugin.java Loaders.java Heap.java Observe.java

## 同名不一定同类型

执行 `java Loaders`。前三项是 java.base、true、false。后四项按顺序应为 true、true、false、false。两个新加载器的共同父级是平台加载器，通常看不到练习目录的 Plugin，所以两边各自定义该类。把 getPlatformClassLoader 改成 getSystemClassLoader 后重新编译再运行。在此命令行环境中两边都可以从同一应用加载器拿到 Plugin，后四项全部变为 true。

## 相同总量，不同数组

逐条运行以下命令。不要求日志的编号、次数或暂停与课程完全一样。若终端不认识某个选项，先查所用运行时的版本和实现。

    java -XX:+UseG1GC -XX:G1HeapRegionSize=1m -Xms32m -Xmx32m -Xlog:gc Heap
    java -XX:+UseG1GC -XX:G1HeapRegionSize=1m -Xms32m -Xmx32m -Xlog:gc Heap big

数组有效载荷的累计字节数都是 100663296。最后一份数组长度分别是 131072、786432。第二组的单个对象超过半个区域。先找日志原因中的 Humongous Allocation，再看回收后数值。不要把累计分配量当作同时存活量。

## 看自己的练习进程

终端一启动 `java -XX:+UseG1GC -Xmx64m Observe`。它打印本次的进程编号并运行约一分钟。在终端二把下面每一行的 PID 换成终端一这次打印的数字。仅在这个练习进程还在运行时观察它。不要传其他程序的编号，也不要上传真实进程的快照。

    jcmd PID VM.flags
    jcmd PID GC.heap_info
    jcmd PID Thread.print
    jcmd PID VM.classloader_stats

依次找最大堆、堆和元空间用量、notes-reader 线程的 Observe.calculate、应用加载器统计。线程为了不占满处理器会频繁睡眠，抓到等待是正常结果。终端一应打印 finished = true 后自行退出。若连接超时，确认两个终端在本机同一用户和同一环境，练习进程仍在运行。受管理的环境可能不允许附加诊断，可使用课程中的记录练习。
## 选做，三个模块和一份服务

在 notes-jvm 目录运行以下两行。与之前的顶层 Java 文件相互独立。第一行的 -d out 把三个模块的结果放到 out 目录，第二行指定启动模块与入口类。

    javac -d out --module-source-path modules -m notes.api,notes.provider,notes.app
    java --module-path out -m notes.app/demo.app.Main

预期依次得到 notes.app 和 MODULE。加一条运行命令 `java --module-path out --limit-modules notes.app -m notes.app/demo.app.Main`，限制可观察模块后第二行变成 missing。

在副本中从 modules/notes.app/module-info.java 拿掉 uses 那行。把两条原始命令中的 out 同时改成 out2 并运行。可以编译，运行时出现 ServiceConfigurationError。恢复 uses。另在 modules/notes.api/module-info.java 拿掉 exports 那行，改到新的输出目录 out3 重编，这回编译器就会说明包不可见。恢复 exports 再编译运行。不要拿旧输出目录的运行结果检查新源码。
