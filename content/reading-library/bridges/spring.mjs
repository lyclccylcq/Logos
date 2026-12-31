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
      ["spring-container", "观察候选和作用域"],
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
      ["spring-start", "从启动到拿到服务"],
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
    "Boot 默认 Label 要求依赖存在，notes.enabled 为 true 或缺省，且没有同类型对象。依赖已满足，分别测试缺省、false、缺省但另有用户对象，会得到什么？",
    "缺省且没有用户对象时注册默认实现。false 禁用默认实现。用户已有 Label 时默认配置退让，保留用户对象。条件用于注册定义，不随每个请求变更。",
  ],
  [
    "read-hb-java-4843c46774f4e1",
    [["spring-boot", "按发布物整理入口"]],
    "Boot 3 依赖和自动配置类都在，用户没定义 Label，开关也允许。若漏掉自动配置的 imports 登记，为什么仍可能拿不到默认对象？",
    "列出 Boot 3 入口文件及其中的全类名、Starter 依赖与条件。用四组上下文验证，清空入口能单独复现默认值缺失。",
  ],
  [
    "read-hb-java-460861307ef17e",
    [
      ["spring-transactions", "读懂默认设置"],
      ["database-isolation", "再看 MySQL 8.4 的四个名字"],
    ],
    "在已有事务中通过代理调用另一服务写审计记录，内层正常返回，随后外层抛异常回滚。比较 REQUIRED、REQUIRES_NEW 和支持保存点时的 NESTED。未配隔离级别按谁的规则？",
    "REQUIRED 加入外层，NESTED 的保存点也不能抵消最终外层回滚。REQUIRES_NEW 可独立提交审计。DEFAULT 沿用底层设定，加入已有事务还要看外层隔离级别。",
    ["read-foundation-database-sql"],
  ],
];
