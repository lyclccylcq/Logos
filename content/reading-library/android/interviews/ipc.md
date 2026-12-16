# 跨进程调用和应用启动

## 1. 同一份 AIDL 接口，本地调用与远程调用哪里不同？

AIDL 用接口声明约定双方如何交换方法和数据。绑定成功后，客户端通过生成的 Stub.asInterface 取得接口对象。当 Binder 在当前进程且提供匹配的本地接口时，可能直接返回本地实现。真正跨进程时，通常返回代理，由它把方法和参数编码后发出事务。

| 观察点 | 直接本地调用 | 普通同步远程调用 |
| --- | --- | --- |
| 执行位置 | 调用者线程 | 通常由远端 Binder 线程处理 |
| 参数 | 可共享普通对象引用 | 按协议传输，接收方通常得到重建的值或句柄 |
| 调用者 | 等方法返回 | 还要等调度、传输和远端处理 |
| 故障 | 本进程异常或错误 | 还要处理对端退出和连接中断 |

如果把一个导出服务从独立进程搬回应用进程，原本很慢的实现可能直接在主线程执行。反过来，把它移到独立进程也不意味着同步调用者不用等待。应为两种路径都提供明确的线程契约。

### 追问 · 声明 oneway 以后就可以在主线程放心调用吗？

远程单向调用不等待对方业务方法返回，也不表示业务已成功。发送本身仍有成本，本地调用仍可能同步执行。需要结果的任务可返回可查询的请求标识或使用回调，并定义超时、取消和重连后的处理。

