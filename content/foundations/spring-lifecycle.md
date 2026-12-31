# Bean 生命周期与自动配置

## 基本原理

生命周期表示一个 Bean 从创建到退出使用经历的阶段。常见顺序是实例化、注入依赖、调用初始化回调、供其他对象使用、关闭时清理。默认单例作用域下，同一容器内同一 Bean 定义通常复用一个实例。

## 使用生命周期回调

现代 Spring 应用可以用 `jakarta.annotation.PostConstruct` 和 `jakarta.annotation.PreDestroy` 标记回调。`@PostConstruct` 在依赖注入后执行，`@PreDestroy` 可在容器正常关闭时释放受管单例占用的资源。原型作用域对象交给调用方后需自行管理清理。

## 查看自动配置

Spring Boot 会按类路径、配置属性和已注册的 Bean 判断哪些配置适用。使用 `@SpringBootApplication` 的应用通常已启用自动配置。启动时传入 `--debug` 查看条件报告，检查依赖是否存在、属性是否匹配，以及是否已有自定义 Bean。

## 读同一个实例的三次记录

在 NotesService.java 中分别找到构造方法、init、close。构造方法把 label 和 db 存入字段后记录 1。容器在依赖可用时调用带 PostConstruct 的 init 建表并记录 2。App 中的 try 结束，关闭容器时调用 PreDestroy，最后一条是 7。若第二条不出现，先确认对象经过容器创建、回调注解所在包与框架版本一致。

如果两个构造器互相要求对方先创建，第一步就无解。某些可提前暴露引用的单例属性注入路径可能绕过该环，仍受容器设置、作用域和代理限制。先拆出共同依赖，避免依靠部分初始化的对象。

## 从公共概念回到方法名

对照 Spring 6.2 的典型普通单例路径。getBean 请求对象，尚无可用实例时进入创建流程。doCreateBean 中的 createBeanInstance 负责创建，populateBean 处理属性依赖，initializeBean 完成相应感知回调和初始化处理。构造器依赖在实例化阶段就要解析。实际代理或工厂路径会有差异。

初始化前的后置处理阶段可以触发 PostConstruct。接着是相应的 afterPropertiesSet 和自定义初始化方法。初始化后处理器还可能交出代理。正常关闭时对受管理单例执行相应的 PreDestroy、DisposableBean.destroy 或自定义销毁回调。没有实现某个接口就不会凭空多一条日志。将这张顺序表和练习的第 1、2、7 条对照。

[生命周期扩展](https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html) · [后置处理器](https://docs.spring.io/spring-framework/reference/core/beans/factory-extension.html)

## 延伸核对

[Spring Boot 自动配置](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html) · [Spring 容器](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
