# Git 历史检查与恢复方式

## 基本原理

Git 中的恢复可以是还原文件、调整暂存内容或撤销提交。操作前先区分要保留的版本和要修改的位置。`restore` 可以修改工作区或暂存区，`reset` 可以移动当前分支指针，`revert` 会用新提交抵消旧提交的改动。

第一次只做一件事。把已经暂存的编辑撤出来，保留磁盘上的新文字。先看两份差异，跳到「撤出暂存，保留编辑」，能把三格从 C、D、D 改成 C、C、D 就停。下表是查阅用的选项，不能按行连续执行。临时保存和改写历史留到下次。

## 先查看历史和差异

用 `git status --short` 查看状态，`git diff -- note.txt` 查看未暂存改动，`git diff --cached -- note.txt` 查看已暂存改动。用 `git log --oneline -- note.txt` 找相关提交，再用 `git show <提交号>` 查看具体内容。

## 按目标选择操作

| 目标 | 命令 | 影响 |
| --- | --- | --- |
| 取消暂存 | `git restore --staged -- note.txt` | 工作区保持原样 |
| 放弃未暂存的编辑 | `git restore -- note.txt` | 用暂存版本覆盖工作区文件 |
| 从指定提交恢复文件 | `git restore --source=<提交号> -- note.txt` | 覆盖工作区中指定文件 |
| 抵消已共享的提交 | `git revert <提交号>` | 保留原历史，生成反向提交 |

覆盖文件前先另存仍要保留的内容。仅整理尚未共享的本地提交时，`git reset --soft HEAD~1` 可以把分支退回父提交，保留暂存区和工作区。误移分支时先用 `git reflog` 查找旧位置，用 `git branch rescue <提交号>` 保留找到的提交。

## 撤出暂存，保留编辑

在通用起步路线里，接着分支课中已经完成快进的练习目录做。先用 `git branch --show-current` 和 `git status --short` 确认当前为 main，状态为空。`git show HEAD:note.txt` 应显示 C。若状态不同，先只在纸上推演，不要拿自己的工作目录代替。

1. 把练习 note.txt 的 C 改成 D 并保存。执行 `git add note.txt`。此时最后提交、暂存区、磁盘应分别是 C、D、D。
2. 执行 `git diff --cached -- note.txt`，看到 C 到 D。再执行 `git diff -- note.txt`，应没有差异。先预测只撤掉暂存会动哪一格。
3. 执行 `git restore --staged -- note.txt`。再看这两份差异。这次前者为空，后者才显示 C 到 D。执行 `git show :note.txt` 得到 C，用编辑器读文件仍为 D。三格变成 C、C、D。

要保留已编辑的 D，就在这里停手。不要继续照抄表格中会覆盖文件的其他选项。选做的 `python3 workspace.py --show` 会独立复现四课的交接。下面的 replay.py 使用另一份新建仓库。

## 临时切走前，什么还留在原处

运行 notes-git 的 `python3 replay.py`。第一段把已提交的 A 改成 draft，再新建 loose.txt。普通 `git stash push` 后，note.txt 回到 A，但未跟踪的 loose.txt 还在，显示两个问号。确实要把未跟踪文件也收进去时可了解 -u 的范围。先用 status 清点，尤其不要把需要妥善保存的文件误当临时产物。

apply 尝试恢复改动并保留记录，pop 在成功应用后通常移除那项，发生冲突时可能保留。脚本用 apply 后显示 draft，记录仍有 1 条。无论哪种，都先核对实际工作区和列表，别用清空列表解决冲突。

## 保留历史还是重放改动

| 目标 | 核对的变化 |
| --- | --- |
| 已共享的变化需要抵消 | revert 通常新建反向提交。若选择暂不提交，要另看暂存区 |
| 本地整理最新提交 | amend 可以连暂存内容一起纳入替代提交。内容或提交信息改变时，原提交号不再代表新的提交 |
| 从别处只取一个修复 | cherry-pick 通常把该提交引入的改动应用到当前分支形成新提交，确认是否还依赖其他修改 |
| 把一串本地工作移到更新的起点 | rebase 通常在新起点上逐个重放，父提交与提交号可能变化，不随意改写他人正在使用的历史 |

脚本第二段先把原位置保存到 before，随后 main 换成 B。把 feature 上新增的 todo.txt 重放到新起点之后，原提交号和重放后的提交号不同。另建 pick 从相同起点只取那一次改动。比较两份工作树，内容差异为空。before 仍能打开老的 A。

## 把撤回动作写成三个位置

纸面状态是上次提交 A，暂存区 B，工作区 C，目标为更早的 Z。若讨论移动分支的普通提交级 reset，soft 之后是 Z、B、C，mixed 是 Z、Z、C，hard 通常为 Z、Z、Z。最后一种会覆盖受影响的内容，遇到阻碍写入的未跟踪项也有风险。本练习不执行它。指定文件的恢复与移动分支是不同操作。

[临时存放](https://git-scm.com/docs/git-stash) · [变基](https://git-scm.com/docs/git-rebase) · [挑选提交](https://git-scm.com/docs/git-cherry-pick) · [不同范围的 reset](https://git-scm.com/docs/git-reset)

## 延伸核对

[Pro Git · 记录更新](https://git-scm.com/book/zh/v2/Git-基础-记录每次更新到仓库) · [Git 的恢复操作说明](https://git-scm.com/docs/git#_reset_restore_and_revert)
