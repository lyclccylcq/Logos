# Kotlin 空安全与数据复制

## 类型与空值处理

**小案例 · 可空类型**　`val name: String? = null` 可以表示还没填名字。去掉问号写成 `val name: String = null`，编译器会拒绝。

**小案例 · 安全调用**　设 `val title: String? = null`，读取 `title?.length` 得到 null。因为没有标题，这次不会访问 length。

**小案例 · 空值默认值**　给定 `val nick: String? = null`，表达式 `nick ?: "游客"` 得到“游客”。若 nick 是空串，结果仍为空串，只有 null 才触发默认值。

**小案例 · 非空断言**　`val code: String? = null` 后执行 `code!!.length`，会在断言处抛出空指针异常。两个感叹号把检查放到了运行时。

**小案例 · val**　声明 `val tags = mutableListOf("甲")`，执行 `tags.add("乙")` 后列表有两项。不能把 tags 重新指向另一份列表，但可以修改原来的可变列表。

**小案例 · var**　写 `var count = 1`，随后执行 `count = 3`，读取 count 就得到 3。这个变量允许重新赋值。

**小案例 · Lambda 与 it**　`val twice: (Int) -> Int = { it * 2 }` 把一段计算存成函数。调用 `twice(4)` 得 8，花括号里的 it 代表传进来的 4。

**小案例 · filter**　`listOf(1, 4, 6).filter { it > 3 }` 得到 `[4, 6]`。对每个数判断一次，只留下条件成立的项。

**小案例 · map**　`listOf("山", "河流").map { it.length }` 得到 `[1, 2]`。每个词被换成它的长度，结果仍有两项。

**小案例 · 传入函数**　定义 `fun applyTo(x: Int, f: (Int) -> Int) = f(x)`。调用 `applyTo(3) { it + 1 }` 得到 4，方法将输入 3 交给传来的加一规则。

**小案例 · 空值与去空格组合**　在 Kotlin 中写 `val raw: String? = null`，再算 `raw?.trim() ?: "匿名"`，结果是“匿名”。若改成 `" 小明 "`，结果是“小明”。若传入三个空格则得到空串，因为去空格后的结果仍然存在。

**回到笔记搜索**　接下来会反复看到这样的界面逻辑。仓库给出一批笔记，用户输入查询词，程序算出新列表。理想情况下，相同输入得到相同结果，旧列表不被改动，界面才有可靠的新旧值可以比较。

`String` 表示一段文本。`String?` 还允许没有值，也就是 `null`。`raw?.trim()` 表示只有存在文本时才去除两端空白，结果仍可能为空值。`?:` 在左边为 null 时才求右边的值。空字符串 `""` 已经是一个存在的字符串，它和 null 不同。`!!` 会把“我保证存在”变成运行时检查，猜错时抛出异常。

`val` 约束的是引用不能重新赋值。`var` 允许重新赋值。即使声明为 val，引用指向的可变列表仍可能增删元素。阅读代码时要分开判断名字是否可重绑，对象内部是否可变，以及谁还持有同一个对象。

### 示例 · 运行一次搜索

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

## 浅复制与不可变快照

**小案例 · 数据类**　声明 `data class Card(val id: Int, val title: String)`。分别创建两个 `Card(1, "茶")`，用 `==` 比较得到 true，因为主构造中的两个属性都相等。

**小案例 · copy 改字段**　定义 `data class Book(val id: Int, val name: String)`，调用 `Book(7, "春").copy(name = "夏")` 得到编号仍为 7、书名改为“夏”的新对象。

**小案例 · 共享列表引用**　`val a = mutableListOf("红")`，然后 `val b = a.toList()`。执行 `a.add("蓝")`，b 仍只有“红”。若改成 `val b = a`，b 也会多出“蓝”。这次复制分开的是列表结构。

**小案例 · 浅复制**　定义 `data class Bag(val items: MutableList<String>)`。创建 `val a = Bag(mutableListOf("笔"))` 和 `val b = a.copy()`，执行 `b.items.add("尺")` 后，a 的列表也有了尺。新对象仍指向同一列表。

**小案例 · 只读视图**　先写 `val src = mutableListOf(1)`，再写 `val view: List<Int> = src`。执行 `src.add(2)` 后，view 能读到两项，只读类型并未冻结源列表。

**小案例 · 列表快照**　设 `val src = mutableListOf("春")`，保存 `val saved = src.toList()`。再给 src 加“夏”，saved 仍只有“春”。这里的元素是不可变字符串，若元素可变还要考虑内部状态。

**回到笔记标签**　一条笔记里含有列表字段，新旧两份界面状态要能各自展示修改前后的标签。

`data class` 自动生成基于主构造参数的相等比较和 `copy` 等操作。copy 默认是浅复制。用 `old.tags + "saved"` 添加标签会产生新列表。若改为两个 Note 共用同一个 MutableList，并在外部修改该列表，旧记录看到的内容也会改变。即便字段类型写成只读的 List，持有可变引用的其他代码仍然可以修改它。

### 示例 · 共享同一份标签列表

可以用下面的独立程序检查复制前后的标签。笔记类的 tags 声明为只读列表，调用方不能通过 tags 直接添加标签。我们故意留一个可写入口，观察历史记录为什么会变。

```kotlin
data class Note(val id: Int, val title: String, val tags: List<String>)

fun main() {
    val labels = mutableListOf("draft")
    val old = Note(7, "Android", labels)
    val renamed = old.copy(title = "Android 入门")
    val snapshot = old.copy(tags = old.tags.toList())
    labels.add("saved")
    println(old.tags)
    println(renamed.tags)
    println(snapshot.tags)
}
```

先画图。创建 old 时，labels 与 old.tags 都连到同一份列表 L。copy 只改标题时，构造新对象用的仍是旧 tags，renamed 的箭头也连到 L。第三次复制明确取出当时的元素另存一份，snapshot 只有 draft。最后从 labels 这个入口追加 saved，所以前两行都会打印 `[draft, saved]`，第三行只打印 `[draft]`。

如果还没习惯箭头，试把 `labels.add` 移到创建 snapshot 之前，这时三行都能看到 saved。决定差别的是复制时刻和复制到了哪一层。本例元素是不可变字符串。如果每个元素都是能修改颜色的 Tag 对象，复制列表后两份列表仍能指向相同的 Tag。修改 Tag 的颜色仍可能同时改变两份记录。

界面做新旧列表比较时尤其怕这个问题。旧列表已经跟着变，新旧两份都写着 saved，界面便没有证据说明需要画出一个新标签。

## 自检与推演

把第一条标题改成 `"Candy"`，第一次打印什么？仍是 `[7]`，因为程序做的是包含判断。把 `contains` 改成 `startsWith` 才会得到空列表。再想一步，若产品要求空输入不搜索，应在归一化后显式判断空键，此时第二行才应变为 0。

## 延伸核对

- [Kotlin 空安全](https://kotlinlang.org/docs/null-safety.html)
- [数据类与浅复制](https://kotlinlang.org/docs/data-classes.html)
