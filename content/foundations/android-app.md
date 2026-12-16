# 点一下图标，Android 到底启动了什么？

手机已经装好一款笔记应用，还没打开。桌面上有它的图标。此时安装包、图标、代码都在，内存里却可以一个该应用的对象也没有。理解 Android 的第一步，是把**存在哪里、谁来运行、从哪个入口开始**分开。

## 包、进程和入口

开发者将代码编译为 Android 能加载的字节码，把文字、图片和布局等资源一同打包。安装包里的清单 `AndroidManifest.xml` 告诉系统有哪些入口、需要哪些权限。应用市场还可能按设备拆分交付多个 APK。安装让系统知道怎样找到它，启动才会真正执行相应代码。

**进程**是存放这些运行中对象的环境，**线程**是其中一条执行路线。默认情况下，同一应用的组件通常在同一个进程里。一个进程里可以有多条线程，负责界面交互的通常是主线程。操作系统需要回收内存时可以结束进程，已写入私有文件的笔记通常仍在。

Android 提供四类常见入口。Activity 承载用户可以打开的界面，Service 提供无界面的服务，BroadcastReceiver 响应广播通知，ContentProvider 提供有访问控制的数据接口。应用代码还会定义普通 Kotlin 类，例如负责解析标题的解析器。这些普通对象由程序自己创建，无须逐个向系统声明。

## 跟踪一次冷启动

只讨论笔记进程原来不存在、从桌面打开普通启动页的情况。清单中可能有如下声明，省略了外层 application 标签。

```xml
<activity android:name=".NotesActivity" android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>
</activity>
```

1. 桌面从已注册的启动入口知道该打开哪个组件。用户点图标后，系统检查请求并决定放进哪个任务。任务可以先理解为一次操作相关的页面历史。
2. 目标进程不存在，系统安排创建进程，初始化运行环境与主线程。应用级初始化和部分组件初始化也会发生在这条路径上。
3. 框架创建 `NotesActivity` 实例，调用它的 `onCreate` 等方法。应用在回调中提供界面，用安装包里的资源和当前数据填充它。
4. 界面系统还要确定各部分的大小、位置并生成可显示的帧。进入 `onCreate` 和用户看见笔记列表是两个时刻。

同一个应用也可能因为另一款应用查询其公开数据而启动。此时没有必要先打开笔记列表。因此不要假定每个入口执行前都已经创建了主页面。

## Context 为什么经常出现在参数里？

笔记数显示“3 条”还是“3 notes”，取决于当前语言等配置。`Context` 提供访问资源、文件和系统服务的环境。界面对象通常需要带当前窗口与主题信息的页面环境。与进程同寿命的数据仓库若仅需打开私有文件，通常可以使用应用环境。把短寿命的 Activity 长期存在单例里，可能连同整棵旧界面一起留在内存。

## 自检与推演

**先按 Home，稍后点图标，必然重新创建进程吗？** 不一定。旧进程和原页面都可能还在，系统可能直接把任务带到前台。记录进程标识、实例标识和回调才能区分复用与重建。

**把草稿放在 Application 的一个字段里，为什么重开时有时能找回？** 进程还活着时字段仍在。一旦进程被回收，新建对象不会凭空拥有旧值。要承诺草稿长期存在，就应及时写入持久化存储。

## 延伸核对

- [应用基础与四大组件](https://developer.android.com/guide/components/fundamentals)
- [进程与生命周期](https://developer.android.com/guide/components/activities/process-lifecycle)
- [Context 能提供的环境](https://developer.android.com/reference/android/content/Context)
- [启动时间](https://developer.android.com/topic/performance/vitals/launch-time)
