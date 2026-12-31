# 两个人写同一份文件，为什么我还看不到更新

## 基本原理

远程跟踪分支存放在自己这台机器上。它是上次获知的位置。远端已接受一份新提交时，本地的工作文件、当前分支和远程跟踪分支可能都还没变化。

## 先给三份仓库起名

下载 notes-git，查看 `git --version` 和 `python3 --version`，使用 Git 2.28 与 Python 3.11 或更新版本。运行 `python3 join.py --show`。Windows 可用 py -3。脚本会建两个本地副本 first、second 和一份用来交换提交的裸仓库 desk.git，三者都在本次练习的临时目录里。结束自动清理。没有 Python 时，先拿三张纸照下表移动字母。

`git remote -v` 列本地登记的仓库简称以及地址。origin 是习惯用名，可以改变。`git branch -r` 列出本地的远程跟踪分支。指定的仓库也可以在另一台电脑上，届时还需连接和访问权限。配置提交时显示的名字并不能授予远端写权限。

## 只改变一处，逐行核对

| 刚做完的动作 | 交换仓库 main | 甲的 origin/main | 甲磁盘上的字母 |
| --- | --- | --- | --- |
| 都从同一次提交开始 | A | A | A |
| 乙本地改成 B 并提交 | A | A | A |
| 乙推送自己的 main | B | A | A |
| 甲 git fetch origin | B | B | A |
| 此刻甲若在干净的 main 上快进 | B | B | B |

前四行对应脚本开头，最后一行是另一种走法。脚本让甲改成 C 并提交，留到下一课处理冲突。普通 fetch 会按远端与引用映射配置取回并更新记录。单分支克隆、指定分支或自定义映射时，不能承诺所有远端分支都更新。

## 在哪个分支执行整合

先看 `git branch --show-current` 和 `git status --short`，确认本地工作已妥善保留。`git fetch origin` 之后可用 `git log --oneline HEAD..origin/main` 查看目标有而当前历史里没有的提交。`git merge --ff-only origin/main` 尝试把目标整合到当前分支，分叉时会拒绝。

`git pull --ff-only origin main` 将获取和只允许快进的整合连在一起。向目标推送时，通常发送指定引用所需的提交与对象，未暂存的文字不会随之发送。在这个脚本里，最后只移走甲本地的跟踪记录，交换仓库仍在。重新获取后，甲再次看到 B+C。

## 延伸核对

[远端配置](https://git-scm.com/docs/git-remote) · [获取](https://git-scm.com/docs/git-fetch) · [拉取与整合](https://git-scm.com/docs/git-pull) · [推送](https://git-scm.com/docs/git-push) · [查询分支](https://git-scm.com/docs/git-branch)
