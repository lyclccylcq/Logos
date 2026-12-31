package learn.notes

import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.onStart

// Pure exercises. No View and no network. The first value may already be displayed.
@OptIn(FlowPreview::class)
fun searchTerms(changes: Flow<String>, delivered: String?): Flow<String> {
    val quiet = changes.debounce(300)
    if (delivered == null) return quiet.distinctUntilChanged()
    return quiet.onStart { emit(delivered) }.distinctUntilChanged().drop(1)
}

data class Article(val id: Int, val title: String)
data class Entry(val id: Int, val title: String, val saved: Boolean)

fun feed(rows: Flow<List<Article>>, marks: Flow<Set<Int>>): Flow<List<Entry>> =
    combine(rows, marks) { articles, savedIds ->
        articles.map { Entry(it.id, it.title, it.id in savedIds) }
    }
