fun label(id: Int): String = "note $id"

fun main() {
    val ids = listOf(7, 9)
    for (id in ids) {
        println(label(id))
    }
}
