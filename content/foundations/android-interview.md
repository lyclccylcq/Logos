# Android 故障复现与验证

## 基本原理

故障复现是重复触发同一个错误，找出它发生的条件。先明确期望行为、实际结果和触发条件。多个异步操作的先后顺序影响结果时，可能存在竞态。先定义始终应该成立的规则，才能判断哪次操作破坏了它。

## 写出可重复的步骤

记录设备、系统版本、构建变体、起始数据和操作顺序。描述具体出错的字段，例如“列表标题正确，封面仍属于上一条记录”。此时要检查的规则是封面必须属于当前绑定的记录和内容版本。

用可控制返回时间的测试替身代替真实网络。让同一个视图先绑定 A 再绑定 B，先返回 B 的结果，再让 A 的结果到达。每次结果到达后都检查视图是否仍显示 B。

## 验证改动

取消旧任务可以减少无效工作。写入结果前再核对绑定标识或本次请求序号，防止迟到的回调覆盖新内容。同一记录连续刷新时，还要区分不同版本。

每次只改变一个条件，对照正常顺序、逆序、取消和重复绑定。把能稳定触发旧错误、修复后能通过的步骤保留为回归测试。

## 延伸核对

- [列表复用](https://developer.android.com/develop/ui/views/layout/recyclerview)
- [Glide 4 缓存](https://bumptech.github.io/glide/doc/caching.html)
- [Android 协程实践](https://developer.android.com/kotlin/coroutines/coroutines-best-practices)
- [测试的范围与替身](https://developer.android.com/training/testing/fundamentals)
