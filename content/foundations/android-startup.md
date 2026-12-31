# 从桌面点击到能编辑

## 基本原理

冷启动需要准备应用进程，再在其中创建页面并生成第一帧。进程已存在时有些步骤可以省略。用户想编辑一篇笔记，首帧可能还只是没有正文的界面，需要继续测到可操作时刻。

## 入口、进程和窗口

1. 桌面请求由系统解析到目标 Activity，系统先结合任务栈和启动参数选择目标。常见冷启动路径上，系统请求从 Zygote 派生应用进程。已有可用进程时不必再走这一步。
2. 应用主线程建立消息循环，框架安排应用初始化和组件创建。留意启动时自动初始化的提供程序、依赖库与 Application 的工作。再到 Activity 的创建、启动与恢复。应用里不要手工创建 Activity 实例。
3. 窗口承载界面。传统布局加载会把 XML 变成一棵视图树，Compose 也有宿主。根视图接入窗口后，框架通过 ViewRootImpl 等实现安排测量、布局和绘制，随后还有渲染和系统合成。具体内部调用随版本变化。
4. 第一次显示后，正文可能还在读盘。分别记录点击、第一帧和首次可编辑，必要时用 reportFullyDrawn 报告业务认为已充分展示的时点。

## 手算一条时间线

纸面记录为 0 毫秒点击，120 毫秒进程准备完成，280 毫秒页面创建，430 毫秒首帧，900 毫秒可编辑。先找出首帧之后还有 470 毫秒。若 430 到 820 毫秒都在等数据，优先查加载路径，别先改启动图。

旧项目里，主页面还没画完时可能先看到启动窗口的主题背景。若 `windowBackground` 是纯白色，随后内容却是深色，切换就可能显得白了一下。对照录屏和首帧时间，先排除首帧本身画了一个空布局。换成接近主界面的背景可减小视觉落差，读盘仍要花时间。Android 12 起需核对[系统启动画面和旧主题迁移](https://developer.android.com/develop/ui/views/launch/splash-screen/migrate)，不能直接套用旧配置。

以 Android 12 起的一次冷启动为例，系统的启动画面可以先展示图标和背景，应用此时还可能没画出内容。把图标换掉，上面两个时间点仍可能是 430 和 900 毫秒。若改完后首帧 380 毫秒，可编辑却要 950 毫秒，那么首帧提前了 50 毫秒，能输入反而晚了 50 毫秒。记录过渡动画和真正处理输入的时刻，别拿启动图出现当作正文已就绪。[系统启动画面](https://developer.android.com/develop/ui/views/launch/splash-screen)

退到后台再返回可能是已有页面直接恢复，也可能要重建页面，甚至要建新进程。用进程号、页面创建日志、跟踪文件和统一起止点确认。正式比较使用相同设备、数据与构建变体重复测量，调试运行的单个数值不能当发布性能结论。

## 界面树怎么接到窗口上

在常见的传统页面里，Activity 管理 Window。Window 的顶层装饰视图 DecorView 里放有应用内容的容器。setContentView 可以把布局解析成视图并放入这个容器。获得了对象不表示已经有最终宽高，也不表示帧已显示。

窗口接入 WindowManager 后，根视图与负责遍历的对象协作，在合适的帧时机根据约束测量、确定位置并提交绘制。框架内部的类名与调用次序属于实现细节。视图布局完成、缓冲区交付和用户看到画面需要分别观察。

[Window 的顶层视图](https://developer.android.com/reference/android/view/Window#getDecorView())

## 两个 Android 版本的交接点

先沿上面的冷启动路径画三列，分别是系统进程、应用进程、最终显示。新进程要向系统报到，系统安排应用绑定和初始化。再去看“让应用创建页面”这一步。选定两个源码版本，避免把它们的名字拼成一条实际调用链。

| 版本 | 查哪个名字 | 如何继续 |
| --- | --- | --- |
| Android 8.1，API 27 | 在 ActivityThread 的应用线程接口查 scheduleLaunchActivity | 看启动信息如何转交主线程，再跟到 handleLaunchActivity |
| Android 14，API 34 | 从系统侧 ActivityTaskSupervisor 的 realStartActivityLocked 看 LaunchActivityItem | 看客户端事务执行该项目，如何调用 handleLaunchActivity，再看 performLaunchActivity |

生命周期目标由框架另行安排。不要在事务刚发出时就算作用户看见页面。若进程已有、仅新建第二个页面，创建进程和全局初始化通常可以跳过。若还复用原页面，先查新参数交付和恢复路径。用项目中实例标记、进程号和首次可编辑时间区分三种判断，不能仅凭不同版本内部方法的拼写判定快慢。

[8.1 应用线程](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-8.1.0_r1/core/java/android/app/ActivityThread.java#L711) · [14 系统侧调度](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-14.0.0_r1/services/core/java/com/android/server/wm/ActivityTaskSupervisor.java#L845) · [14 客户端启动事务](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-14.0.0_r1/core/java/android/app/servertransaction/LaunchActivityItem.java#L96)

## 源码太长时只追五次交接

读旧版调用链先在纸上画出桌面、系统、目标应用三列。给每一步填入“谁做了什么”和“我还不能断定什么”。下面沿普通冷启动举例，细节以对应版本源码为准。

1. 桌面把目标线索交给系统。看到启动调用返回，还不能断定目标页面已经显示。
2. 系统解析目标并挑选或建立任务。任务是用户能回去的一段页面历史，进程是运行代码的地方。即使任务还在，进程也可能已经消失。
3. 若没有可用进程，系统安排创建。新进程准备主循环并向系统报到。能报到还不等于页面已经创建。
4. 应用绑定时要创建应用对象，启动时安装的内容提供者可能在 Application.onCreate 前就运行。沿应用侧接收调度的入口追到主线程。单量这一个回调，可能漏掉提供者的初始化时间。
5. 框架在应用一侧创建页面，交付参数并推动生命周期。把创建、可交互、首帧和业务就绪分别记录。旧文的类名和新系统对不上，先在上表找同一份职责。

[Application 回调对提供者的例外](https://developer.android.com/reference/android/app/Application#onCreate()) · [进程的生存期](https://developer.android.com/guide/components/activities/process-lifecycle)

## 延伸核对

[启动时间](https://developer.android.com/topic/performance/issues/launch-time) · [启动画面](https://developer.android.com/develop/ui/views/launch/splash-screen) · [宏基准](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview)