核对依据　[AIDL 通信](https://developer.android.com/develop/background-work/services/aidl) · [Binder 线程模型](https://source.android.com/docs/core/architecture/ipc/binder-threading) · [绑定服务](https://developer.android.com/develop/background-work/services/bound-services)

## 2. 为什么传一张图片会遇到 TransactionTooLargeException？

Intent 参数、跨进程接口和保存状态都可能涉及 Binder 事务。平台文档给出的事务缓冲区当前约为 1 MB，由进程中正在进行的事务共享。它不是每个方法独享的 1 MB，也不意味着把参数压到某个固定阈值以下就一定成功。

例如两笔并发请求都附带数百 KB 的列表，还在同一时间保存页面状态。整个进程的压力可能超出可用空间。异常出现时，调用者也未必能判断是请求没有送达，还是响应返回时太大。对于有副作用的操作，不能直接当成没执行而重复提交。

方案是把原图留在受控的存储位置。接口只传记录 ID、可以读取的 URI 或文件描述符。对端按需要流式读取，处理权限、文件关闭和撤销。列表接口可以按页返回，每页也要看实际字节量。

### 追问 · 换成 Parcelable 就能无限传吗？

Parcelable 约定如何写入和读出字段，可以减少某些通用序列化开销，却不会扩大事务缓冲区。Parcel 也不提供长期存储格式的兼容保证。应分别测试大输入、大响应、并发调用和进程重建中的状态保存。

核对依据　[事务大小限制](https://developer.android.com/reference/android/os/TransactionTooLargeException) · [Parcel API](https://developer.android.com/reference/android/os/Parcel) · [Parcelable 与 Bundle](https://developer.android.com/guide/components/activities/parcelables-and-bundles) · [FileProvider 授权](https://developer.android.com/reference/androidx/core/content/FileProvider)

## 3. 详情页传整份对象还是只传 ID？Parcelable 与 Serializable 在哪里起作用？

先问接收方需要的是点击时的快照，还是打开页面时数据源中的最新版本。用户从列表进入编辑页，期间另一设备可能已修改标题。若把整份旧对象当成当前记录，界面即使恢复成功，也可能覆盖新内容。常见做法是传递账号范围内的稳定 ID，接收方核对当前会话和权限，再从仓库读出数据。需要并发编辑检查时同时保存基准版本。

Parcelable 约定对象如何写入 Parcel、怎样由读取端重建。手写时要让读写类型和顺序一致。Kotlin 的 Parcelize 插件可以为受支持的属性生成实现。Serializable 借助 Java 的对象序列化机制，实际开销要结合对象图、字段和调用路径测量。两种方式都不能保证跨进程保留原对象身份，也不能让大数据绕开传输限制。

```kotlin
@Parcelize
data class EditTarget(val noteId: Long, val baseRevision: Long) : Parcelable
```

这个示例需要 Android 工程启用 `kotlin-parcelize`，引入 `kotlinx.parcelize.Parcelize` 和 `android.os.Parcelable`。只传重建入口，草稿正文存入持久层。

### 追问 · 进程恢复时，原来的记录已经删除怎么办？

恢复参数只是线索。区分删除、无权读取和暂时离线。展示与权限相符的状态，在允许的范围内保留未提交草稿。测试时分别用有效 ID、已删除 ID 和切换账号后的旧 ID 重建，验证不会展示其他账号的内容。

核对依据　[Parcelable](https://developer.android.com/reference/android/os/Parcelable) · [Parcelize 插件](https://developer.android.com/kotlin/parcelize) · [Parcel 格式约束](https://developer.android.com/reference/android/os/Parcel) · [Serializable](https://developer.android.com/reference/java/io/Serializable)

## 4. 两个进程各有一把锁，为什么同步 Binder 调用仍可能死锁？

画出等待关系比背诵 Binder 线程数更有用。假设进程 A 的主线程持有锁 L，向 B 发同步请求。B 收到后把一项工作交给自己的线程池并等待结果。这个工作线程又同步回调 A，希望读取一份必须持有 L 的数据。A 的另一个 Binder 线程收到回调后等待 L。

```text
A 主线程持有 L，等 B 返回
B 服务线程等 B 工作线程
B 工作线程等 A 回调返回
A 回调线程等 L
```

这里特意引入独立的工作线程。Binder 的同步嵌套调用存在重入机制，不能简单断言每个回调都必定换线程。即使回到原来那条线程，重入也可能看到只更新了一半的状态。

更稳妥的设计是持锁复制请求所需的不可变数据和版本，释放锁后再调用外部接口。收到结果后短暂加锁，核对当前版本再合并。远端也尽量避免持锁回调未知代码。

### 追问 · 增加 Binder 线程池能修复吗？

额外线程可以改善某些排队问题，却无法解除上述依赖环。验证时控制两个调用的相对顺序，采集两端线程栈和事务时间，确认去掉持锁外调后仍能拒绝过期结果。

核对依据　[Binder 线程模型](https://source.android.com/docs/core/architecture/ipc/binder-threading) · [Binder 概述](https://source.android.com/docs/core/architecture/ipc/binder-overview) · [ANR 诊断](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs)

## 5. 一次冷启动怎样从 Launcher 走到应用的第一帧？

先画桌面进程、系统服务所在进程、应用进程三列。把下面的步骤看成职责顺序，具体类名按 Android 版本核对。

1. 桌面请求打开目标 Activity。系统在进程外检查组件与权限，选择任务，判断是否已有可用目标进程。
2. 冷启动缺少进程，系统安排创建应用进程。常见路径由 Zygote 派生，再进入应用侧运行环境和主线程入口。
3. 应用侧准备主 Looper、连接系统并接收绑定应用的指令。创建 Application、安装需要在该进程启动的 Provider、执行初始化逻辑。这些工作都可能影响首帧。
4. 系统安排启动 Activity，应用主线程处理生命周期事务，创建实例、建立内容视图并进入相应生命周期。
5. 窗口接入界面系统，经过测量、布局、绘制与后续渲染合成，第一帧才有机会显示。网络数据可能还未到达。

### 追问 · 为什么文章用 AMS，你却提及 ActivityTaskManagerService？

旧资料按 API 27 源码讲启动链，较新系统拆分了部分任务和 Activity 管理职责。面试先给出阅读版本，再说明从在哪个进程发请求、谁选任务、谁初始化应用、谁在主线程创建页面这些可核对的关系。不要把旧类名当成所有版本必经的方法。

核对依据　[启动时间](https://developer.android.com/topic/performance/vitals/launch-time) · [Zygote 进程](https://source.android.com/docs/core/runtime/zygote) · [Android 15 任务管理源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/services/core/java/com/android/server/wm/ActivityTaskManagerService.java) · [Android 15 ActivityThread 源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/app/ActivityThread.java)

## 6. Application.onCreate 已经很快，冷启动还有哪些时间没算进去？

应用重写的 onCreate 只占启动的一部分。它之前存在进程准备、类加载、Application 构造和一部分 ContentProvider 的初始化，有些库借助 Provider 在应用回调前安装自己。它之后还有 Activity 创建、资源加载、首轮组合或视图遍历以及渲染提交。

把一次教学用时间线拆开。启动请求到进入 Application.onCreate 用了 260 毫秒，该回调用 30 毫秒，之后到第一帧又用 420 毫秒。只看 30 毫秒容易遗漏主要开销。即使把它压到零，第一次显示最多直接省下这 30 毫秒，前提是没有其他依赖变化。

### 追问 · 把初始化全部推迟到首帧之后可以吗？

先列依赖。影响首屏正确性或必需的初始化必须完成，可以减小开销或在保证顺序的前提下并行。可选工作按实际访问延迟创建，并处理多入口同时首次使用。若把所有操作都改成首帧后集中在主线程执行，用户第一次点击仍会卡住。测试必须同时观察首帧、内容可用时间、首次交互和后续慢帧。

核对依据　[启动时间](https://developer.android.com/topic/performance/vitals/launch-time) · [App Startup](https://developer.android.com/topic/libraries/app-startup) · [Android 15 ActivityThread 源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/app/ActivityThread.java) · [Macrobenchmark 指标](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-metrics)
