# 一次装配与两次失败

准备 JDK 21 和 Maven 3.8.5 或更新版本。先打开终端执行 `mvn -v`，确认使用的 Java 是 21。切换到包含 pom.xml 的目录，运行 `mvn -q compile exec:java`。首次编译需要联网从 Maven Central 获取依赖。本例是命令行程序，使用独立 H2 内存数据库，不开放端口，不连接外部业务库。

| 顺序 | 预期输出 | 解释 |
| --- | --- | --- |
| 1 | created | 构造方法接到格式化函数和数据库访问对象 |
| 2 | initialized | 容器初始化回调建表 |
| 3 | note: A | 按 shortLabel 装配 |
| 4 | commit = 1 | A 正常写入 |
| 5 | rollback = 1 | 通过代理插入 B 后抛异常，回滚 |
| 6 | self call = 2 | 普通类内调用没有触发新的代理事务，C 已由数据库自动提交 |
| 7 | closed | 容器正常关闭 |

从 src/main/java/notes/App.java 开始阅读。把 Config.java 的 @Qualifier 参数从 shortLabel 改为 longLabel 再运行，只有第 3 行应改为 study note: A。接着可暂时移除 @Qualifier，核对两个候选都匹配时的启动错误，最后恢复。

此例专门使用普通 Spring Framework 的代理事务。没有引入 Spring Boot。第 6 步是反例，真实需求中将有事务边界的动作交给另一个受管对象并从外部调用。

## 再看一组循环依赖

在同一目录执行 mvn -q -Dwiring=true compile exec:java。入口改走 Wiring.java。程序故意让两个应用上下文创建失败，Spring 可能打印两次警告。先找 before refresh: definition=true, instance=false，然后依次找 fields, early reference refused: rejected、fields, early reference allowed: same instance、constructor cycle: rejected。实验已经捕获并检查预期的失败，Maven 应正常结束。

这里只比较 Spring Framework 的普通单例字段与直接构造器依赖。请把开关留在独立实验上下文，不要在真实项目中靠放开循环依赖掩盖错误。再运行最初的命令，仍应看到原有七行。
