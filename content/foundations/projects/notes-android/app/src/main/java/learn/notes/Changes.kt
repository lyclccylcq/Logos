package learn.notes

// Three small substitutions. No real UI or network is involved.
data class Request(val title: String, val version: String = "")
typealias Handler = (Request) -> String

fun mark(version: String, next: Handler): Handler =
    { req -> next(req.copy(version = version)) }

fun validate(next: Handler): Handler =
    { req -> if (req.title.isBlank()) "empty" else next(req) }

data class Note(val id: Int, val title: String, val cover: String?)
class RowView {
    var label = ""
    var image: String? = null
    var onClick: () -> Unit = {}
}

fun bind(view: RowView, note: Note, open: (Int) -> Unit) {
    view.label = note.title
    view.image = note.cover
    view.onClick = { open(note.id) }
}

// Serial, immediate callbacks. No scheduling, persistence or lifecycle magic.
class Star {
    private var saved = false
    private var number = 0
    private val listeners = mutableMapOf<Int, (Boolean) -> Unit>()

    fun observe(show: (Boolean) -> Unit): () -> Unit {
        val key = number++
        listeners[key] = show
        show(saved)
        return { listeners.remove(key) }
    }

    fun set(value: Boolean) {
        if (value == saved) return
        saved = value
        listeners.values.toList().forEach { it(value) }
    }
}
