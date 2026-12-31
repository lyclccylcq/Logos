# 从一个空目录启动 Spring 工程

## 基本原理

服务可能要用别的对象完成工作。这样的对象叫它的依赖。把依赖放在构造方法参数里，调用方就能决定用哪一个实现。Spring 可以接管对象的创建和组装。我们用同一个“笔记加前缀”的需求看清交接点。

## 先认出谁把对象交给谁

假设 Label 接口有一个 `format(String text)` 方法。手工运行时可以写 `Label shortLabel = text -> "note: " + text;`，再把它传给构造方法。实物工程还传入一个操作数据库的对象 db，第一遍只看 `new NotesService(label, db)` 的第一个参数。调用方能换 label，服务本身不必知道实现名字。

## 从空目录启动

1. 下载 notes-spring 并解压。运行 `java -version` 和 `mvn -v`，确认 Maven 能找到 JDK 21。缺少 Maven 时按[安装步骤](https://maven.apache.org/install.html)解压二进制包，把 bin 目录加到 PATH 后重新开终端。
2. 进入**直接包含 pom.xml 的目录**。运行 `mvn -q compile exec:java`。第一次需要联网获取 Maven Central 依赖。这个程序没有网页，命令输出完就正常退出。
3. 先找 `1 created`、`2 initialized`、`3 note: A` 和 `7 closed`。中间三行是后续事务课的实验，暂时只记录数字。没有 pom.xml 时检查是否还要进入下一层目录。下载失败先核对网络与错误中的依赖名。

## 只让当前终端找到 Maven

如果上一步已经看见第 7 行，可以跳过这里。假设 JDK 21 已安装，可执行程序在 JDK 的 bin 目录中。先从文件管理器复制 JDK 根目录和解压后的 Maven 根目录，下面两处引号里的路径都要换成自己的实际值。路径里有空格也保留引号。

| 核对顺序 | macOS 或 Linux 常用终端 | Windows PowerShell |
| --- | --- | --- |
| 让工具找到 JDK | `export JAVA_HOME="/实际/JDK目录"` | `$env:JAVA_HOME = "C:/实际/JDK目录"` |
| 把 Maven 命令放到查找路径前面 | `export PATH="/实际/Maven目录/bin:$PATH"` | `$env:Path = "C:/实际/Maven目录/bin;$env:Path"` |
| 检查结果 | `mvn -v` | `mvn -v` |

macOS 的 JDK 根目录常以 Contents/Home 结尾。确认 JAVA_HOME 下能找到 bin 和 javac。看 mvn 输出中实际的 Java 版本和路径，符合要求后在这个终端进入有 pom.xml 的目录，重做第 2 步。关掉终端后这些临时设置会消失。

## 只改一行再运行

在 src/main/java/notes 下打开 Config.java。将 `@Qualifier("shortLabel")` 改成 `@Qualifier("longLabel")`，保存后再次执行同一命令。第 3 行应变为 `3 study note: A`。恢复原来的选择。再打开 App.java 找出 getBean 那一行，指出在哪里取到了已经组装好的服务。

## 延伸核对

[Maven 安装和验证](https://maven.apache.org/install.html) · [Spring · 构造器注入](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html) · [Spring · 嵌入式数据库](https://docs.spring.io/spring-framework/reference/data-access/jdbc/embedded-database-support.html)
