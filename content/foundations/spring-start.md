# 从一个空目录启动 Spring 工程

## 基本原理

服务可能要用别的对象完成工作。这样的对象叫它的依赖。把依赖放在构造方法参数里，调用方就能决定用哪一个实现。Spring 可以接管对象的创建和组装。我们用同一个“笔记加前缀”的需求看清交接点。

## 先认出谁把对象交给谁

假设 Label 接口有一个 `format(String text)` 方法。手工运行时可以写 `Label shortLabel = text -> "note: " + text;`，再把它传给构造方法。实物工程还传入一个操作数据库的对象 db，第一遍只看 `new NotesService(label, db)` 的第一个参数。调用方能换 label，服务本身不必知道实现名字。

## 从空目录启动

1. 下载 notes-spring 并解压。运行 `java -version` 和 `mvn -v`，确认 Maven 能找到 JDK 21。缺少 Maven 时按[安装步骤](https://maven.apache.org/install.html)解压二进制包，把 bin 目录加到 PATH 后重新开终端。
2. 进入**直接包含 pom.xml 的目录**。运行 `mvn -q compile exec:java`。第一次需要联网获取 Maven Central 依赖。这个程序没有网页，命令输出完就正常退出。
3. 先找 `1 created`、`2 initialized`、`3 note: A` 和 `7 closed`。中间三行是最后一课的事务实验，暂时只记录数字。没有 pom.xml 时检查是否还要进入下一层目录。下载失败先核对网络与错误中的依赖名。

## 只改一行再运行

在 src/main/java/notes 下打开 Config.java。将 `@Qualifier("shortLabel")` 改成 `@Qualifier("longLabel")`，保存后再次执行同一命令。第 3 行应变为 `3 study note: A`。恢复原来的选择。再打开 App.java 找出 getBean 那一行，指出在哪里取到了已经组装好的服务。

## 延伸核对

[Spring · 构造器注入](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html) · [Spring · 嵌入式数据库](https://docs.spring.io/spring-framework/reference/data-access/jdbc/embedded-database-support.html)
