package learn.notes

// Small, single-writer model. Not an implementation of Paging or a disk store.
data class Query(val account: String, val filter: String, val sort: String = "new")
data class Key(val account: String, val id: Int)
data class Remote(val id: Int, val body: String, val version: Int)
data class Edit(val body: String, val base: Int)
data class Ticket(val query: Query, val number: Int, val cursor: String?)

data class Page(
    val ids: List<Int> = emptyList(),
    val next: String? = null,
    val current: Ticket? = null,
    val error: String? = null
)

data class Pages(
    val results: Map<Query, Page> = emptyMap(),
    val records: Map<Key, Remote> = emptyMap(),
    val edits: Map<Key, Edit> = emptyMap(),
    val counter: Int = 0
) {
    fun page(q: Query) = results[q] ?: Page()
    fun visible(key: Key): String? = edits[key]?.body ?: records[key]?.body
    fun conflict(key: Key): Boolean {
        val edit = edits[key] ?: return false
        return records.getValue(key).version > edit.base
    }

    fun edit(key: Key, text: String): Pages {
        val base = edits[key]?.base ?: records.getValue(key).version
        return copy(edits = edits + (key to Edit(text, base)))
    }

    // Refresh supersedes an append. At most one append per query.
    fun begin(q: Query, refresh: Boolean): Pair<Pages, Ticket> {
        val previous = page(q)
        val cursor = if (refresh) null else {
            check(previous.current == null)
            checkNotNull(previous.next)
        }
        val ticket = Ticket(q, counter + 1, cursor)
        val pending = previous.copy(current = ticket, error = null)
        return copy(results = results + (q to pending), counter = ticket.number) to ticket
    }

    fun fail(t: Ticket): Pages {
        val previous = page(t.query)
        if (previous.current != t) return this
        val error = if (t.cursor == null) "refresh" else "append"
        return copy(results = results + (t.query to previous.copy(current = null, error = error)))
    }

    // Here a successful refresh is an authoritative first page for that query.
    fun accept(t: Ticket, items: List<Remote>, next: String?): Pages {
        val q = t.query
        val previous = page(q)
        if (previous.current != t) return this
        val updated = records.toMutableMap()
        for (item in items) {
            val key = Key(q.account, item.id)
            val old = updated[key]
            if (old == null || old.version < item.version) updated[key] = item
        }
        val kept = if (t.cursor == null) emptyList() else previous.ids
        val ids = (kept + items.map { it.id }).distinct()
        return copy(results = results + (q to Page(ids, next)), records = updated.toMap())
    }
}
