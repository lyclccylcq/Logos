# 先登记，后创建，再找出依赖环

## 基本原理

容器先登记创建对象的规则，再按规则组装依赖。若甲需要乙、乙又需要甲，就出现依赖环。关键问题是走回甲时，甲是否已经有可用的实例，以及容器是否允许在此时交出它。

## 先在创建之前停下

打开 notes-spring 的 Wiring.java。看 inspect 中注册 draft、index 的两行。`registerBean` 先登记两条规则，`getBeanDefinition("draft")` 可以读取定义。`containsSingleton("draft")` 检查已经存在的单例。执行 `mvn -q -Dwiring=true compile exec:java`。在 refresh 之前，两项结果依次是 true、false。第一项是“规则说它是单例”，第二项是“实例是否已有”。

## 走一遍三种结果

| 实验 | 走到哪一步 | 关键输出 |
| --- | --- | --- |
| 两个字段互相需要，禁止提前引用 | Draft 要 Index，Index 又要未完成的 Draft | refused: rejected |
| 相同字段，允许提前引用 | 此时已有 Draft 实例，能给 Index 早期引用 | allowed: same instance |
| 两个构造器互相需要 | Left 构造前要 Right，Right 构造前又要 Left | constructor cycle: rejected |

两条初始化警告来自预期失败。程序还会检查第二组里绕一圈拿到的是同一实例。默认启动命令不带 wiring 参数，仍是七行笔记实验。不要用这一组普通 Spring 单例的结果推断所有代理、原型对象或 Boot 部署都能构成循环。

## 对照三个保存位置

按 Spring Framework 6.2 的实现读。singletonObjects 放已经完成的单例。允许提前暴露时，已实例化的对象可先登记一个取得早期引用的工厂，放在 singletonFactories。创建途中确实有人要用时才调用工厂，结果可放进 earlySingletonObjects 复用。正常完成后才进入常规单例集合并清理早期状态。代理增强还要考虑提前交出的引用与最终对象是否一致。

拿到引用不代表初始化回调都已结束。更容易维护的做法是把互相调用的编排交给第三个服务，或重划依赖方向。画成“协调者 → Draft”和“协调者 → Index”，再重跑启动及行为测试。

## 延伸核对

[Spring 依赖与循环](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html) · [Spring 6.2.15 单例登记实现](https://github.com/spring-projects/spring-framework/blob/v6.2.15/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java) · [Boot 3.5 配置项](https://docs.spring.io/spring-boot/3.5/appendix/application-properties/index.html)
