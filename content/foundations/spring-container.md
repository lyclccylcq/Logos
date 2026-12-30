# Spring 容器与依赖注入

## 基本原理

Spring 容器负责创建和连接应用中的对象。由容器管理的对象叫 Bean。对象工作时需要其他对象，这种关系叫依赖。依赖注入指由外部把所需对象传进来。

## 注册和获取对象

在已配置 Spring 的项目中，用 `@Configuration` 标记配置类，用 `@Bean` 标记创建对象的方法。也可以在扫描范围内用 `@Component` 标记需要管理的类。

已有配置类 `Config` 时，可用 `new AnnotationConfigApplicationContext(Config.class)` 创建容器，调用 `context.getBean(Service.class)` 按类型取得对象。自己创建的容器用完要关闭。Spring Boot 应用一般由启动过程创建容器。

## 注入依赖

让服务类在唯一的构造方法里声明依赖，例如 `Service(Repository repo)`。容器会查找匹配的 Bean 并传入。候选有多个时用 `@Qualifier` 指定目标，或用 `@Primary` 声明首选项。单元测试可以直接传入测试替身。

## 观察候选和作用域

在练习工程的 Config.java 暂时去掉 `@Qualifier("shortLabel")`。以同一命令启动时应看到 `expected single matching bean but found 2: shortLabel,longLabel`。先确认同时注册了两份 Label，恢复限定符再启动。容器负责组装，构造器负责接收。依赖注入是控制反转的一种具体方式。

BeanDefinition 是描述“如何创建”的登记信息，含类型、工厂方法、作用域等。默认 singleton 是同一个容器内同一个定义复用一份实例。prototype 通常在每次请求这个 Bean 时创建新的实例。支持 Web 作用域的容器还可让 request 跟随一次请求、session 跟随一次会话。作用域不保证对象中的可变字段线程安全。

[Spring · 作用域](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html)

## 把组装前的清单想清楚

扫描发现 @Component、配置方法上的 @Bean、显式导入配置或直接调用 registerBean 都可以在容器中登记创建信息。定义可在实例创建之前被读取或调整。把已经创建的对象手工注册为单例则要注意初始化和销毁回调由谁负责。

Web 应用还可以有 application 和 websocket 等作用域。把 prototype 直接注入长寿的单例，只在组装该单例时取得一次依赖。若要每次使用都不同，需在使用点再获取，例如按需提供者。把同一对象取两次，先判断是“重新请求这个 Bean”还是“读取同一个字段”。

## 延伸核对

[Spring 容器与 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
