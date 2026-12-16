# 模块化、构建交付与测试

## 1. 怎样拆模块才能减少依赖，为什么按屏幕数拆不一定合适？

先画业务变化和依赖方向。笔记编辑负责输入和保存，列表负责展示和筛选，两者都使用笔记数据。若列表为了打开编辑页直接依赖编辑页面的内部实现，编辑页又为了返回列表引用列表模块，就形成了环。可以把目标标识与必要参数放进窄接口，具体导航由宿主组装。底层数据模块只提供数据能力，无须知道哪个页面会显示错误。

Now in Android 的功能接口与实现分离是一种可参考的选择。它让其他模块只需了解导航契约。一个小功能若经常和另一个功能同时改动，拆得过细也会增加构建配置、依赖注入和跨模块测试成本。

### 追问 · 怎样判断这次拆分值不值？

选取团队真实常改的几类变更，例如改一个按钮、改数据模型、替换网络库。记录改动前后受影响的模块、执行任务和增量构建时间，区分首次构建与缓存命中。再看是否能独立替换数据实现、运行功能测试、限制内部细节的引用。模块数量本身没有明确的好坏方向。

核对依据　[模块化指南](https://developer.android.com/topic/modularization) · [构建依赖配置](https://developer.android.com/build/dependencies) · [Gradle 的 api 与 implementation](https://docs.gradle.org/current/userguide/java_library_plugin.html)

## 2. Gradle 的 api、implementation 和 compileOnly 有什么差别？

设 app 依赖 editor，editor 的实现使用一个 Markdown 解析库。若 editor 的公共接口只接收 String，解析库完全藏在内部，通常使用 implementation 就足够。app 的编译不需要直接看到解析库类型，运行时仍会按依赖解析和打包规则提供所需代码。

如果 editor 公开的方法返回解析库的 Node，app 在编译调用时就可能需要该类型。可把依赖声明为 api，或者重新设计边界，向外返回项目自己的文档模型。前者方便调用，代价是让下游的编译接口依赖这个库。

compileOnly 表示当前模块编译时需要该依赖，不能指望该声明自动把它带到运行时。只有确实由平台或宿主在执行环境提供等情况才适合这样选择，并注意 Android 插件对不同依赖类型的限制。

### 追问 · Now in Android 里的 feature:topic:api 就是 Gradle 的 api 吗？

前者是模块名，表示作者选择放在该模块中的公开契约。后者是依赖配置。一个实现模块完全可以用 implementation 依赖另一个功能的 api 模块。验证时分别查看编译与运行的依赖图，不能只凭字符串里含有 api 就判断传播关系。

核对依据　[构建依赖配置](https://developer.android.com/build/dependencies) · [Gradle 的 api 与 implementation](https://docs.gradle.org/current/userguide/java_library_plugin.html) · [模块化指南](https://developer.android.com/topic/modularization)

## 3. 本地 APK 工作正常，通过应用包交付后资源却找不到，怎么查？

先记录实际安装了哪组产物。APK 是可安装包，Android App Bundle 是一种发布格式。分发系统可以按设备条件生成基础、配置和功能等多个 APK。开发时装过一个包含全部内容的包，不能证明目标设备已获得同样的资源与功能。

先确认提交、产品风味、构建类型、语言、密度、系统版本和处理器架构。对照合并后的清单与资源结果，检查资源是否只存在于某个变体或尚未安装的按需模块。对动态构造资源名的路径，再确认启用资源缩减时是否保留。必须提供合适的默认资源，不能假设任意语言都存在同名限定目录。

### 追问 · 只有第三方登录在分发版失败，仍要先看资源吗？

症状已经变化。优先比对 applicationId、回调配置与实际安装包的签名证书。使用应用签名托管时，上传密钥与给用户设备上 APK 签名的密钥可能不同。核对第三方服务登记的标识和公开证书指纹即可，私钥不应进入日志或测试夹具。最后用同等交付条件的测试渠道回归。

核对依据　[Android App Bundle](https://developer.android.com/guide/app-bundle) · [构建变体](https://developer.android.com/build/build-variants) · [应用签名](https://developer.android.com/studio/publish/app-signing) · [资源限定符](https://developer.android.com/guide/topics/resources/providing-resources)

## 4. R8 让 release 崩溃，为什么不能直接保留所有类？

优化器从入口和可见引用推断哪些代码需要保留，并可能改变名称和结构。通过固定字符串反射创建的类型、序列化依赖的字段名称或由框架读取的元数据，可能没有直接的静态引用。真正的问题是运行时依赖没有被准确表达。

先拿到与崩溃版本完全对应的构建标识和映射文件，恢复可读调用栈。固定同一变体、输入和设备，对照开启或关闭某项优化后的行为。检查目标类型是否存在、构造方法是否保留、名称是否符合约定，以及库是否随包提供了消费端规则。不要把 release 与 debug 的所有配置差异都算到 R8 上。

### 追问 · 最小修正应该怎样定？

能用显式注册或代码生成表达依赖，就减少动态字符串查找。确实需要反射时，按实际依赖保留需要的类、成员、名称或属性，限定范围。全量保留可能暂时掩盖症状，却会削弱优化并掩盖下一次回归。用最初失败的路径跑一次接近发布条件的测试，另比较产物大小和启动行为。

核对依据　[R8 优化](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization) · [缩减保留规则](https://developer.android.com/topic/performance/app-optimization/add-keep-rules) · [构建变体](https://developer.android.com/build/build-variants)

## 5. 明明打印出相同的类名，为什么强制转换仍可能失败？

先把“名字相同”“是否找到定义”“是否可以赋给目标类型”分开。普通单进程应用里，不同模块往往最终由同一套运行时加载安排处理。只有看到多个定义类加载器等证据，才应把类型身份冲突列为根因。不能从 Gradle 模块多就直接推断每个模块拥有独立类加载器。

设宿主和隔离的测试组件都带了一份同名的 `demo.Note` 定义。若运行时分别由两个加载器定义，类名可以相同，类型身份却不同。宿主拿自己的 Note 去转换组件返回的实例，可能抛出 ClassCastException。相反，两个发起加载的对象若最终委派给同一个父加载器定义这个类，就没有这类身份分裂。

```kotlin
fun inspect(expected: Class<*>, value: Any): List<Boolean> {
    val actual = value.javaClass
    return listOf(
        expected.name == actual.name,
        expected === actual,
        expected.isInstance(value)
    )
}
```

同一类型的直接实例返回三个 true。两个加载器分别定义的同名普通类，且没有子类型关系时，结果是 true、false、false。一个正常的子类实例也可能与期望类不完全相同，但第三项应为 true。

### 追问 · 如果异常其实是 ClassNotFoundException 呢？

这时先核对最终安装的分包、类名、压缩映射和请求加载器的可见范围，定位为什么找不到定义。处理类型身份冲突则要统一接口与数据类型的定义来源，或者采用明确的值传递协议。复现时保留构建版本、异常种类、期望和实际类型及加载器信息，避免记录业务对象内容。

核对依据　[ClassLoader](https://developer.android.com/reference/java/lang/ClassLoader) · [PathClassLoader](https://developer.android.com/reference/dalvik/system/PathClassLoader) · [JVM 规范第 5.3 节](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html#jvms-5.3) · [Android 运行时](https://source.android.com/docs/core/runtime)

## 6. 怎样给带防抖、重试和 Flow 的搜索页写不依赖真实时间的测试？

把输入、调度器和返回顺序都置于测试控制下。仓库替身只记录请求，由测试代码决定何时成功、失败或取消。用 runTest 和共享同一个测试调度器的调度器实例控制虚拟时间，避免测试里直接睡眠。业务代码若硬编码真实的 IO 调度器或系统时钟，那些工作不会自动跟随虚拟时间。

以下是一个验证时间边界的核心例子。StandardTestDispatcher 共享 runTest 的 testScheduler，需使用 kotlinx-coroutines-test 与相应测试依赖。

```kotlin
@OptIn(ExperimentalCoroutinesApi::class)
@Test fun delayedSearch() = runTest {
    val recorded = mutableListOf<String>()
    val job = launch(StandardTestDispatcher(testScheduler)) {
        delay(300)
        recorded += "B"
    }
    runCurrent()
    advanceTimeBy(299)
    assertTrue(recorded.isEmpty())
    advanceTimeBy(1)
    runCurrent()
    assertEquals(listOf("B"), recorded)
    job.join()
}
```

这只检查延时机制。真正的搜索测试还要注入 A、B 两次输入，确认 A 是否发出，让已发出的请求按相反顺序完成，断言最后只显示 B。

### 追问 · 为什么 stateIn 的 value 一直是初始值？

使用 WhileSubscribed 等依赖订阅的策略时需要真的启动收集者。可以放在测试的 backgroundScope，以便测试结束时取消无限流。断言当前状态时，还要给调度器机会运行已经排队的任务。

核对依据　[测试协程](https://developer.android.com/kotlin/coroutines/test) · [测试数据流](https://developer.android.com/kotlin/flow/test) · [runTest 契约](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-test/kotlinx.coroutines.test/run-test.html)

## 7. 单元测试都通过，怎么证明用户真正能完成编辑？

先把同一个风险拆成不同层次的检查。纯本地测试验证输入规范化、草稿状态转换和旧结果拒收。真实 Room 测试验证事务和迁移。设备上的界面测试负责点击、资源、生命周期和系统交互。各层都要说出自己无法覆盖的部分。

以“输入标题、旋转、继续输入、保存、再打开”为例。准备独立测试账号与临时数据库。用界面语义查找标题框并输入内容，触发真实重建后检查文本和当前记录 ID。继续修改并确认保存，再从列表重新打开，核对最终内容、记录条数与脏标志。不要只断言出现过一次成功提示。

### 追问 · 如何避免设备测试偶发失败？

用可控的数据源和时钟减少外部变化。等待明确的界面状态或后台空闲条件，避免写死等待几秒。Compose 测试能与部分框架工作同步，外部网络、独立线程和第三方回调仍需注入替身或明确的同步点。失败时保留测试构建、操作序列和不含敏感数据的诊断信息。最后另做进程被回收后从任务恢复的实验，避免把 Activity 重建误认为进程重建。

核对依据　[测试基础](https://developer.android.com/training/testing/fundamentals) · [Compose 测试](https://developer.android.com/develop/ui/compose/testing) · [ActivityScenario](https://developer.android.com/reference/androidx/test/core/app/ActivityScenario) · [测试数据库迁移](https://developer.android.com/training/data-storage/room/testing-db)
