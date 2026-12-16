// Each key is an upstream document slug and a 1-based first line. Notes are
// shown before the unmodified passage, both in the path and the full article.
import references from "./references.json" with { type: "json" };

function part(title, text, refs, code) {
  return {
    title,
    notes: [
      {
        kind: "核对与补充",
        text,
        sources: refs.split(" ").map((key) => {
          if (!references[key])
            throw new Error("Unknown Android reference: " + key);
          return references[key];
        }),
        ...(code ? { code } : {}),
      },
    ],
  };
}

export const androidParts = {
  classic: {
    1: part(
      "Activity 的状态与进程重要性",
      "题本中的 killed 描述进程消失。Activity 没有可接收的 killed 回调。系统按活跃组件和依赖关系判断进程重要性，同一进程可以容纳多项活动。缓存进程可随时被回收，不能指望 onDestroy 做最后一次保存。",
      "activity process",
    ),
    10: part(
      "任务栈中已有同一个页面，还会新建吗？",
      "先给出栈、任务归属和 Intent 标志。singleTop 只复用栈顶。singleTask 复用已有实例时，其上的 Activity 会被移除。Android 12 起还支持 singleInstancePerTask，原文四类并非完整枚举。",
      "tasks",
    ),
    24: part(
      "Scheme 跳转与入口选择",
      "多个应用可以声明相同的自定义 scheme。需要由网站证明归属时使用经验证的 HTTPS App Links。即使域名已验证，也要校验参数、当前账号和目标数据访问权限。",
      "deeplink appLinks",
    ),
    30: part(
      "Activity A 打开 B，透明窗口改变了什么？",
      "题本给出单窗口下常见时序。透明覆盖时 A 可能仍可见。多窗口下多个页面可同时处于 RESUMED，窗口焦点和可见性需分别判断。正确拼写为 onDestroy，进程被系统结束时可能收不到它。",
      "activity activityApi",
    ),
    50: part(
      "实例状态保存和恢复的时机",
      "原文的先后关系属于旧行为。在 Android 9 及以上，目标 API 至少为 28 的应用若执行 onSaveInstanceState，会在 onStop 后调用。用户主动结束页面时不保证保存。Bundle 只放恢复所需的小数据，业务记录及时落盘。",
      "activityApi state",
    ),
    58: part(
      "NEW_TASK、SINGLE_TOP 与 CLEAR_TOP 的组合",
      "NEW_TASK 会参与任务选择，不能直接推导出一定创建新进程或与 singleTask 在所有组合下等价。试着在 A、B、C 上向 B 发送 CLEAR_TOP，再加入 SINGLE_TOP，对比旧 B 会否收到 onNewIntent。",
      "tasks",
    ),
    70: part(
      "Activity、Window、DecorView 与内容视图",
      "Window 管理顶层窗口策略，DecorView 通常容纳装饰及内容区域。setContentView 后可能还没完成测量。需要最终尺寸时等布局回调，不能从 onCreate 已返回推断宽高有效。",
      "render androidView",
    ),
    87: part(
      "横竖屏切换和 configChanges",
      "题本把 Android 5.1 写成了 API 23，正确为 API 22。所谓切换一次或两次是特定观测，不能作为系统保证。声明自行处理变化后，应用要负责更新相应资源，仍需处理其他配置变化与进程重建。",
      "config state",
    ),
    102: part(
      "跨应用启动与 Intent Filter 匹配",
      "过滤器决定隐式解析，调用还受 exported、权限和系统策略约束。明确知道目标组件时可用显式 Intent。启动外部页面仍要处理没有匹配处理器的情况。",
      "intent",
    ),
    108: part(
      "Activity 启动是否必然创建新进程？",
      "任务栈和进程是不同的维度。NEW_TASK 参与选择任务，进程是否存在取决于目标组件的运行环境。较新系统由 ActivityTaskManagerService 等协作调度。可将本段与后面的 API 27 调用链对照。",
      "tasks startup taskManager",
    ),
    115: part(
      "页面传参和结果回传",
      "Intent extras 适合小参数。结果回传优先用 Activity Result API，重建时按相同顺序注册回调。大对象留在仓库或文件中，只传 ID 或受限 URI。进程内事件不提供进程重建后的恢复能力。",
      "results parcelables",
    ),
    124: part(
      "再核对一次转屏回调",
      "本题与前面的第 10 题结论有差异。仅声明 orientation 和 keyboardHidden 无法覆盖所有尺寸变化。针对当前设备、窗口大小与目标版本验证，保留默认重建往往更容易正确更新资源。",
      "config",
    ),
    132: part(
      "Fragment 的加入方式与分页容器",
      "Fragment 由宿主管理，不属于系统四大组件。新项目使用 AndroidX Fragment 和 ViewPager2 的 FragmentStateAdapter。切换页签时要同时考虑 Fragment、其视图和容器设置的生命周期上限。",
      "fragment fragmentPager",
    ),
    152: part(
      "Fragment 的视图销毁与通信",
      "一个 Fragment 可以多次创建视图。用 viewLifecycleOwner 观察视图相关数据，onDestroyView 清除视图引用。可共享合适作用域的 ViewModel，也可通过 Fragment Result 传递一次性结果。",
      "fragment fragmentComm",
    ),
    166: part(
      "FragmentManager 与 add、replace",
      "区分宿主、父级和子级 FragmentManager。replace 相当于移除容器中已有的片段再添加目标，返回栈可以保留实例而销毁视图。重建时先查找管理器已恢复的片段，避免重复添加。",
      "fragment fragmentComm",
    ),
    178: part(
      "Service、绑定、启动和 IntentService",
      "Service 生命周期回调默认在所属进程的主线程。已启动又被绑定的服务，需同时解除启动状态和最后一个保持其存活的绑定。IntentService 的回调是 onHandleIntent，API 30 起弃用。延后且应可靠执行的任务可考虑 WorkManager。",
      "service bound intentService work",
    ),
    227: part(
      "广播注册、顺序与有限执行窗口",
      "有序广播与系统广播是不同分类。清单注册不表示进程一直在运行，目标 API 26 起多数隐式广播不能静态接收。动态接收器按注册作用域配对注销，并选择合适的导出标志。Android 16 起不再保证跨进程按优先级排序。",
      "broadcast backgroundLimits",
    ),
    264: part(
      "本地广播为什么无法跨应用？",
      "LocalBroadcastManager 只在同一进程中工作，无法监听其他应用的私有事件或负责进程常驻。该库已整体弃用。需要观察当前状态时可改用有明确所有者的 StateFlow，并绑定视图生命周期。",
      "local flows",
    ),
    282: part(
      "补间、帧动画和属性动画的计算",
      "TimeInterpolator 把经过的时间比例映射为动画进度，TypeEvaluator 根据进度和端点求值。ofObject 接收估值器。示例含拼写和省略，关注值如何写回实际属性。只应用绘制变换时，布局位置可能没变。",
      "animations",
    ),
    400: part(
      "SQLite 建库、预置数据与升级",
      "不要硬编码私有数据库目录。可通过 Context 获取路径，或用 Room 的 createFromAsset 创建预置库。首次安装、已有用户升级和失败后恢复是三条不同路径，不能用覆盖原文件替代迁移。",
      "sqlite prepackage roomMigration",
    ),
    430: part(
      "WebView 的页面回调、桥接与资源释放",
      "仅添加 @JavascriptInterface 不能保证桥接安全。仅对受信内容暴露最小接口，避免让不受信任的页面或子框架接触该接口。退出时解除回调并按所有权销毁 WebView。弱引用、独立进程和关闭硬件加速都不能替代定位泄漏根因。",
      "webview script",
    ),
    449: part(
      "Binder 本地对象、代理与服务发现",
      "系统服务的注册查询与应用 bindService 获得 IBinder 的路径不同。驱动传递调用身份，服务端仍需做授权判断。性能也要看数据量、线程排队和往返次数，不能笼统断言所有 socket 通信都慢或不安全。",
      "binderOverview bound binderIdentity",
    ),
    492: part(
      "AIDL、进程隔离与数据拷贝的边界",
      "进程有独立地址空间，也可以显式共享内存。一次拷贝是对特定 Binder 数据通路的描述，整次调用还包括编解码、调度与返回。多进程不保证后台常驻，并会增加初始化、同步和故障恢复成本。大数据可考虑文件描述符或受限 URI。",
      "ipc binder transaction",
    ),
    520: part(
      "Handler 消息分发与持有页面的引用链",
      "原文写反了静态与非静态内部类。通常是非静态内部类隐式持有外部实例，静态类中的回调也可能主动捕获 Activity。post 的 Runnable 会先作为消息回调执行。清理时传入同一个 Runnable，移除未开始的工作并处理已经返回的旧结果。",
      "handler aospHandle queue",
      "private val main = Handler(Looper.getMainLooper())\nprivate val refresh = Runnable { render() }\n// 分别在页面开始和停止时调用\nfun schedule() { main.postDelayed(refresh, 500L) }\nfun cancel() { main.removeCallbacks(refresh) }",
    ),
    558: part(
      "AsyncTask 的执行和取消",
      "doInBackground 原本就是用来在工作线程执行任务。问题在于生命周期耦合、取消和行为差异。AsyncTask 自 API 30 起弃用。新代码可按作用域使用协程或 Executor，取消需要底层任务配合。",
      "async coroutines",
    ),
    578: part(
      "HandlerThread 的串行与退出条件",
      "单个 Looper 串行分发，慢任务会阻塞后续消息。普通 Thread 默认没有 Looper，Handler 负责向指定循环投递。退出工作线程时可用 quitSafely，它只处理已经到期的剩余消息。原题第 9、10 项只有标题，随本段保留。",
      "handlerThread looper",
    ),
    595: part(
      "measure、layout、draw 的输入与输出",
      "父容器可以多次测量同一个子项。MeasureSpec 编码模式和大小，不能把常量当作像素值。布局确定边界，绘制可能复用已有显示列表，并非每帧都完整执行三步。",
      "render androidView",
    ),
    680: part(
      "自定义 View 怎样满足 wrap_content？",
      "原示例直接比较编码后的 spec 与模式常量，又把 spec 当尺寸传出，还混用了宽和高。应先求内容与内边距之和，考虑最小尺寸，然后分别按父约束解析。下面演示固定期望内容的 onMeasure。",
      "customView androidView",
      "override fun onMeasure(w: Int, h: Int) {\n    val desiredW = maxOf(suggestedMinimumWidth, contentWidth + paddingLeft + paddingRight)\n    val desiredH = maxOf(suggestedMinimumHeight, contentHeight + paddingTop + paddingBottom)\n    setMeasuredDimension(resolveSize(desiredW, w), resolveSize(desiredH, h))\n}",
    ),
    712: part(
      "触摸事件从分发到消费",
      "未拦截时先尝试交给目标子视图。子项若已处理 DOWN，父容器中途接管时通常会向它发送 CANCEL。区分处理当前事件、建立触摸目标和禁止父级拦截，三者的返回值作用不同。",
      "touch",
    ),
    740: part(
      "加载布局与首次遍历",
      "这里按典型 Activity 窗口说明。布局对象已创建并不保证已经附着、完成布局或显示第一帧。ViewRootImpl 等内部类用于追踪实现，业务应依赖公开回调。",
      "render startup",
    ),
    744: part(
      "移动边界、变换属性与滚动内容",
      "layout 会改变边界，translation 改变相对于布局位置的视觉偏移，scrollTo 改变内容滚动坐标。观察前后分别记录 left、translationX 和 scrollX，可以判断到底改变了哪一层。",
      "androidView",
    ),
    758: part(
      "请求布局、失效与绘制",
      "尺寸或位置需求改变时使用 requestLayout，像素变化时使用 invalidate，两者可能同时需要。postInvalidate 把失效请求交回 UI 线程，不保证立即绘制，也不使其他视图修改变得线程安全。ViewGroup 同样可以绘制自身。",
      "androidView render",
    ),
    799: part(
      "布局层级与重复测量",
      "测量次数还取决于约束、权重、子视图和容器实现。用相同数据与设备测量布局和帧耗时，不能把示例中两个布局的快慢推广到任意界面。",
      "render performance",
    ),
    807: part(
      "RecyclerView 的回收与重新绑定",
      "原文的四级是具体实现的讲解方式。复用前还要检查类型、位置、有效性和更新标记。相同的 ViewHolder 可能展示另一条数据，绑定时要重置旧状态，setIsRecyclable 调用要配对。",
      "recycler recyclerApi",
    ),
    829: part(
      "SurfaceView 和普通 View 如何协作？",
      "SurfaceView 提供独立 Surface，不会自动创建业务绘图线程。开发者需要同步 surfaceCreated 与 surfaceDestroyed 之间的访问。缓冲数量和变换支持受系统版本、设备与合成路径影响，不能预设一定更快。",
      "surface",
    ),
    847: part(
      "构建流程、架构和旧版动态更新思路",
      "原题的 Jenkins 与 MVC 段仅是提纲。现代构建使用 D8 或 R8 生成 DEX，由 ART 运行。单个 DEX 的方法引用限制可通过 multidex 处理。历史热更新依赖内部实现，不能作为当代发布流程，按签名、分发和版本兼容要求设计更新。",
      "d8 art multidex playFeature",
    ),
    898: part(
      "进程回收与可靠后台工作",
      "原文列举的常驻技巧不应采用。START_STICKY 不保证固定时间恢复，重启可能收到空 Intent，重投上一请求对应 START_REDELIVER_INTENT。前台服务有用户可见性和启动限制，进程仍可能消失。把进度持久化，再按实际任务选择调度方式。",
      "serviceApi fgs work",
    ),
    928: part(
      "工程流程与代码缩减术语",
      "Git 和 ProGuard 部分是历史速记，末行仅为下一组标题。现代 Android 构建通常使用 R8 进行缩减、优化和混淆，资源缩减还需相应构建配置。验证 release 包时保留与构建匹配的映射文件。",
      "r8 build",
    ),
  },
  libraries: {
    1: part(
      "OkHttp 请求、调度器和拦截器链",
      "题本混用了不同版本。Dispatcher 的并发阈值用于调度异步 Call，同步 execute 由调用线程负责。连接池的空闲保留数与并发请求数含义不同。HTTP/2 可复用同一连接上的流。失败是否重试取决于错误、请求可重放性与路由，不能承诺固定次数或性能倍数。",
      "okhttp pool",
    ),
    96: part(
      "Retrofit 从接口到调用",
      "接口代理解析方法声明，转换器处理请求体与响应体，适配器决定如何暴露调用。线程切换还取决于执行方式、回调执行器、协程上下文和适配器。不要假设每次都先在后台执行再回主线程。",
      "retrofitSource coroutines",
    ),
    152: part(
      "Volley 的队列和 Butter Knife 的代码生成",
      "并发度是可配置的实现参数。大文件应根据传输方式和峰值内存评估，不用一个缓冲池数字推导上传上限。Butter Knife 已弃用，新代码可用 View Binding。编译期生成绑定类也不意味着运行期完全没有查找开销。",
      "volley butter viewBinding",
    ),
    182: part(
      "Glide 请求生命周期和多级缓存",
      "题本列举的是早期实现。以 Glide 4 为例，查找顺序先活跃资源、再内存缓存、资源磁盘缓存和数据磁盘缓存。尺寸、签名和转换也可能参与键计算。不要硬背缓存占比，绑定复用视图时应取消或替换旧请求。",
      "glide bitmap",
    ),
    226: part(
      "EventBus 线程模式与响应式订阅",
      "线程模式是投递策略，并不代表固定四条线程，EventBus 3 也有 MAIN_ORDERED。要考虑订阅者生命周期、重放和取消。原文的 LeakCanary、Dagger 2 和 Picasso 仅有标题，保留上下文，不计为已解答的问题。",
      "eventbus flows",
    ),
  },
  platform: {
    1: part(
      "旧设备能调用新平台 API 吗？",
      "兼容库可以提供部分等价行为。RequiresApi 把条件交给调用方，SuppressLint 只关闭提示。两者都不会在旧系统上增加实现。对没有兼容实现的功能，先检查运行版本及能力，再决定是否启用，并实测回退路径。",
      "compat checkApi build",
    ),
    15: part(
      "组件入口、私有数据与应用签名",
      "按入口判断调用者能做什么，按数据敏感性选择存放位置。签名用于确认应用身份和更新关系，混淆不能代替访问控制，也不能保护写在安装包中的长期秘密。",
      "tips script",
    ),
    23: part(
      "应用与服务器如何建立可信连接？",
      "原题混合了算法和协议。现代应用优先使用平台支持的 HTTPS，校验证书链和主机名。TLS 协商会话密钥并保护传输数据，不能简化为用 RSA 直接加密每条请求。DES 不应再选用。业务授权仍由服务端负责。",
      "tls crypto ssl",
    ),
    33: part(
      "横向控件与纵向容器怎样划分手势？",
      "只比较 X、Y 坐标容易把手抖当成滚动。比较相对按下点的位移和方向，加入触摸阈值，并判断子项在该方向能否继续滚动。若父容器中途接管，原接收者会收到取消事件。",
      "touch",
    ),
    37: part(
      "堆上限能从设备内存推断吗？",
      "题中的 32 MB 和 64 MB 是历史举例。getMemoryClass 提供近似的常规应用堆预算，不能表示实时剩余内存。还需看当前堆、原生分配、图形资源和系统压力。扩堆不能解决持续泄漏。",
      "memoryClass memory",
    ),
    41: part(
      "简化启动流程里省掉了哪些步骤？",
      "这里假设需要新进程。原文的 fock 应为 fork。应用进程向系统报到后，还有应用绑定、初始化和组件事务等步骤。历史 scheduleLaunchActivity 不能作为所有版本的入口。下一篇保留 API 27 实现，另附较新源码供对照。",
      "zygote activityThread taskManager",
    ),
    57: part(
      "从后台回来一定属于热启动吗？",
      "回到桌面只描述用户动作。看目标进程和页面是否还能复用，区分冷、温、热启动。启动时长应分别观察首次显示和实际可用，检查首帧后延迟执行的工作会否拖慢第一次交互。",
      "startup performance",
    ),
    80: part(
      "启动画面与首帧优化的区别",
      "原文两段 XML 都省略了结束标签，透明主题也不能缩短初始化时间。Android 12 起冷启动和温启动有系统启动画面。使用 SplashScreen 及其兼容库衔接主题，避免再经独立启动页出现两次画面。首帧耗时仍要单独验证。",
      "splash startup",
    ),
    98: part(
      "单线程界面模型与进程内其他线程",
      "单线程约束指界面工具包的线程归属。应用可以同时拥有工作线程和 Binder 线程。耗时工作移出界面线程，控件更新再交回所属线程，并确认页面仍在需要结果的生命周期内。",
      "threads handler",
    ),
    107: part(
      "从 Dalvik 的寄存器指令到 ART",
      "题目讨论历史虚拟机。现代 Android 使用 ART，DEX 仍是重要的字节码格式，构建通常使用 D8 或 R8。一个应用可配置多个进程，不能把应用、虚拟机、进程和 PID 直接画成永久的一一对应。",
      "art d8 process",
    ),
  },
  launch: {
    1: part(
      "启动追踪 1 · 从桌面点击到系统调用",
      "作者以 Android 8.1（API 27）源码推演。面试经历属于个人背景。先找出调用者进程、系统进程和新应用进程三条路径，后续版本的入口类和方法名可能改变。用冷启动、温启动、热启动区分哪些步骤需要执行。",
      "startup taskManager",
    ),
    115: part(
      "启动追踪 2 · 解析目标和选择任务",
      "沿 API 27 的 AMS、ActivityStarter 和栈调度代码阅读。较新系统将活动任务管理拆分到 ActivityTaskManagerService。任务选择与目标进程是否存活分开判断。",
      "tasks taskManager",
    ),
    257: part(
      "启动追踪 3 · 创建进程并向系统报到",
      "此分支假定目标进程不存在。Zygote 派生应用进程后，ActivityThread.main 准备主循环并与系统连接。ActivityThread 代表应用侧的调度入口，不能从类名推断另起了一个界面线程。",
      "zygote activityThread",
    ),
    345: part(
      "启动追踪 4 · 绑定应用与初始化 Application",
      "关注从 Binder 调用转到主线程的过程。进程启动时安装的 ContentProvider 可能早于 Application.onCreate 初始化，排查首帧前耗时时不能只量一个回调。",
      "activityThread startup",
    ),
    496: part(
      "启动追踪 5 · 创建 Activity 与回调派发",
      "把文章末图与前四段对照，确认系统和应用之间的每次切换。当前版本可对照客户端事务和 handleLaunchActivity。进入 onResume 仍不能证明已渲染第一帧或业务内容已可用。",
      "activityThread startup",
    ),
  },
  recycler: {
    1: part(
      "RecyclerView 性能优化的可验证条件",
      "面试次数只代表作者经历。setHasFixedSize(true) 的条件是适配器内容变化不会影响 RecyclerView 自身尺寸，列表项高度可以不同。回收回调在 Adapter.onViewRecycled 中。布局、缓存和动画的优化应以同一场景的帧耗时与内存变化来验证。",
      "recyclerApi diff performance",
    ),
  },
  debounce: {
    1: part(
      "EditText 防抖 · 输入又改回原值怎么办？",
      "先区分当前内容、起始内容和上次已交付的文本。原实现的 mStartText 初始为空，若输入框原有值未被交付，需要显式初始化。StringUtils 是外部依赖，可改用 TextUtils.equals。构造父类时可能已有回调，要防止字段尚未初始化。移除待执行任务不能撤回已发请求。",
      "androidView handler",
    ),
  },
  architecture: {
    1: part(
      "官方案例 · 目标和单向数据流",
      "先认清三层的责任。向下传事件，向上暴露数据。示例选择了领域层，实际项目可以按复用和复杂度决定是否引入。正文为官方项目的英文原文。",
      "architecture",
    ),
    42: part(
      "新闻流十二步 · 从同步任务到屏幕状态",
      "先按图找启动同步与开始订阅两条路径。表中第 8、9 步的数据库写入和观察连接了两条路径。第 11 步需要两路流都发出过值，空列表也可以是有效的第一次发射。",
      "offline flows",
    ),
    166: part(
      "数据层 · 仓库、数据源与同步",
      "对照表里的三个来源，区分本地关系型数据、用户偏好和远端服务。界面订阅本地数据，网络刷新通过写入本地改变观察结果。读取、写入和同步的失败处理可以不同。",
      "offline dataStore",
    ),
    254: part(
      "领域层、UI 状态转换和用户交互",
      "从收藏按钮逆向追踪事件如何传给仓库，再正向追踪状态更新。对比可复用业务用例与仅当前屏幕需要的映射，解释领域层和 ViewModel 的分工。",
      "architecture uiState",
    ),
  },
  modules: {
    1: part(
      "官方案例 · 应用、功能、核心与辅助模块",
      "图以 Mermaid 源码保留。箭头左侧是依赖方。结合正文认真区分 Gradle 的 api 依赖配置和功能模块名中的 api。示例把导航键放在功能接口模块，屏幕实现留在 impl。",
      "modular deps",
    ),
    90: part(
      "模块职责表、依赖图与拆分粒度",
      "从示例表里选一个功能，画出它需要的公共依赖。如果只改一段界面文案就需要重新编译无关业务模块，检查是否暴露过多公共类型，并以实际增量构建结果判断是否值得继续拆分。",
      "modular deps",
    ),
  },
};
