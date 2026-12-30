# 让 Spring Boot 自动发现笔记标签

进入解压后的 notes-boot 目录，用 `mvn -v` 确认 Maven 3.8.5+ 和 JDK 21。运行 `mvn package`。首次需联网下载依赖。工程只在本机建立测试上下文，不启动网络服务。若显示找不到项目，先检查当前目录是否有 pom.xml。

1. pom.xml 固定 Spring Boot 3.5.10。为便于第一次阅读，Starter 把依赖、示范接口和配置放在一个包里。Label.java 定义一个把文字变成标签的操作。
2. LabelConfiguration.java 仅在类可见且开关允许时生效。没有用户提供的 Label 才注册默认实现。
3. 在 src/main/resources/META-INF/spring 中找到名字以 AutoConfiguration.imports 结束的文件。里面只有一行完整类名。配置类在测试应用包以外，测试靠这份入口发现它。
4. 在 StartupTest.java 找到四个测试。runner 每次创建单独上下文。带 FilteredClassLoader 的测试模拟环境里找不到 Label。其他测试分别检查默认行为、用户提供实现和显式关闭开关。

输出次序可能不同。应出现以下四条，汇总为 Tests run: 4, Failures: 0, Errors: 0, Skipped: 0。

```text
default = note: A
user = custom: A
missing class = absent
disabled = absent
```

target 下的 label-spring-boot-starter-1.0.jar 是库，交给别的应用依赖，没有独立启动入口。本实验通过工程内的测试应用消费它的配置，未发布到仓库。

## 改坏再修好

复制一份未运行过的工程。仅清空 imports 文件中的那一行，保持文件存在。执行 `mvn test`。预期只有 defaultIsAvailable 失败，因为没有自定义对象时应得到的默认标签也消失了。另三个测试要求用户实现生效或要求没有默认实现，仍能通过。把完整类名 learn.boot.LabelConfiguration 写回原处，再运行一次检查全部恢复。如果你在已经编译过的副本里实验，可以用 `mvn clean test` 清掉该示例的旧构建输出。
