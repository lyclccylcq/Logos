# 文件改了三次，提交会带走哪次

## 基本原理

跟踪一个文件，意味着 Git 已经为它记录了版本管理信息。文件可以同时存在于上次提交、暂存区和工作区。先分清当前讨论哪个位置，再决定怎样提交。

## 两列短码

沿用上一课只提交过 A 的练习目录，改 note.txt 第一行为 B 并保存。运行 `git add note.txt`，再把第一行改成 C。先不提交，运行下面四个只读命令。

```sh
git status --short
git show HEAD:note.txt
git show :note.txt
git diff -- note.txt
```

应依次找到 MM、A、B、从 B 到 C。这里普通已跟踪路径的第一列 M 表示相对提交，暂存内容有修改。第二列 M 表示相对暂存区，磁盘文件又有修改。两个问号表示新文件尚未跟踪。合并冲突另用一套组合。先停在这里。后两段讲的是不同选择，第一遍只阅读，别把每个命令依次执行。下面的配套脚本会自建临时仓库，不改变你手上的练习。

## 只选择要提交的部分

- `git add -u` 直接把已跟踪文件的修改与删除纳入暂存。没有路径限制时会涉及整个工作树。未跟踪的新文件要单独选择。
- `git add -p -- note.txt` 先看每个差异块。y 选入当前块，n 跳过，q 结束。未选入的修改仍留在工作区。`git add -i` 是另一种交互菜单。
- `git commit -m "记录变化"` 通常提交已经选好的版本。带 -a 时还会考虑已跟踪的修改和删除，不能靠它自动收集全新的未跟踪文件。`git commit -C HEAD` 可复用旧提交的信息和作者，仍会创建新提交。

提交前先看 `git diff --cached`。若保存后发现两段变化没有分成两块，不能假设某个按键一定能把它们拆开。先保留完整副本，再选择可独立验证的一组改动。

## 先查文件有没有被跟踪

运行 notes-git 中的 `python3 workspace.py`，只有 Git 时也可先手算。新建的 new.txt 和已跟踪的 note.txt 都匹配 .gitignore 中的 *.txt。默认查询中 `git check-ignore note.txt new.txt` 只列 new.txt，`git ls-files` 仍列 note.txt。

`git mv` 会移动文件并更新暂存内容。`git rm` 通常会移除磁盘文件并把删除放入暂存区。带 --cached 则保留本地文件，仍会准备一次让版本库不再记录它的修改。别人取得这次提交时也会受影响。只在全新练习目录核对运行结果。不要把敏感文件提交后再靠忽略规则补救。

## 把这份练习交给分支课

回到刚才的练习目录。只有仍显示 `MM note.txt`，且三处内容确为 A、B、C，才按下列步骤把最后的 C 提交。若已在别处练过其他命令，可以另建空目录，从[第一份练习](#/library/read-foundation-git-model)重新开始。

1. 执行 `git add note.txt`，用现在的内容更新这一个文件的暂存版本。
2. 执行 `git diff --cached -- note.txt`，检查下一次提交将记录什么。

先停下看差异。应该是从 A 改到 C。若看到别的文件或内容不符，先查 `git status --short`，不要接着提交。确认这个临时练习只有 note.txt 一份改动后再运行。

```sh
git commit -m "记录最终的 C"
git show HEAD:note.txt
git status --short
```

第二条输出 C，最后一条没有输出。保持当前分支为 main，带着这份目录去下一课。还想看一次完整顺序，可以运行 `python3 workspace.py --show`，找最后一次初始化到输出 handoff 的那段。

## 延伸核对

[两列状态](https://git-scm.com/docs/git-status) · [选择变化](https://git-scm.com/docs/git-add) · [提交选项](https://git-scm.com/docs/git-commit) · [忽略规则](https://git-scm.com/docs/gitignore) · [跟踪与移除](https://git-scm.com/docs/git-rm)
