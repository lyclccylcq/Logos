// Stable source section IDs, with an independent worked example for each main question.
export default [
  [
    "read-hb-java-c73c9c81cfb012",
    [
      "在 notes-spring 中，NotesService 想格式化标题，只声明需要 Label。配置负责选择具体实现，把构造参数从 shortLabel 换成 longLabel，再启动。",
      "第 3 行从 note: A 变成 study note: A。把组装权交给外部体现控制反转。构造时把选好的对象传进去，是落实这种安排的一种依赖注入方式。",
    ],
  ],
  [
    "read-hb-java-4e5399753d717c",
    [
      "同一个普通容器里按相同名称取两次标签，默认得到同一个对象。将作用域改成 prototype 再取两次。再看把这个原型直接注入到一个单例字段的情况。",
      "直接取两次通常不同，反复读单例字段却还是那份注入值。Web 环境中 request、session、application、websocket 各自绑定不同的存活范围。作用域不会替代并发保护。",
    ],
  ],
  [
    "read-hb-java-c73086b60367ef",
    [
      "自己写的格式化类可以标成组件交给扫描。第三方类无法改源码，可以在配置类用 @Bean 方法构造它。需要整组配置时可以用 @Import 引入。",
      "也能像 Wiring.java 一样编程登记定义。先找容器是从哪里得到创建规则，再查按类型有几个候选。若多条路径都注册同一类，注入时可能需要明确名字。",
    ],
  ],
  [
    "read-hb-java-fb25f6434d14d1",
    [
      '把 draft 的创建规则交给容器，先不刷新。读取 BeanDefinition 里的单例设置，再查 containsSingleton("draft")。',
      "实验先看到 true，再看到 false。定义已经说明将如何创建，但实例还不在单例集合里。作用域、类型或工厂方法都可在创建前检查。",
    ],
  ],
  [
    "read-hb-java-92627f0d6fa743",
    [
      "在 notes-spring 启动记录里圈出 1 created、2 initialized、7 closed。找出构造器需要的参数，定位初始化方法，再看是谁关闭了容器。",
      "先解析构造依赖并创建，再填充适用属性、执行感知和初始化回调，初始化后还可包装成代理。正常关闭时才执行相应销毁回调。只在方法里 new 一次不经过这条完整路径。",
    ],
  ],
  [
    "read-hb-java-968d34e0ff07be",
    [
      "Draft 的字段需要 Index，Index 又要 Draft。允许提前引用时，先有 Draft 实例，再由工厂按需提供早期引用，完成两边组装后登记正式单例。",
      "Wiring.java 禁止这一机制时启动失败。改成两边的构造器都要求先拿到对方，即使允许早期引用也无法迈出第一步。抽出协调者可以让依赖方向清晰。",
    ],
  ],
  [
    "read-hb-java-5f269b41104e39",
    [
      "标签功能打开、依赖类存在、用户没有另给 Label 时，注册默认对象。先单独关闭功能，再单独加上用户自己的 Label，查两次容器里的对象。",
      "前者应没有标签，后者只留下用户的标签。条件决定哪些定义被登记。若要每次请求都按用户决定能否用标签，仍应在业务处理时判断。",
    ],
  ],
  [
    "read-hb-java-4843c46774f4e1",
    [
      "将 Label 自动配置类的全名写进 Boot 3 的 AutoConfiguration.imports，由 Starter 提供相应依赖。在 notes-boot 里运行 mvn package，核对默认、自定义、缺类和关闭功能四项。",
      "改掉入口再测，默认生效的用例会失败。其他三个用例仍可能通过，因为它们都不需要那份默认对象。入口文件、条件与业务行为应分别验证。",
    ],
  ],
  [
    "read-hb-java-460861307ef17e",
    [
      "外层已经开始事务 T，经代理调用内层写日志。默认 REQUIRED 会加入 T。若外层随后回滚，这笔日志也撤销。换成能独立完成的 REQUIRES_NEW 后，已提交的日志可保留。",
      "传播决定是否共用事务。隔离决定并发中能看见什么。Spring 默认隔离 DEFAULT 沿用底层设置。加入既有事务通常沿用已有隔离，不能单看内层注解。",
    ],
  ],
];
