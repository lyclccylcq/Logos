# 请求、存储与离线一致性

## 1. OkHttp 的 Dispatcher 限制并发，ConnectionPool 也限制同一件事吗？

先画调用层和连接层。应用提交一个 Call。同步 execute 在调用线程执行。异步 enqueue 交给调度器，可能先进入等待队列。Dispatcher 决定何时让更多异步请求运行，存在总量和同一主机等限制。它不会替同步调用者自动创建后台线程。

连接池处理已经建立的连接能否复用、空闲连接保留多久等问题。空闲连接上限并非全局并发请求上限。一个符合条件的 HTTP/2 连接可以同时承载多条流，一个逻辑请求也可能因重定向或恢复经历多次网络交换。

假设日志显示同时发起 20 次图片加载，只看到两条 TCP 连接。不能由此断言只有两张图片正在下载。先按请求记录提交、获得执行机会、拿到连接、收到响应头和读取结束的时间，再分辨在调度器排队、建立连接还是等待服务器。

### 追问 · 提高并发阈值就能提速吗？

只有排队确实是瓶颈且下游还有余量时才可能有收益。更高并发还会增加解码、内存与服务端压力。先检查是否存在重复请求、已滚出屏幕却仍在执行的任务、未关闭的响应体，再用相同输入比较高分位延迟和错误率。

