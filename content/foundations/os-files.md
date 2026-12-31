# 文件、目录与相对路径

## 基本原理

文件把一串字节和名字联系起来，目录把名字组织成层次。程序遇到没有写完整位置的文件名时，会从自己的**工作目录**开始找。保存文件、编译源码和运行程序是三个独立动作。

## 文件名相同，位置可以不同

想象 study 目录里有一个子目录 demo，它里面有一份写着“第一行”的 notes.txt。从 study 看，路径是 demo/notes.txt。从 demo 看，只写 notes.txt 就能定位。文件没有移动，变化的是观察起点。

Linux 中，/study/demo/notes.txt 是从根目录开始的绝对路径，demo/notes.txt 是从工作目录开始的相对路径。比如从 /study 进入 demo 后，.. 表示上一级目录 /study。

文件名末尾的 .txt 是扩展名。如果界面隐藏了最后一段，notes.txt.txt 可能看起来像 notes.txt。能看到文字相同的名字，不代表路径相同。

## 工作目录与相对路径

| 要做的事 | macOS 或 Linux | Windows PowerShell |
| --- | --- | --- |
| 查看当前位置 | `pwd` | `Get-Location` |
| 查看有哪些文件 | `ls` | `Get-ChildItem` |
| 进入子目录 | `cd demo` | `Set-Location demo` |
| 读取文件 | `cat notes.txt` | `Get-Content -Encoding UTF8 notes.txt` |
| 回到上一级 | `cd ..` | `Set-Location ..` |

读表时假设最初位于 study。前两步只观察，第三步才改变工作目录，所以第四步读到“第一行”。命令是动作的写法，直接根据表格推理即可。

## 读懂报错的第一行

“命令不存在”和“文件不存在”对应两个不同的查找目标。前者是系统找不到要执行的程序，后者可能是程序已经开始工作，却没找到它要读的文件。文件能打开但显示乱码，还要考虑写入和读取所用的字符编码。

## 查找程序与查找数据有什么区别

终端里运行一个外部程序，可以写清它的完整路径，也可以只写名字。只写名字时，系统会到 PATH 列出的一组目录中寻找可执行文件。切换工作目录主要改变相对路径的起点，不会自动安装工具。

例如系统知道 Git 在哪，并不能推出 Git 知道一份笔记在哪。反过来，就算当前目录有 notes.txt，也不能保证能找到处理它的工具。

## 同名文件也可能读对名字、读错内容

现在 study 里的 notes.txt 写着 B，demo 里的同名文件写着 A。都只给出 notes.txt 时，从前者读到 B，从后者读到 A。这就是相对路径的起点影响结果的原因。

## 延伸核对

[命令查找](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/command.html) · [PowerShell 查命令](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/get-command) · [Python 文档中的路径与当前目录](https://docs.python.org/3/library/pathlib.html) · [PowerShell 的位置与导航](https://learn.microsoft.com/powershell/scripting/samples/managing-current-location)
