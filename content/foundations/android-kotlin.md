# 读懂 Kotlin 里的问号、箭头和 copy

接下来会反复看到这样的界面逻辑。仓库给出一批笔记，用户输入查询词，程序算出新列表。理想情况下，相同输入得到相同结果，旧列表不被改动，界面才有可靠的新旧值可以比较。

## 先拆开类型

`String` 表示一段文本。`String?` 还允许没有值，也就是 `null`。`raw?.trim()` 表示只有存在文本时才去除两端空白，结果仍可能为空值。`?:` 在左边为 null 时才求右边的值。空字符串 `""` 已经是一个存在的字符串，它和 null 不同。`!!` 会把“我保证存在”变成运行时检查，猜错时抛出异常。

`val` 约束的是引用不能重新赋值。`var` 允许重新赋值。即使声明为 val，引用指向的可变列表仍可能增删元素。阅读代码时要分开判断名字是否可重绑，对象内部是否可变，以及谁还持有同一个对象。

## 一个可以直接运行的例子

以下程序只需要 Kotlin/JVM。函数 `select` 接收一个函数作为第三个参数。`(String) -> String` 表示它接收一段文本并返回一段文本。调用时传入的花括号就是一段 Lambda，`it` 指代唯一的参数。

```kotlin
data class Note(val id: Int, val title: String, val tags: List<String>)

fun select(notes: List<Note>, raw: String?, normalize: (String) -> String): List<Note> {
    val key = normalize(raw?.trim() ?: "")
    return notes.filter { note -> normalize(note.title).contains(key) }
}

fun main() {
    val first = Note(7, "Android", listOf("draft"))
    val second = first.copy(tags = first.tags + "saved")
    val notes = listOf(first, Note(9, "Room", emptyList()))
    println(select(notes, " AND ") { it.lowercase() }.map { it.id })
    println(select(notes, null) { it.lowercase() }.size)
    println(first.tags)
    println(second.tags)
}
```

先在纸上算。第一次搜索把空格去掉再转成小写，得到 `and`，只有第 7 条命中。第二次键是空串，本例的产品规则是空查询显示全部。`filter` 决定保留谁，`map` 把保留下来的对象转换成编号。

```text
[7]
2
[draft]
[draft, saved]
```

## 快照的陷阱

`data class` 自动生成基于主构造参数的相等比较和 `copy` 等操作。copy 默认是浅复制。示例主动用 `+` 产生了一个新列表。若改为两个 Note 共用同一个 MutableList，并在外部修改该列表，旧记录看到的内容也会改变。即便字段类型写成只读的 List，持有可变引用的其他代码仍然可以修改它。

## 自检与推演

把第一条标题改成 `"Candy"`，第一次打印什么？仍是 `[7]`，因为程序做的是包含判断。把 `contains` 改成 `startsWith` 才会得到空列表。再想一步，若产品要求空输入不搜索，应在归一化后显式判断空键，此时第二行才应变为 0。

## 延伸核对

- [Kotlin 空安全](https://kotlinlang.org/docs/null-safety.html)
- [数据类与浅复制](https://kotlinlang.org/docs/data-classes.html)