核对依据　[OkHttp 调度器源码](https://github.com/lysine-dev/okhttp/blob/parent-5.1.0/okhttp/src/commonJvmAndroid/kotlin/okhttp3/Dispatcher.kt) · [OkHttp 连接池源码](https://github.com/lysine-dev/okhttp/blob/parent-5.1.0/okhttp/src/commonJvmAndroid/kotlin/okhttp3/ConnectionPool.kt) · [进程与线程](https://developer.android.com/guide/components/processes-and-threads)

## 2. Retrofit 的接口调用怎样变成请求？超时以后可以直接重试吗？

Retrofit 根据接口方法和注解描述构造请求。create 为接口提供代理，调用时查找或解析相应的方法信息。参数与转换器负责把业务输入转换为请求内容，底层 Call.Factory 通常来自 OkHttp。响应体转换为目标数据类型，调用适配逻辑再把执行方式连接到声明的返回形式，例如 Call 或挂起接口。

出错要先定位层次。DNS 失败、连接超时、已经收到 HTTP 失败状态、成功状态但正文不符合预期，分别需要不同处理。返回 Response 的接口能让调用方检查状态码，直接返回业务对象的挂起接口遇到 HTTP 失败通常走异常路径。不要把解析失败统一说成没有网络。

### 追问 · 创建笔记的请求超时，服务端到底有没有写入？

仅凭超时无法判断。请求可能还没发出，也可能服务器已提交但确认丢失。设计可重试写入时，客户端为一次逻辑操作生成稳定标识，服务端按账号和标识记录处理结果。客户端重试同一内容时复用标识，改变业务内容时产生新标识。对不具备这个协议的接口，先查询状态或要求用户确认，避免无条件重复创建。

核对依据　[Retrofit 代理源码](https://github.com/lysine-dev/retrofit/blob/3.0.0/retrofit/src/main/java/retrofit2/Retrofit.java) · [OkHttp 调度器源码](https://github.com/lysine-dev/okhttp/blob/parent-5.1.0/okhttp/src/commonJvmAndroid/kotlin/okhttp3/Dispatcher.kt) · [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)

## 3. 调试包能访问，发布包却报证书错误，怎样定位并安全修复？

先锁定请求的真实目标和失败层。记录不含账号、令牌和正文的构建变体、测试设备系统版本、目标主机、时间和异常类别。区分域名解析失败、连接失败、TLS 握手或主机名校验失败，以及已经收到的 HTTP 拒绝响应。处理 401 的刷新逻辑无法解决握手错误。

假设调试包访问测试环境，信任团队的调试证书颁发机构。发布包访问正式域名。先确认变体选出的基础地址和合并后的清单，再在受控环境核对服务端证书的域名、有效期、完整证书链和测试设备时间。若服务端缺少中间证书，修复服务端配置。若发布包意外连向测试环境，修正构建输入，检查交付物里的实际配置。

### 追问 · 可以给所有变体都信任一套开发证书吗？

开发环境确需自有证书时，用网络安全配置的 `debug-overrides` 将调试信任限定到可调试构建，保留平台的证书和主机名验证。发布配置只接受业务所需的信任范围。把调试环境方便连通当成正式客户端的信任规则，会把调试边界带入真实数据流。

回归时给发布候选包使用测试账号和隔离服务，分别验证符合正式信任策略的服务可连、仅受调试证书信任的服务被拒绝、主机名不匹配被拒绝。另测握手成功但账号无权访问的响应，确保客户端不会把传输成功当成业务授权。

核对依据　[Android 网络协议](https://developer.android.com/privacy-and-security/security-ssl) · [网络安全配置](https://developer.android.com/privacy-and-security/security-config) · [安全检查清单](https://developer.android.com/privacy-and-security/security-tips)

## 4. 保存配置、笔记和封面文件，为什么不全放到同一张表？

先按访问模式区分。少量设置需要读写一份一致的偏好，例如排序字段和方向，可以用 DataStore。笔记需要按账号筛选、分页、关联标签或批量修改，适合 Room 与 SQLite。大封面主要按顺序读取，通常保存在受控文件位置，表中保存稳定标识、版本和位置。

这些选择决定了事务边界。替换封面时，数据库事务无法自动回滚一次普通文件写入。可先在同一文件系统写完新文件并校验，再更新记录指向新版本。确认提交后清理不再使用的旧文件。异常中断时，后台检查无引用的临时文件。若旧文件仍被其他记录共享，需要先核对引用。

### 追问 · SharedPreferences.apply 不是异步吗，为什么仍可能影响界面？

apply 会先更新内存，再安排持久写入。未完成的落盘工作仍可能在组件生命周期切换时造成等待。commit 同步报告写入成功与否，放在主线程同样有阻塞风险。大量或频繁更新不应只靠在这两个方法间切换来解决。先确定一致性和丢失代价，再选合适的存储及写入批次。

核对依据　[DataStore](https://developer.android.com/topic/libraries/architecture/datastore) · [Room](https://developer.android.com/training/data-storage/room) · [SharedPreferences](https://developer.android.com/reference/android/content/SharedPreferences)

## 5. Room 升级加一个非空字段，如何保住已有用户的数据？

设版本 1 的 note 表只有 id 和 title。版本 2 需要归档标志，产品约定所有已有笔记都未归档。要同时处理升级库和全新安装库，约束与默认值应一致。

```sql
CREATE TABLE note(id INTEGER NOT NULL PRIMARY KEY, title TEXT NOT NULL);
INSERT INTO note VALUES(7, 'Alpha'), (9, 'Beta');
ALTER TABLE note ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
SELECT id, title, archived FROM note ORDER BY id;
```

两条旧记录都应存在，标题不变，archived 均为 0。实际 Room 迁移只执行针对旧结构的变更语句，建旧表和插入是测试夹具。新实体应在数据库层声明一致的默认值，例如 `@ColumnInfo(defaultValue = "0")`。仅给 Kotlin 构造函数参数一个默认值，不会自动给 SQLite 添加相同约束。

### 追问 · 为什么只从上一版升级一次还不够？

用户可能跳过多个版本。导出并保留各版 schema，使用 MigrationTestHelper 构造旧库、填入边界数据、执行实际迁移并校验最终结构。再查询业务内容，检查索引、唯一性、外键与多步迁移路径。对不可丢的草稿，不应用破坏性重建掩盖迁移遗漏。

核对依据　[Room 迁移](https://developer.android.com/training/data-storage/room/migrating-db-versions) · [测试 Room 数据库](https://developer.android.com/training/data-storage/room/testing-db) · [Room 事务](https://developer.android.com/reference/androidx/room/Transaction)

## 6. Room 已有缓存，如何避免一次旧网络响应覆盖较新的数据？

先约定界面观察本地数据库。刷新时取远端数据，确认版本与归属后用事务更新本地。这样同一屏幕不会在两套来源之间随机切换，但本地数据库本身仍可能被过期写入污染。

假设请求 A 先发，返回版本 8。请求 B 后发先到，已将记录写成版本 9。若 A 随后无条件覆盖，就会倒退。只有服务端保证同一记录的修订号可比较时，才可以用条件写入。下面演示同一账号同一记录的竞争。

```sql
CREATE TABLE note(account TEXT, id INTEGER, rev INTEGER, title TEXT,
                  PRIMARY KEY(account, id));
INSERT INTO note VALUES('demo', 7, 9, 'new');
UPDATE note SET rev = 8, title = 'old'
WHERE account = 'demo' AND id = 7 AND rev < 8;
SELECT rev, title FROM note WHERE account = 'demo' AND id = 7;
```

查询仍得到 9 和 new。实际代码需绑定参数，检查受影响行数，并处理尚无本地记录的插入分支。若本地还有待传编辑，应单独保护这份用户意图。

### 追问 · 用客户端发请求的顺序代替版本可以吗？

它可以表达本屏幕希望显示哪次查询，但无法证明服务器上哪份业务数据更新。没有可比较版本时，需要服务端的条件写入协议、重新读取或显式冲突解决。不同查询、账号与分页范围也要分开。

核对依据　[离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first) · [Room 事务](https://developer.android.com/reference/androidx/room/Transaction) · [Room 异步查询](https://developer.android.com/training/data-storage/room/async-queries)

## 7. 分页加载、下拉刷新与离线编辑撞在一起，怎样保持列表一致？

先把“属于哪一页”和“这条记录是什么”分开。记录表可按账号和记录 ID 保存实体。另用查询与排序条件标识一份结果集合，保存成员关系、顺序和下一页游标。刷新某个筛选条件，不能顺手删掉另一页共享的记录，更不能删除未上传的本地修改。

使用 Paging 与 RemoteMediator 时，界面从本地 PagingSource 读，远程加载把结果和分页键一起写入数据库。提交后数据源失效，新的本地读取产生更新。刷新与追加都要使用同一查询身份，旧代次的请求不能把游标写回新集合。失败时保留已有数据，分别显示首次加载、刷新和追加错误。

### 追问 · 刷新得到空列表，是否应该立刻清空本地？

先判断请求是否成功，空列表是权威快照、增量中没有变化，还是已经到达最后一页。这三者含义不同。完整快照可以在事务里替换相应成员关系，增量空结果通常无需删除，页尾只结束追加。还要合并本地待处理的插入和删除意图。用假服务按刷新后旧追加才返回的顺序测试，断言记录、顺序与游标一致。

核对依据　[Paging 网络和数据库](https://developer.android.com/topic/libraries/architecture/paging/v3-network-db) · [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first) · [Room 事务](https://developer.android.com/reference/androidx/room/Transaction)
