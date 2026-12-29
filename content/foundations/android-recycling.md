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

## 延伸核对

- [列表复用](https://developer.android.com/develop/ui/views/layout/recyclerview)
- [DiffUtil API](https://developer.android.com/reference/androidx/recyclerview/widget/DiffUtil)
