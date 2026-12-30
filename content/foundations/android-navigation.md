# 返回栈、外部链接与结果回传

## 基本原理

返回栈说明从哪个页面退到哪里。发出 Intent 后，系统结合目标、当前任务、清单启动模式和本次标记决定新建或复用实例。一个入口可在创建时拿到参数，也可能后来收到新参数。

## 两种返回亲手做

在 notes-android 输入两侧都带空格的 A，点“预览并返回”。NotesActivity 用显式 Intent 指定 PreviewActivity，把短字符串放在 text 参数里。先按系统返回，表示取消，A 两侧空格应保留。再次预览，点“去掉首尾空格并返回”。这次目标用 setResult 和 finish 回传，注册的 Activity Result 回调看到成功结果才更新草稿。

对照 NotesActivity.kt 与 PreviewActivity.kt。两边的键、值类型与缺省处理必须一致。大量数据或敏感内容适合传受控标识再按权限读取。配置重建后，按稳定次序重新注册回调。

## 三张纸推一次入栈

假设都在当前任务，目标默认是标准模式，没有其他特殊标记。把 A 放底下，B 放中间，C 放顶上。灰掉的纸表示被移除的实例。

| 打开动作 | 栈和实例 |
| --- | --- |
| 再开 B | A、B、C、新 B |
| B 采用 singleTop | 顶部是 C，仍可新建 B |
| 再开 C 并用 SINGLE_TOP | 顶上的 C 收到 onNewIntent |
| 指向 B，CLEAR_TOP 加 SINGLE_TOP | C 离开，原 B 接新参数 |

singleTask 涉及已有任务和上方页面清除，NEW_TASK 也可能找到可复用的任务。NEW_TASK 配合 CLEAR_TASK 则可清空关联任务再放入新入口。实际判断要同时记录任务归属、当前栈、标记、启动模式和返回预期。复用时用 onNewIntent 处理新输入，必要时更新组件保存的 Intent。让一次性事件按编号去重。

## 一个链接去哪一页

外部打开笔记链接前先拆出动作、类别、地址和参数。隐式请求由系统检查组件过滤器。可从浏览器进入的目标通常需要 VIEW、DEFAULT、BROWSABLE 和匹配的 scheme、host、path。已验证的 App Links 还要建立域名与应用的关联。是否能从其他应用进入也受导出及权限设置影响。

即使链接匹配成功也要检查参数格式、当前账号和记录访问权限。未登录时先登录，切换账号后重新校验。实验里的 PreviewActivity 只在应用内使用，不对外导出。

## 拿两个任务做对照

每次都重置纸面状态。任务甲是 A、B、C，任务乙是 X、Y，最后一张在顶，B 使用 standard 模式。先在甲内从 C 发起，接着从乙发起。下表给定任务选择结果，最后一行单独改变可复用条件。

| 调用和条件 | 甲最终留下的页面 | B 走哪条路 |
| --- | --- | --- |
| C 只用 CLEAR_TOP 指向 B | A、新 B | 原 B 与 C 都退出，新 B 收到创建参数 |
| C 再加 SINGLE_TOP | A、原 B | 原 B 复用，接收 onNewIntent |
| Y 用 NEW_TASK、CLEAR_TOP 和 SINGLE_TOP，系统找到并选中甲 | A、原 B | 切回甲，清掉 C，B 接收新参数 |
| 同样从 Y 发起，改用独立任务条件，使系统未选中甲且新建丙 | 甲的 A、B、C 不变 | 丙以新 B 开始 |

最后两行的任务选择条件不同。先确定入口、任务亲和关系和已有实例，再作清理和复用判断。新任务并不要求新进程。画完后分别写下一次返回会去哪里。前三行若在 B 内执行常规结束，甲内还剩 A。丙的根页面返回还要考虑系统版本与入口行为。

[启动模式和标记的组合](https://developer.android.com/guide/components/activities/tasks-and-back-stack#IntentFlags)

## 延伸核对

[任务与返回栈](https://developer.android.com/guide/components/activities/tasks-and-back-stack) · [Intent 匹配](https://developer.android.com/guide/components/intents-filters) · [链接验证](https://developer.android.com/training/app-links) · [结果回传](https://developer.android.com/training/basics/intents/result)
