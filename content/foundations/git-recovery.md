# Git 历史检查与恢复方式

## 基本原理

Git 中的恢复可以是还原文件、调整暂存内容或撤销提交。操作前先区分要保留的版本和要修改的位置。`restore` 可以修改工作区或暂存区，`reset` 可以移动当前分支指针，`revert` 会用新提交抵消旧提交的改动。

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

## 延伸核对

[Pro Git · 记录更新](https://git-scm.com/book/zh/v2/Git-基础-记录每次更新到仓库) · [Git 的恢复操作说明](https://git-scm.com/docs/git#_reset_restore_and_revert)
