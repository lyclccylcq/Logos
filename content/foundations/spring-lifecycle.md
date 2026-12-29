# Bean 生命周期与自动配置

## 基本原理

生命周期表示一个 Bean 从创建到退出使用经历的阶段。常见顺序是实例化、注入依赖、调用初始化回调、供其他对象使用、关闭时清理。默认单例作用域下，同一容器内同一 Bean 定义通常复用一个实例。

## 使用生命周期回调

现代 Spring 应用可以用 `jakarta.annotation.PostConstruct` 和 `jakarta.annotation.PreDestroy` 标记回调。`@PostConstruct` 在依赖注入后执行，`@PreDestroy` 可在容器正常关闭时释放受管单例占用的资源。原型作用域对象交给调用方后需自行管理清理。

## 查看自动配置

Spring Boot 会按类路径、配置属性和已注册的 Bean 判断哪些配置适用。使用 `@SpringBootApplication` 的应用通常已启用自动配置。启动时传入 `--debug` 查看条件报告，检查依赖是否存在、属性是否匹配，以及是否已有自定义 Bean。

## 延伸核对

[Spring Boot 自动配置](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html) · [Spring 容器](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
