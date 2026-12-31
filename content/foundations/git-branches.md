# 分支、合并与远程协作

## 基本原理

分支是指向某个提交的可移动引用。`HEAD` 通常指向当前分支。创建分支会建立一个新引用，后续提交只推进当前分支。`origin/main` 是本地记录的远端分支位置，远端变化后需要获取更新。

## 没有远端时先在本机做一次协作

沿用[暂存练习](#/library/read-foundation-git-files)末尾的目录。用 `git branch --show-current` 核对当前分支为 main，`git show HEAD:note.txt` 显示 C，`git status --short` 没有输出。先在它的旁边做一份只保存版本的本地仓库，再把这个位置取名为 origin。确保 ../study-remote.git 尚不存在，不需要联网。

```sh
git clone --bare . ../study-remote.git
git remote add origin ../study-remote.git
git fetch origin
git branch --remotes
```

应看到 origin/main。对已经配有 origin 的其他仓库，跳过这一步。

## 获取和创建分支

留在原来的练习目录，不进入旁边的 study-remote.git。这里已经把旁边的位置登记为远端 `origin`，不用再克隆一次。先用 `git status` 检查未提交的工作，再从已更新的远程跟踪分支开始。

```sh
git fetch origin
git switch -c feature/notes origin/main
git branch -vv
```

`fetch` 获取远端提交并更新远程跟踪引用。`switch -c` 新建并切换分支，切换到已有分支可用 `git switch 分支名`。`branch -vv` 显示本地分支及跟踪关系。

## 同步与合并

下面是实际协作时的选项。刚才建立的是本机练习仓库，没有网页或 PR。先跳过这些操作，到下一段做一次本地合并。

- `git merge origin/main` 把已获取的主分支变化合入当前分支。可以直接前移时称为快进，历史已经分叉时通常创建合并提交。
- 发生冲突时，用 `git status` 找到文件，核对并编辑内容，`git add` 标记已解决，再用 `git merge --continue` 完成。
- `git pull` 先获取，再按指定策略整合。`git pull --ff-only` 只接受快进。
- 提交完成后用 `git push -u origin HEAD` 推送当前任务分支并设置上游，再通过 PR 申请合入目标分支。

## 在两条分支上验证顺序

切到 feature/notes 后，另建一份 todo.txt，写入“复习”。执行 `git add todo.txt` 和 `git commit -m "增加复习项"`。在这个练习仓库执行以下三步。

1. `git switch main` 切回主分支，刚才的文件应暂时消失。
2. `git merge --ff-only feature/notes` 只允许快进。
3. `git log --oneline --decorate -2` 查看最近两个提交和分支指向。

没有其他提交时，main 可以直接前移，todo.txt 重新出现。此刻 origin/main 仍停在原位。若无法快进，先查看两边新增的提交，保留自己的文件，不要用重置强行对齐。

## 建立分支与切换分支

`git branch experiment` 只创建名字，当前分支不变。`git switch experiment` 切到已存在的分支。`git switch -c experiment` 适用于名字还不存在、想一次完成创建与切换的情况。三种写法要按情景选择，不要连续执行。分支名能否使用可用 `git check-ref-format --branch experiment` 初步核对，也要检查重名。

旧式 checkout 还承担文件恢复。`git checkout HEAD -- note.txt` 会从指定提交更新这个路径的暂存内容和工作文件，未保留的编辑可能丢失。只想预览时用 `git show HEAD:note.txt`。切换前用 status 确认未提交的工作，避免把本地编辑意外带到另一个分支。

[分支选项](https://git-scm.com/docs/git-branch) · [旧式检出](https://git-scm.com/docs/git-checkout) · [检查名字](https://git-scm.com/docs/git-check-ref-format)

## 延伸核对

[Pro Git：Git 是什么](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F) · [Pro Git：分支模型](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell)
