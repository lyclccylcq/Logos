# 应用入口、进程与 Context

## 基本原理

Android 应用由系统按需启动的组件组成。APK 是安装包，清单声明应用组件和入口。系统收到启动请求后先找到目标组件。冷启动时还要先创建应用进程，再在进程中创建页面实例。进程可以容纳多个组件，主线程负责分发界面事件和生命周期回调。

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

## 延伸核对

- [应用基础与四大组件](https://developer.android.com/guide/components/fundamentals)
- [进程与生命周期](https://developer.android.com/guide/components/activities/process-lifecycle)
- [Context 能提供的环境](https://developer.android.com/reference/android/content/Context)
- [启动时间](https://developer.android.com/topic/performance/vitals/launch-time)
