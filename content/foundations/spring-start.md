# Spring 怎样把依赖交给服务

## 基本原理

服务可能要用别的对象完成工作。这样的对象叫它的依赖。把依赖放在构造方法参数里，调用方就能决定用哪一个实现。Spring 可以接管对象的创建和组装。我们用同一个“笔记加前缀”的需求看清交接点。

## 先认出谁把对象交给谁

假设 Label 接口有一个 `format(String text)` 方法。手工运行时可以写 `Label shortLabel = text -> "note: " + text;`，再把它传给构造方法。例如构造函数还接收一个操作数据库的对象 db，第一遍只看 `new NotesService(label, db)` 的第一个参数。调用方能换 label，服务本身不必知道实现名字。

## 从启动到拿到服务

假设配置类 Config.java 声明了 shortLabel、longLabel 两种格式策略，还有负责保存的对象 db。启动时容器先读取定义，再按依赖关系创建需要的对象。服务由容器提供，调用方只需向它索取已经组装好的服务。

## 构建工具与容器的分工

项目中的依赖有两层含义。Maven 处理的是项目使用哪些库，Spring 容器处理的是服务引用哪些具体对象。

| 问题 | 对应层次 |
| --- | --- |
| 找不到某个库里的类 | 构建与运行时的类路径 |
| 类存在，却没有合适的对象 | 容器中的对象定义与选择条件 |
| 同类型的对象有两个 | 确定想注入哪一个 |

例如 mvn 是调用 Maven 的命令名。即使项目已经构建成功，也可能在容器创建服务时才发现可选对象不唯一。

## 只替换一种格式策略

两种实现都能接收 A。shortLabel 返回 note: A，longLabel 返回 study note: A。通过 @Qualifier 指明选哪一个。若只换策略，前缀会改变，但不会凭空增加一条数据库记录。这正是把变化隔离在接口背后的意义。

## 延伸核对

[Spring · 构造器注入](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html) · [Spring · 嵌入式数据库](https://docs.spring.io/spring-framework/reference/data-access/jdbc/embedded-database-support.html)
