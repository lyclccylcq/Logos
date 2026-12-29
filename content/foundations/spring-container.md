# Spring 容器与依赖注入

## 基本原理

Spring 容器负责创建和连接应用中的对象。由容器管理的对象叫 Bean。对象工作时需要其他对象，这种关系叫依赖。依赖注入指由外部把所需对象传进来。

## 注册和获取对象

在已配置 Spring 的项目中，用 `@Configuration` 标记配置类，用 `@Bean` 标记创建对象的方法。也可以在扫描范围内用 `@Component` 标记需要管理的类。

已有配置类 `Config` 时，可用 `new AnnotationConfigApplicationContext(Config.class)` 创建容器，调用 `context.getBean(Service.class)` 按类型取得对象。自己创建的容器用完要关闭。Spring Boot 应用一般由启动过程创建容器。

## 注入依赖

让服务类在唯一的构造方法里声明依赖，例如 `Service(Repository repo)`。容器会查找匹配的 Bean 并传入。候选有多个时用 `@Qualifier` 指定目标，或用 `@Primary` 声明首选项。单元测试可以直接传入测试替身。

## 延伸核对

[Spring 容器与 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
