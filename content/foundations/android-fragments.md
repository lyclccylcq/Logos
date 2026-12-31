# Fragment 留着，旧视图还在吗

## 基本原理

Fragment 可以在 Activity 中承载一部分界面。Fragment 自己和它创建的视图有两套生命周期。Fragment 实例还在时，原来的视图树也可能已被销毁。界面引用和事件订阅必须跟着正确的对象走。

## 先画两条生命线

以 AndroidX Fragment 为例。打开列表 A，记录 onCreate、onCreateView、onViewCreated。在同一容器里 replace 为 B，事务加入返回栈。A 可能走到 onDestroyView，相关视图引用应解除。按返回，A 可以重新创建视图并从状态中恢复列表。把旧视图引用画上叉，再画出新的视图，确认没有旧回调继续更新它。

add 是向容器添加实例，原有视图未必自动隐藏。replace 相当于移除指定容器里已有的相关实例后加入目标。是否能退回取决于是否把对应操作加入返回栈。普通 commit 提交后通常要等主线程处理，不能紧接着假设新视图已可用。

## 返回时重建了谁

打开 notes-android 中 app/src/debug/java/learn/notes 下的 PagesActivity.kt。PageFragment 每创建一次视图就把 created 加一，每销毁一次视图就把 released 加一。按 README 在练习模拟器运行 PageTest。先盖住最后一行，预测返回后两项分别是多少。

| 时刻 | A 的状态 | created、released |
| --- | --- | --- |
| 初次显示 | 能拿到第一棵视图树 | 1、0 |
| 替换为 B 并记入返回栈 | A 的旧视图已销毁 | 1、1 |
| 弹出刚才的操作 | 仍是同一个 A，视图已换成新的 | 2、1 |

测试里的 `assertSame` 比较实例，`assertNotSame` 比较两次拿到的视图。记录旧视图仅用于这次比对。正常页面要在销毁视图时释放相关引用。这里用 `executePendingTransactions()` 让已提交的操作执行完再检查。

对照 noRecordToPop。只把 keep 设成 false，返回栈中没有这条记录，弹出操作返回 false，B 仍是当前项。不要把它推广到进程被系统重建的情况，重建后的实例可能已经更换。

## 翻页和通信

ViewPager2 配合 FragmentStateAdapter 可以按需管理页面。非当前页可能只到 STARTED，远处页面还可能被移除。不能把一次创建当作每次可见。页面身份随数据变化时要给出稳定 ID 并正确判断该 ID 是否仍存在。

一次性结果可用 Fragment Result 在相同管理范围传递，持续共享的可观察状态可以用合适作用域的 ViewModel。按钮引用和视图绑定不要放进共享状态。练习的编辑页走 Activity 与 Compose。为对照传统页面，调试包另有一个独立宿主 PagesActivity。

## 从布局加入还是运行时加入

在布局里的 FragmentContainerView 指定组件类，容器创建时可按配置创建对应 Fragment。也可以只放一个带 ID 的空容器，在代码里用 FragmentManager 提交操作决定加入谁。系统重建可能已经恢复旧实例，先查已保存状态或已有实例，避免每次创建宿主都再加入一份。

[创建并加入 Fragment](https://developer.android.com/guide/fragments/create)

## 延伸核对

[Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle) · [事务](https://developer.android.com/guide/fragments/transactions) · [通信](https://developer.android.com/guide/fragments/communicate) · [ViewPager2](https://developer.android.com/develop/ui/views/animations/screen-slide-2)
