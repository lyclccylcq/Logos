# 应用入口、进程与 Context

## 基本原理

Android 应用由系统按需启动的组件组成。APK 是安装包，清单声明应用组件和入口。系统收到启动请求后先找到目标组件。冷启动时还要先创建应用进程，再在进程中创建页面实例。进程可以容纳多个组件，主线程负责分发界面事件和生命周期回调。

## 先在工程里找到这两行

解压后的 app/src/main/AndroidManifest.xml 中有 NotesActivity，app/src/main/java/learn/notes/NotesActivity.kt 中能找到类和 `onCreate`。后者调用 setContent 接入界面。下面的清单片段已包含在工程，不要再粘一次。

桌面通常寻找带 MAIN 和 LAUNCHER 的入口。通知则可以携带由创建方预先定义的 PendingIntent，点击后按其中的目标与标记发起操作，未必先到桌面入口。外部入口要重新校验参数与访问权，构造合理的返回路径。已有进程可以承载新页面，同一页面也可能被复用。先问“哪个目标”，再问“哪个实例”。

## 声明启动入口

在 `AndroidManifest.xml` 的 `application` 内声明可从桌面启动的 Activity。对应的 `NotesActivity` 类需已存在。

```xml
<activity android:name=".NotesActivity" android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>
</activity>
```

`MAIN` 表明这是一个主入口，`LAUNCHER` 让启动器能够发现它。这里允许外部启动。只供应用内部使用的组件应按其实际用途限制导出范围。

## 使用 Context

`Context` 提供访问资源、文件和系统服务的环境。Activity 本身就是一种 Context。

- `getString(R.string.app_name)` 根据当前资源配置取文字。构建需要页面主题的视图时，使用合适的页面或主题 Context。
- `filesDir` 取得应用内部文件目录，`getSystemService(...)` 获取系统服务。
- 需要长于页面生命周期的对象，在不依赖页面主题时可使用 `applicationContext`。避免长期持有已销毁的 Activity。

## 三个版本号分别看哪里

打开 app/build.gradle.kts。minSdk 26 限制最低安装版本。compileSdk 36 提供编译时可引用的接口。targetSdk 36 参与系统对兼容行为的选择。假设要调用 API 30 才有的接口，在 API 28 设备上要先检查实际系统版本，走兼容实现或禁用对应功能。提高编译版本不会把新系统功能带到旧设备。

[构建版本设置](https://developer.android.com/build#module-level) · [从通知启动页面](https://developer.android.com/develop/ui/views/notifications/navigation)

## 延伸核对

- [应用基础与四大组件](https://developer.android.com/guide/components/fundamentals)
- [进程与生命周期](https://developer.android.com/guide/components/activities/process-lifecycle)
- [Context 能提供的环境](https://developer.android.com/reference/android/content/Context)
- [启动时间](https://developer.android.com/topic/performance/vitals/launch-time)
