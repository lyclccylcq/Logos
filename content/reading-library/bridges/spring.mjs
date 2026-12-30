// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-hb-java-c73c9c81cfb012",
    [
      ["spring-start", "先认出谁把对象交给谁"],
      ["spring-container", "注入依赖"],
    ],
    "构造函数只收一个仓库对象，生产时由容器提供，单测直接传替身。哪里发生了控制权变化？",
    "对象自身无需负责寻找或创建仓库，组装交给外部体现控制反转。外部把仓库从构造器传进去是依赖注入的一种做法。",
  ],
  [
    "read-hb-java-4e5399753d717c",
    [
      ["spring-container", "把组装前的清单想清楚"],
      ["spring-lifecycle", "使用生命周期回调"],
    ],
    "同一单例连续两次使用构造时收到的 prototype 字段，会自动换对象吗？",
    "默认每个容器内每个单例定义复用实例。构造时只取了一次原型，字段仍指同一对象。说明按需获取及 Web 范围的差别。",
  ],
  [
    "read-hb-java-c73086b60367ef",
    [
      ["spring-container", "注册和获取对象"],
      ["spring-wiring", "先在创建之前停下"],
    ],
    "有现成第三方类不能加注解，也能交给容器管理吗？对照自己写的类说明两条路径。",
    "自有类可由组件扫描发现，第三方对象可用配置方法或 registerBean 登记创建信息。说明配置如何被扫描、导入或注册。",
  ],
  [
    "read-hb-java-fb25f6434d14d1",
    [
      ["spring-wiring", "先在创建之前停下"],
      ["spring-container", "把组装前的清单想清楚"],
    ],
    "启动前定义已是 singleton，但查不到已有实例，这两条观察能同时为真吗？",
    "定义先登记类型、工厂与范围，创建前能检查或调整。尚未实例化时常规单例集合里可以没有该对象。",
  ],
  [
    "read-hb-java-92627f0d6fa743",
    [
      ["spring-lifecycle", "从公共概念回到方法名"],
      ["spring-start", "从空目录启动"],
    ],
    "把创建、装配、初始化和关闭的日志与框架方法逐一对上，哪一环可能交出代理？",
    "用 createBeanInstance、populateBean、initializeBean 说明典型次序，注明构造依赖更早解析、后处理器可产生代理，正常关闭时清理受管单例。",
  ],
  [
    "read-hb-java-968d34e0ff07be",
    [
      ["spring-wiring", "对照三个保存位置"],
      ["spring-lifecycle", "读同一个实例的三次记录"],
    ],
    "把互相需要的两个字段换成两个构造器参数，允许提前引用为什么仍可能失败？",
    "字段方案在实例化后才有可供工厂交出的早期对象。说清三个存放位置、允许条件与代理限制。构造器成环时没有可提前交出的实例。",
  ],
  [
    "read-hb-java-5f269b41104e39",
    [["spring-boot", "条件在什么时候生效"]],
    "开关缺省、显式为 false、业务已经给了同类型对象，如何预测默认对象？",
    "普通条件控制是否登记定义。此例先检查类和配置值，缺省允许、false 禁用。若已存在匹配定义则默认实现退让。",
  ],
  [
    "read-hb-java-4843c46774f4e1",
    [["spring-boot", "验证四种启动结果"]],
    "依赖在，自动配置类也在，用户没定义标签，为什么默认实现仍可能消失？",
    "列出 Boot 3 入口文件及其中的全类名、Starter 依赖与条件。用四组上下文验证，清空入口能单独复现默认值缺失。",
  ],
  [
    "read-hb-java-460861307ef17e",
    [
      ["spring-transactions", "在表里画出外层和内层"],
      ["database-isolation", "再看 MySQL 8.4 的四个名字"],
    ],
    "外层失败时，内层记录何时能保留？未写隔离配置时又按谁的规则？",
    "区分 REQUIRED 加入、REQUIRES_NEW 独立提交、NESTED 保存点及其他传播前提。默认传播 REQUIRED，DEFAULT 沿用底层设定，加入已有事务还受外层约束。",
    ["read-foundation-database-sql"],
  ],
];
