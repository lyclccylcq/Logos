# 一行坏结果是从哪个版本开始的

## 基本原理

沿着父提交能找到的历史叫可达历史。排查错误时，先确认问题的输入和判断方式，再找从哪个版本开始出现变化。提交号便于定位同一次提交，不表示先后大小。

## 先把日志读成问题

| 想回答什么 | 在自己的干净练习库里怎么查 |
| --- | --- |
| 最近三次修改 note.txt 是哪几次 | `git log -3 --oneline -- note.txt` |
| 哪些提交在 HEAD 的历史里却不在 v1 的历史里 | 已有标签时用 `git log --oneline v1..HEAD` |
| 两份最终内容有何区别 | `git diff v1 HEAD -- note.txt` |
| 某次提交具体做了什么 | `git show` 后接真实提交号 |
| 当前第一行最后归到哪次变更 | `git blame -L 1,1 -- note.txt` |

log 的两点范围按可达性排除。diff 在这里比较两个端点的内容。blame 默认不提供某一行的全部历史。读到一次纯排版改动，可进一步看父提交和行为变化。

## 在九个版本里找到第一次失败

运行 notes-git 中的 `python3 history.py --show`。第二段另建新库，依次提交 0 到 8。实验规定“小于 5 正常，从 5 起失败”，已知 0 正常、8 失败。

纸上先查 4，正常，留下 5 到 8。再查 6，失败，候选为 5、6。查 5 失败，首次异常在 5。脚本用 git bisect 切换待测版本并传入 good 或 bad。结束后用 `git bisect reset` 离开本次二分，回到原来分支的 8。不要把这条带 bisect 的命令与移动分支的普通 reset 混用。

再运行 `python3 history.py --first-bad 7 --show`。在这条没有分叉的历史里，最后一个正常版本是 6，第一次失败是 7。核对 last passing value 和 first failing value 两行。用 `git rev-parse` 查询失败提交的父提交，和已确认正常的提交相同，两者中间就没有遗漏。脚本只用这个条件判断这条直线历史，不依赖 Git 提示语。若测试偶尔成功偶尔失败、坏结果曾被修复又复发，先把范围拆开、固定环境并多次验证。不能只靠一次中间检查排除整段历史。

## 最近去过哪里

分支改名、移动或者提交后，先问当前引用还能走到哪些提交。`git reflog` 通常查看本地 HEAD 的位置变化，指定其他引用可查对应日志。原来去过的位置可能仍在其中，先用 show 核对，再从正确位置建立新分支保留。换一份克隆，原机器的本地日志不会自动跟过来。

引用日志有保留期限，也不记录每次未保存的输入。Git 会维护和整理对象，失去可达引用且满足清理条件的对象可能被回收。不要把维护命令当成还原手段。重要工作先提交或妥善备份。

## 延伸核对

[版本与范围](https://git-scm.com/docs/gitrevisions) · [日志](https://git-scm.com/docs/git-log) · [逐行追踪](https://git-scm.com/docs/git-blame) · [二分定位](https://git-scm.com/docs/git-bisect) · [引用日志](https://git-scm.com/docs/git-reflog) · [仓库维护](https://git-scm.com/docs/git-gc)
