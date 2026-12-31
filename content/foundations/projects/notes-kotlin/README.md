# 三个独立的小程序

没有 Android 工程也可以做。用 Kotlin Playground 选 JVM，先删除示例，把一个 .kt 文件的全文复制进去，点运行。一次只放一个文件，避免三个入口放到一起。这里的练习只用虚构内容。可以保存在自己电脑上编译，不必上传个人数据。

## 在电脑上跑

如果已经装好 JDK 和 Kotlin 命令行，先在解压出来的 notes-kotlin 目录运行 `java -version` 和 `kotlinc -version`。看到版本号后再逐行运行。第一行把代码编译成带运行库的文件，确认没有报错再执行第二行。找不到命令时可以先做上面的浏览器练习，再按 [命令行安装说明](https://kotlinlang.org/docs/command-line.html) 补环境。

1. 依次运行 `kotlinc Notes.kt -include-runtime -d notes.jar`、`java -jar notes.jar`。得到 note 7 和 note 9。把 9 改成 12，先重新编译，第二行输出才会变。
2. 依次运行 `kotlinc Names.kt -include-runtime -d names.jar`、`java -jar names.jar`。得到 0 和 [ADA]。把 null 改成 "Bo" 后重新编译，预测第一行的变化。
3. 依次运行 `kotlinc Copies.kt -include-runtime -d copies.jar`、`java -jar copies.jar`。得到 [A, B] 和 [A]。在副本中将 `a.copy()` 换成 `a.copy(tags = labels.toList())`。为什么两行都只剩 A？

第二题中长度从默认的 0 变成 2。第三题中两个副本都在增加 B 之前单独取了一份列表，原列表再增加元素不会改变这两份列表。若输出没变，核对保存的文件名、运行位置和最近一次编译的结果。
