// Topic order is the reading order. Imported parts use the pinned first line,
// Logos questions use the stable number in their document. Never recycle IDs.
export const androidPlan = [
  {
    file: "runtime",
    title: "读懂一个 Android 应用",
    description:
      "从一条点击事件开始，区分安装包、进程、组件和对象。学会读后面例子里的 Kotlin。",
    topics: [
      [
        "应用如何运行",
        "runtime-1",
        "runtime-2",
        "platform-1",
        "runtime-3",
        "platform-107",
      ],
      ["Kotlin 的空值与对象语义", "runtime-4", "runtime-5"],
    ],
  },
  {
    file: "screen",
    title: "页面、任务栈与状态恢复",
    description:
      "先画出任务栈和回调，再分别推演返回、旋转、进程重建。最后比较 Fragment 实例与视图的寿命。",
    topics: [
      ["Activity 的可见性", "screen-1", "classic-1", "classic-30"],
      [
        "保存与重建",
        "screen-2",
        "classic-50",
        "classic-87",
        "classic-124",
        "screen-3",
      ],
      [
        "任务与入口",
        "screen-4",
        "classic-10",
        "classic-58",
        "classic-24",
        "classic-102",
        "classic-115",
        "screen-5",
      ],
      [
        "Fragment 的两条生命周期",
        "screen-6",
        "classic-132",
        "classic-152",
        "classic-166",
      ],
    ],
  },
  {
    file: "components",
    title: "组件协作、权限与后台任务",
    description:
      "把需求拆成发起、接收、访问和持久执行四步，判断组件边界、授权范围和任务结束条件。",
    topics: [
      [
        "服务与任务调度",
        "components-1",
        "classic-178",
        "components-2",
        "classic-898",
      ],
      ["广播的接收窗口", "components-3", "classic-227", "classic-264"],
      ["内容共享与最小权限", "components-4", "components-5", "platform-15"],
    ],
  },
  {
    file: "async",
    title: "主线程、消息循环与协程",
    description:
      "跟踪一次入队、分发和取消，推导消息先后顺序。再把相同问题放到协程、Flow 和页面生命周期中。",
    topics: [
      [
        "Handler、Looper 与 MessageQueue",
        "platform-98",
        "async-1",
        "classic-520",
        "async-2",
        "classic-578",
      ],
      ["并发与结构化取消", "async-3", "classic-558", "async-4"],
      ["Flow 的生产、订阅与停止", "async-5", "async-6"],
    ],
  },
  {
    file: "ipc",
    title: "跨进程通信与应用启动",
    description:
      "沿一次跨进程调用区分调用者、代理、服务端和调度线程，再从桌面点击追到首个 Activity 的创建。",
    topics: [
      [
        "Binder、AIDL 与数据边界",
        "ipc-1",
        "classic-449",
        "classic-492",
        "ipc-2",
        "ipc-3",
        "ipc-4",
      ],
      [
        "从进程创建到首帧",
        "ipc-5",
        "classic-108",
        "platform-41",
        "launch-1",
        "launch-115",
        "launch-257",
        "launch-345",
        "launch-496",
        "ipc-6",
      ],
    ],
  },
  {
    file: "views",
    title: "View 树、触摸分发与列表复用",
    description:
      "手算控件尺寸，模拟手势被父容器接管，再解释列表更新、动画和独立绘图表面的取舍。",
    topics: [
      [
        "从窗口到一次遍历",
        "classic-70",
        "classic-740",
        "views-1",
        "classic-595",
        "classic-680",
        "classic-758",
        "classic-799",
      ],
      [
        "触摸与视觉变化",
        "views-2",
        "classic-712",
        "platform-33",
        "classic-744",
        "classic-282",
        "views-3",
        "classic-829",
      ],
      ["列表复用与异步绑定", "views-4", "classic-807", "views-5", "recycler-1"],
      ["文本变化与延迟任务", "debounce-1", "views-6"],
    ],
  },
  {
    file: "compose",
    title: "Compose 状态、重组与副作用",
    description:
      "把相同的交互迁移到声明式界面，确定状态由谁持有、在哪里读取、何时重启副作用。",
    topics: [
      ["状态所有权与重组", "compose-1", "compose-2", "compose-3"],
      ["副作用与身份", "compose-4", "compose-5", "compose-6"],
    ],
  },
  {
    file: "data",
    title: "网络访问、持久化与离线同步",
    description:
      "从一个请求追到本地事务，再反向推演断网、并发写入、旧响应和数据库升级。",
    topics: [
      [
        "请求链与并发",
        "data-1",
        "libraries-1",
        "libraries-96",
        "libraries-152",
        "data-2",
        "platform-23",
        "data-3",
      ],
      ["数据落盘与升级", "data-4", "classic-400", "data-5"],
      ["离线优先与冲突", "data-6", "data-7"],
    ],
  },
  {
    file: "design",
    title: "架构分层与 Jetpack 实例",
    description:
      "先设计一个可测试的界面状态，再沿 Now in Android 的新闻订阅案例核对每层读写、依赖和失败路径。",
    topics: [
      ["界面状态与业务边界", "design-1", "design-2", "libraries-226"],
      [
        "官方案例中的数据流",
        "design-3",
        "architecture-1",
        "architecture-42",
        "architecture-166",
        "architecture-254",
        "design-4",
      ],
      ["依赖方向与替换", "design-5", "design-6", "design-7"],
    ],
  },
  {
    file: "delivery",
    title: "模块、构建与测试",
    description:
      "从模块依赖和变体定位构建差异，用可重复的测试验证状态恢复、异步结果和发布包。",
    topics: [
      ["模块边界", "delivery-1", "modules-1", "modules-90", "delivery-2"],
      [
        "从源码到安装包",
        "delivery-3",
        "classic-847",
        "classic-928",
        "delivery-4",
        "delivery-5",
      ],
      ["自动化验证", "delivery-6", "delivery-7"],
    ],
  },
  {
    file: "performance",
    title: "性能、内存与稳定性排查",
    description:
      "先辨认故障类型和时间窗，再用线程栈、系统跟踪、堆引用与对照实验检验假设。",
    topics: [
      ["ANR 证据与归因", "performance-1", "performance-2"],
      [
        "卡顿和启动指标",
        "performance-3",
        "performance-4",
        "platform-57",
        "platform-80",
      ],
      [
        "内存与资源生命周期",
        "performance-5",
        "platform-37",
        "libraries-182",
        "performance-6",
        "classic-430",
        "performance-7",
      ],
    ],
  },
  {
    file: "cases",
    title: "综合面试与连续追问",
    description:
      "带着场景约束独立作答。先给出能验证的方案，再处理条件变化、失败恢复、测试和取舍。",
    topics: [
      ["搜索页与长列表", "cases-1", "cases-2"],
      ["离线提交与系统调度", "cases-3", "cases-4"],
      ["线上排查与架构演进", "cases-5", "cases-6"],
    ],
  },
];
