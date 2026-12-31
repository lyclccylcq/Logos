# 从显式装配读懂 Spring Boot 自动配置

## 基本原理

Spring Boot 的自动配置会先检查项目里有什么，再决定是否提供默认对象。用户可以自己提供实现来覆盖某些默认行为。Starter 负责把常用依赖组合给使用者，实际组装还得由配置代码完成。

## 手推一次条件报告

在[容器练习](#/library/read-foundation-spring-container)里用过的 notes-spring 使用普通 Spring Framework，明确指定 Config.class。下面在纸上换成 Boot 3 应用。假设 Label 自动配置需要先满足 `@ConditionalOnClass(Label.class)`，提供默认实现的方法再检查 `@ConditionalOnMissingBean(Label.class)`。

| 接口类存在 | 已有自定义对象 | 默认实现 |
| --- | --- | --- |
| 否 | 无 | 不启用 |
| 是 | 无 | 可以创建 |
| 是 | 有 | 退让，使用已有对象 |

若还有开关条件，先核对属性实际取值和缺省行为。在使用 Boot 的应用中启动时传 `--debug` 能看到条件评估线索。普通 Spring 工程不会凭这个参数获得 Boot 的报告。

## 按发布物整理入口

为 Boot 3 编写一份 `@AutoConfiguration` 类，用条件保护默认 Bean。在 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 中逐行列出自动配置类的全名。Starter 的依赖里加入这份配置及所需库。用 ApplicationContextRunner 至少验证默认生效、用户已有实现和缺少类三种情况。遇到对象创建失败，先按报告找第一个不满足的条件。

## 条件在什么时候生效

普通 Spring 的 `@Conditional` 把注册决定交给条件对象。可以在配置类或创建 Bean 的方法上使用。让条件的 matches 在读取到“允许添加标签”时返回 true，容器才继续处理相应定义。它作用在登记阶段。运行中的业务请求是否有权限，仍需在处理请求时判断。

Boot 为常用场景提供组合注解。在 notes-boot 的 LabelConfiguration 中，类上要求 Label 可见，属性 notes.enabled 为 true 或没有设置。方法上再要求当前没有 Label 实例的匹配定义。要预测结果，先看类的门槛，再看具体方法。

[Spring 6.2 条件注解](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/context/annotation/Conditional.html)

## 验证四种启动结果

下载 notes-boot。另开一个目录，按随包说明运行 `mvn package`。从 pom.xml 看 Starter 带来哪些依赖，再看 Label.java 的格式化接口和 LabelConfiguration.java 的条件。测试里启用自动配置，没有主动导入标签配置。Boot 能否找到它，取决于打包的入口文件。

| 改动 | 测试应该观察到什么 |
| --- | --- |
| 不声明自己的标签 | 只有一个 Label，格式化 A 得到 note: A |
| 应用先提供自定义标签 | 只有一个 Label，输出 custom: A，没有 defaultLabel |
| FilteredClassLoader 模拟缺少标签类 | 正常启动，没有默认标签 |
| 传入 notes.enabled=false | 容器没有 Label |

一次实测四项都通过。在新副本中清空 imports 文件再跑，只有 defaultIsAvailable 失败。其余三种情况本来就不依赖那个默认对象的存在。恢复文件里的一行 `learn.boot.LabelConfiguration` 再测。只看“能启动”会漏掉这类错误。

[Spring Boot 3.5 · 编写和测试自动配置](https://docs.spring.io/spring-boot/3.5/reference/features/developing-auto-configuration.html)

## 延伸核对

[Spring Boot · 自定义自动配置与 Starter](https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html) · [自动配置诊断](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)
