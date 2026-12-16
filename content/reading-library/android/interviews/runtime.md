# 运行环境与 Kotlin 读码

## 1. 从桌面和从通知打开，为什么不能都从 Application 开始讲？

先区分安装、进程创建和入口请求。安装后，系统从合并清单知道可用组件。点击桌面图标通常会请求某个启动 Activity。点击通知则会执行创建者预先交给系统的 PendingIntent，目标与任务栈配置可能不同。两者都可能遇到应用进程已经存在的情况。

假设列表页 A 在后台，通知要打开详情页 B。系统根据目标组件和任务相关标志决定复用还是创建页面。目标进程若能继续承载它，就没有必要重新创建应用对象。进程不存在时才需要另走创建路径。即便回到 A，原实例也不一定还在，必须能通过参数和数据源恢复页面。

### 追问 · 为什么一次使用中记录了两次 Application.onCreate？

先对齐进程名、进程 ID 和启动时间。独立进程的服务也有自己的应用初始化，进程退出后再创建也会重新初始化。若两条记录来自同一进程同一次启动，再检查重复埋点和日志转发。对只应在主进程执行的工作明确设置归属，需要跨进程一致的业务写入则由存储层保证。

核对依据　[组件与应用](https://developer.android.com/guide/components/fundamentals) · [进程和线程](https://developer.android.com/guide/components/processes-and-threads) · [进程与生命周期](https://developer.android.com/guide/components/activities/process-lifecycle)

## 2. minSdk、compileSdk 和 targetSdk 各自约束什么？

假设应用允许安装到 API 26 及以上设备，编译时使用 API 36 的 SDK，目标 API 为 35。三个数字各解决一个问题。

| 参数 | 例值 | 主要影响 |
| --- | ---: | --- |
| minSdk | 26 | 设备是否达到声明的最低平台版本 |
| compileSdk | 36 | 编译时能解析哪些平台符号 |
| targetSdk | 35 | 平台对面向该版本的应用启用哪些兼容行为 |

假设一个平台方法从 API 33 才出现。编译能找到它，API 28 的设备却没有这个实现。调用时要有版本判断和旧设备的行为方案，或者使用确实提供兼容实现的库。目标版本影响一部分行为开关，也存在影响所有应用的系统变化，升级时要分别检查。

### 追问 · 提高 compileSdk 后新语法能编译，是否等于旧手机拥有所有新 API？

不等于。工具链能把部分语言特性或受支持的库调用改写为旧环境可用的形式，这有明确的支持范围。一个新平台服务无法仅靠改写语法获得。在最低支持版本、行为改变的系统版本和当前目标设备上分别运行同一个功能测试。

核对依据　[构建配置](https://developer.android.com/build) · [应用版本与平台要求](https://developer.android.com/studio/publish/versioning) · [语言与库兼容支持](https://developer.android.com/studio/write/java8-support)

## 3. 从源码、DEX 到 ART，为什么安装包小了却未必启动更快？

Kotlin 和 Java 代码通常先进入 JVM 类文件形式，Android 构建工具再把字节码转换成 DEX。资源与清单也会参与打包。设备上的 ART 负责加载和执行这些代码，可结合解释执行、即时编译和基于配置文件的提前编译。具体策略随系统和设备环境变化。不能把“用 Kotlin 编译”理解成应用自带一个桌面 JVM。

假设把十张不会在首页出现的插图压小了，下载体积下降，但第一次打开仍需初始化数据库、解析大配置和创建复杂布局。首帧的关键路径没有缩短。反过来，减少启动时必须加载的类和初始化工作，即使体积几乎不变，也可能改善启动。

### 追问 · 怎么判断收益来自编译策略还是业务改动？

固定设备、数据、构建变体与首次使用状态。先比较相同编译条件下两份业务代码，再对同一份代码切换受控的编译条件。区分进程不存在的冷启动与任务复用，并同时记录首帧和内容真正可用的时间。不要用刚装好的调试包和已经使用多日的发布包作结论。

核对依据　[Android 运行时](https://source.android.com/docs/core/runtime) · [D8](https://developer.android.com/tools/d8) · [基准配置文件](https://developer.android.com/topic/performance/baselineprofiles/overview) · [启动时间](https://developer.android.com/topic/performance/vitals/launch-time)

## 4. Java 返回的字符串在 Kotlin 里为什么仍可能触发空指针？

Kotlin 把可空性写进类型系统，但 Java 返回值若缺乏编译器能理解的可空性注解，在 Kotlin 中可能成为平台类型。调用处能把它当成非空值使用，不代表运行时已经验证了旧库一定提供该值。

假设 Java 接口的 displayName 在注销后可能返回 null。把边界明确写成可空类型，然后把缺失、空白和有效名称分开处理。下面的示例函数可以独立测试。

```kotlin
fun label(name: String?): String {
    val clean = name?.trim()
    return when {
        clean == null -> "未登录"
        clean.isEmpty() -> "尚未命名"
        else -> clean
    }
}
```

输入 null、三个空格、带前后空格的 Ada，依次得到“未登录”“尚未命名”和“Ada”。如果接口其实用 null 表示网络错误，就不能擅自把它解释成退出登录，应该在数据层保留失败原因。

### 追问 · 为什么不在所有入口都用 orEmpty？

这样会提前把两种不同业务状态合并，界面再也无法区分。先明确接口契约。能修 Java 侧时补上真实的可空性声明，不能修时就在边界做一次有语义的转换。

核对依据　[Kotlin 空安全](https://kotlinlang.org/docs/null-safety.html) · [Java 平台类型](https://kotlinlang.org/docs/java-interop.html)

## 5. 复制 data class 后，列表差分为什么看不到变化？

先比较新对象与旧内容是否仍然存在。数据类的 copy 默认复制构造参数值。如果字段值是一条指向可变列表的引用，新旧对象仍会共享那条列表。修改之后，两者在比较时可能已经看到相同内容。

下面的程序直接演示这个错误。输出为 true、true、false。

```kotlin
data class Item(val id: Int, val tags: List<String>)

fun main() {
    val shared = mutableListOf("draft")
    val old = Item(7, shared)
    val alias = old.copy()
    shared += "saved"
    println(old.tags === alias.tags)
    println(old == alias)
    val next = old.copy(tags = old.tags + "synced")
    println(old == next)
}
```

第一行比较引用，第二行按数据类的相等规则比较构造属性。第三次产生新的列表，旧状态仍然可供比较。在数据源处限制可变别名，避免在后台计算差分时从另一个线程修改旧元素。

### 追问 · 如果把标签移到类体内的 var 属性呢？

自动生成的 equals 和 copy 主要依据主构造属性。移入类体的可见数据可能根本不参与自动比较。列表项更新应分别定义“同一条业务记录”和“对用户显示的内容相同”，并确保所有影响展示的值都进入后者。

核对依据　[数据类的复制规则](https://kotlinlang.org/docs/data-classes.html) · [相等与引用](https://kotlinlang.org/docs/equality.html) · [DiffUtil API](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil)
