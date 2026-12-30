# Fragment 留着，旧视图还在吗

## 基本原理

Fragment 可以在 Activity 中承载一部分界面。Fragment 自己和它创建的视图有两套生命周期。Fragment 实例还在时，原来的视图树也可能已被销毁。界面引用和事件订阅必须跟着正确的对象走。

## 先画两条生命线

以 AndroidX Fragment 为例。打开列表 A，记录 onCreate、onCreateView、onViewCreated。在同一容器里 replace 为 B，事务加入返回栈。A 可能走到 onDestroyView，相关视图引用应解除。按返回，A 可以重新创建视图并从状态中恢复列表。把旧视图引用画上叉，再画出新的视图，确认没有旧回调继续更新它。

add 是向容器添加实例，原有视图未必自动隐藏。replace 相当于移除指定容器里已有的相关实例后加入目标。是否能退回取决于是否把对应操作加入返回栈。普通 commit 提交后通常要等主线程处理，不能紧接着假设新视图已可用。

## 翻页和通信

ViewPager2 配合 FragmentStateAdapter 可以按需管理页面。非当前页可能只到 STARTED，远处页面还可能被移除。不能把一次创建当作每次可见。页面身份随数据变化时要给出稳定 ID 并正确判断该 ID 是否仍存在。

一次性结果可用 Fragment Result 在相同管理范围传递，持续共享的可观察状态可以用合适作用域的 ViewModel。按钮引用和视图绑定不要放进共享状态。notes-android 直接用 Activity 与 Compose，这个练习用纸面生命周期记录对照传统页面。

## 从布局加入还是运行时加入

在布局里的 FragmentContainerView 指定组件类，容器创建时可按配置创建对应 Fragment。也可以只放一个带 ID 的空容器，在代码里用 FragmentManager 提交操作决定加入谁。系统重建可能已经恢复旧实例，先查已保存状态或已有实例，避免每次创建宿主都再加入一份。

[创建并加入 Fragment](https://developer.android.com/guide/fragments/create)

## 延伸核对

[Fragment 生命周期](https://developer.android.com/guide/fragments/lifecycle) · [事务](https://developer.android.com/guide/fragments/transactions) · [通信](https://developer.android.com/guide/fragments/communicate) · [ViewPager2](https://developer.android.com/develop/ui/views/animations/screen-slide-2)
