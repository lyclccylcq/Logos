# 一条 Android 请求怎样发出、等待和返回

## 基本原理

一次“读取笔记”的调用可以经历调度、拦截器、连接选择、安全校验、发送和转换。一次调用可能来自缓存，也可能发生多次网络交换。最后还要判断结果是否属于当前页面和账号。

## 沿编号 7 走一遍

Retrofit 把接口方法上的 HTTP 注解、路径参数和调用参数组合成请求。常见实现通过动态代理处理接口调用，交给调用工厂执行，用转换器处理正文，用适配机制交付目标返回类型。`GET /notes/7` 的 7 是路径参数。响应 200 之后正文格式不匹配，仍可能转换失败。

OkHttp 中 Dispatcher 管理异步调用的调度及并发，ConnectionPool 负责复用合适的连接。应用拦截器可看到一次逻辑调用，网络拦截器针对实际的网络交换，缓存直接命中时可能根本不经过网络。使用结束要关闭响应体，使相关资源可释放或复用。

拿一条纸面记录“排队 80、建立连接 120、等待响应 240、读取解析 60 毫秒”。总耗时为 500 毫秒。区分整次调用、连接、读和写的超时。保存类请求超时后，先查同一请求号的处理状态。即使取消过时请求，显示前仍要比较当前记录、账号和请求号。

## 连接为什么只在一种构建里失败

先核对构建变体所用域名、设备时间、证书有效期、主机名、证书链和可信根。对照合并后的清单、网络安全配置和仅调试时使用的信任设置。在相同设备上核对发布变体的具体异常。不要关闭主机名检查或无条件接受所有证书。

旧项目可能用 Volley 的请求队列、缓存与回调，或用绑定工具生成视图引用。迁移时分别核对取消、缓存键、错误映射、响应线程和视图寿命。不能因库名改变就删去这些行为。

## 网页与应用的边界

WebViewClient 参与导航等事件，WebChromeClient 处理网页界面相关回调。收到页面加载回调不保证业务数据已就绪。只加载符合明确来源规则的受信内容，跳转也重新校验。没有必要时关闭脚本和原生桥。必须通信时限制可信来源与可调用操作，对每次参数和权限重新校验，不把私有信息交给不受信页面。

notes-android 没有网络权限。它用两次延时模拟回调顺序，能检验迟到结果处理，不能检验真实连接和证书。需要观察状态码时使用网络课 notes-wire 的本机浏览器练习。

## 老库如何拆开读

Volley 用 RequestQueue 组织请求，缓存调度、网络工作和结果交付各有位置。页面离开时按标签取消不需要的请求。先说清缓存、失败和回调交付，再考虑换库。旧式 Butter Knife 会根据注解在编译时生成视图或事件绑定代码，Fragment 的旧视图销毁时要解绑。现在维护代码时可评估迁到 View Binding。

WebView 退出时停止页面工作，解除回调、观察与不再需要的接口引用，按所有权从视图层级移除后再调用 destroy。不要让长期持有者保留 Activity，销毁后也不能继续调用这个对象。遇到内存上升先对照反复进出前后的存活对象与路径。

[Volley 的队列](https://google.github.io/volley/requestqueue.html) · [Butter Knife 项目说明](https://github.com/JakeWharton/butterknife) · [WebView API](https://developer.android.com/reference/android/webkit/WebView)

## 对照三次连接和一次拒绝访问

先到网络课的本地实验跑 trust.py。第一轮不信任给出的临时证书，即使名字对也失败。第二轮受信但请求 other.test，证书只标明 notes.test，照样失败。第三轮两项都满足才有业务数据。实验用 Python 演示协议检查，Android 工程本身不发外网请求。

再加入一个纸面结果，受信服务为另一账号的记录返回 HTTP 403。此时应核对登录主体和业务授权。不能把有 HTTP 响应的权限问题与建立连接前的证书错误混在一起。若只在发布版握手失败，比较实际域名、证书链和调试专用的信任配置，保持验证开启。日志只记失败阶段和脱敏信息。

[Android 网络协议的证书检查](https://developer.android.com/privacy-and-security/security-ssl)

## 三次调用有几次真的经过网络

解压 notes-android。在包含 app 的目录执行 `gradle -p http run`。这是一个独立的 Java 控制台程序，只连接自己在本机回环地址启动的服务，不改变手机应用权限。JDK 17 或 21，Gradle 8.13，首次需要联网下载依赖。

先读 http 下的 NotesApi.java。`get(7)` 交给 Retrofit 的接口代理，按注解把编号填进路径，得到可执行的调用。这里返回 `Call<Item>`，适配机制负责如何暴露调用，Items 转换器负责把响应正文读成 Item。具体发送由 OkHttp 完成。

| 输入 | 是否来自缓存 | 应用拦截器累计 | 网络拦截器累计 |
| --- | --- | --- | --- |
| 7 | 否 | 1 | 1 |
| 再查 7 | 是 | 2 | 1 |
| 8 | 否 | 3 | 2 |

第二次 7 有仍然新鲜、允许复用的缓存，应用仍发起一次逻辑调用。该实验的前两次真实网络交换还可以复用一条连接。观察 Loopback.java 统计的不同连接数，若看到不同数字，先核对连接是否关闭、客户端是否共享连接池和响应体是否读完。把服务响应头的缓存策略换成 no-store，预期网络次数变为三，原断言会失败。

再读单独的 9。服务返回 200，内容却不符合转换器所需的格式。HTTP 成功不能替代解析成功，更不能替代业务完成。要重试写请求还要确认之前的效果和去重约定。

[Retrofit 2.11 的服务代理](https://github.com/square/retrofit/blob/2.11.0/retrofit/src/main/java/retrofit2/Retrofit.java) · [转换器](https://github.com/square/retrofit/blob/2.11.0/retrofit/src/main/java/retrofit2/Converter.java) · [OkHttp 拦截器](https://github.com/square/okhttp/blob/master/docs/features/interceptors.md)

## 异步有一人在等，同步请求还能回来吗

继续看 Loopback.java 中的 queue。为了能看清排队，把这一次实验的 Dispatcher 异步并发上限设为 1。第一位进来后由本地服务器暂时等候一个信号。它没有结束前提交第二个异步调用。此时运行 1，等待 1。

1. 立刻从控制台程序调用同步的 execute。这个调用占用自己的调用线程，服务器还有另一条工作线程可回应。实测输出 `sync 200 queued 1`。不要在 Android 界面线程照做。
2. 放行第一位。随后两次异步调用都得到 200。把并发上限改成 2，原先“第二位仍在排队”的检查会失败。
3. 回看上节的两次网络交换。调度器管执行机会，连接池管可复用连接。空闲连接保留数不是同时执行的请求数。实验没用 HTTP/2，不能由此推断多路复用时会有几条连接。

[OkHttp 4.12 调度器](https://github.com/square/okhttp/blob/parent-4.12.0/okhttp/src/main/kotlin/okhttp3/Dispatcher.kt) · [连接池](https://github.com/square/okhttp/blob/parent-4.12.0/okhttp/src/main/kotlin/okhttp3/ConnectionPool.kt)

## 延伸核对

[OkHttp 调用](https://github.com/square/okhttp/blob/master/docs/features/calls.md) · [连接](https://github.com/square/okhttp/blob/master/docs/features/connections.md) · [拦截器](https://github.com/square/okhttp/blob/master/docs/features/interceptors.md) · [Retrofit](https://github.com/square/retrofit) · [Android 网络安全配置](https://developer.android.com/privacy-and-security/security-config) · [WebView 通信边界](https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges)
