# RecyclerView 列表复用与数据绑定

## 基本原理

RecyclerView 是按需创建和复用条目视图的列表组件。它会让同一份条目视图先后显示不同数据。Adapter 负责创建和绑定 ViewHolder。条目位置可能因插入、删除和排序变化，记录的稳定标识才适合判断它是谁。

## 初始化和绑定

在页面创建列表后设置 `recyclerView.layoutManager = LinearLayoutManager(context)` 和 `recyclerView.adapter = adapter`。

| 方法 | 需要做什么 |
| --- | --- |
| `onCreateViewHolder` | 创建条目视图，保存常用子控件引用 |
| `onBindViewHolder` | 根据当前数据设置文字、图片、可见性和选中状态，包括空值和默认状态 |
| `getItemCount` | 返回当前记录数量 |
| `onViewRecycled` | 取消不再需要的工作，释放与旧记录关联的资源 |

## 更新和异步结果

用 `ListAdapter.submitList` 提交新的列表快照。`DiffUtil.ItemCallback` 的 `areItemsTheSame` 比较记录身份，`areContentsTheSame` 比较显示内容。

重新绑定时先清空旧图片，再加载新图片。回调写入前核对当前绑定的记录 ID、图片版本或请求标识，避免旧请求覆盖新结果。点击时如需位置，读取最新 `bindingAdapterPosition` 并处理 `NO_POSITION`。

## 两层相等各回答一个问题

旧数据为“编号 7，标题 A”，新数据为“编号 7，标题 B”。按稳定编号判断是同一条记录，显示内容却已变化，应该更新。若先直接改掉旧对象再提交同一个列表，差分时两边都可能看到 B。保留旧快照并提交新对象。

绑定时可能产生多次更新。异步图片请求除了校验记录编号，还要核对本次地址或版本。Glide 可按生命周期管理请求，缓存涉及活跃资源、内存与磁盘等层次，缓存键还与大小、变换、签名等有关。复用到无图项也要取消旧请求并设置占位。不要把列表位置当成永久身份。

[DiffUtil 比较项](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil.ItemCallback) · [Glide 缓存](https://bumptech.github.io/glide/doc/caching.html)

## 同一张封面滚回来，具体复用了什么

以 Glide 4.16 的常见用法追一次。界面主线程传入有效的 AndroidX Fragment 时可按组件寿命管理请求。传入 applicationContext 的请求管理器跟随应用范围，不会因为退出某一页就自动知道这张图不需要了。页面对象也可能比它的视图活得久，按具体目标及时清理请求和引用。

1. 7 号的 100 像素封面仍在别处显示，另一处按相同条件请求，可先查活跃资源。无人显示但还在内存时，可能命中内存缓存。
2. 内存未命中，再看已处理资源的磁盘缓存和原数据的磁盘缓存。是否实际写入这些层取决于缓存策略等配置。改成 300 像素或加入裁剪，处理后的结果可能要重做，原数据仍有机会复用。
3. 行已经绑给 9，而 9 没有封面。先清理上一项请求，明确设置无图状态。复用 Bitmap 内存池中的空间，只表示可用那块内存放新像素，不能据此认定拿到了正确图片。
4. 在练习包运行 `gradle :app:testDebugUnitTest --tests "*ChangesTest"`。其中 adapterFullyRebindsAReusedRow 用字符串模拟封面，只验证重新绑定，没有统计真实 Glide 命中率。

[Glide 4 缓存键与查找次序](https://bumptech.github.io/glide/doc/caching.html) · [请求管理器的范围](https://github.com/bumptech/glide/blob/v4.16.0/library/src/main/java/com/bumptech/glide/manager/RequestManagerRetriever.java) · [位图池](https://github.com/bumptech/glide/blob/v4.16.0/library/src/main/java/com/bumptech/glide/load/engine/bitmap_recycle/BitmapPool.java)

## 固定的是列表还是每行

先把列表外框画成 360 × 600 的矩形。短文占 60 高，长文占 120 高，改标题后长文变成 180 高。如果父布局始终给列表相同的尺寸，外框仍是 360 × 600，内容改变只会改变滚动范围等内部结果。这时可以考虑 `setHasFixedSize(true)`。它允许框架利用“适配器内容不会改变列表自身尺寸”这个条件。

再把列表改成按内容包裹，高度随未超上限的行数增长。两行都高 60，增加一行后外框可能从 120 变成 180。这时即使每行一样高，也不能承诺外框不变。父布局自身变化仍可能改变外框。把复用、测量和图片加载分开，对同一批数据记录慢帧与内存后再作判断。

[RecyclerView 的尺寸约定](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView#setHasFixedSize(boolean))

## 延伸核对

- [列表复用](https://developer.android.com/develop/ui/views/layout/recyclerview)
- [DiffUtil API](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil)
