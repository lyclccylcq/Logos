# 分支、合并与远程协作

## 基本原理

分支是指向某个提交的可移动引用。`HEAD` 通常指向当前分支。创建分支会建立一个新引用，后续提交只推进当前分支。`origin/main` 是本地记录的远端分支位置，远端变化后需要获取更新。

## 获取和创建分支

假设已克隆仓库，远端名为 `origin`。先用 `git status` 检查未提交的工作，再从已更新的远程跟踪分支开始。

```sh
git fetch origin
git switch -c feature/notes origin/main
git branch -vv
```

`fetch` 获取远端提交并更新远程跟踪引用。`switch -c` 新建并切换分支，切换到已有分支可用 `git switch 分支名`。`branch -vv` 显示本地分支及跟踪关系。

## 同步与合并

- `git merge origin/main` 把已获取的主分支变化合入当前分支。可以直接前移时称为快进，历史已经分叉时通常创建合并提交。
- 发生冲突时，用 `git status` 找到文件，核对并编辑内容，`git add` 标记已解决，再用 `git merge --continue` 完成。
- `git pull` 先获取，再按指定策略整合。`git pull --ff-only` 只接受快进。
- 提交完成后用 `git push -u origin HEAD` 推送当前任务分支并设置上游，再通过 PR 申请合入目标分支。

## 延伸核对

[Pro Git：Git 是什么](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F) · [Pro Git：分支模型](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell)
