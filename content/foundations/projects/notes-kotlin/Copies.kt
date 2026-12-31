data class Item(val tags: List<String>)

fun main() {
    val labels = mutableListOf("A")
    val a = Item(labels)
    val b = a.copy()
    val c = a.copy(tags = labels.toList())
    labels.add("B")
    println(b.tags)
    println(c.tags)
}
