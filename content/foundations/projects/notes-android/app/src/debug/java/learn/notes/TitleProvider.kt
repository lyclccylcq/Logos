package learn.notes

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri

// One in-memory row in the debug variant. No file or real account is involved.
class TitleProvider : ContentProvider() {
    companion object {
        fun item(context: Context) = Uri.parse("content://${context.packageName}.titles/notes/7")
    }

    @Volatile private var title = "A"
    override fun onCreate() = true

    private fun checkItem(uri: Uri) {
        require(uri == item(checkNotNull(context))) { "Only note 7 is available" }
    }

    override fun query(uri: Uri, projection: Array<out String>?, selection: String?,
                       args: Array<out String>?, sort: String?): Cursor {
        checkItem(uri)
        require(projection?.toList() == listOf("title")) { "Only title is available" }
        require(selection == null && args == null && sort == null)
        return MatrixCursor(arrayOf("title")).apply {
            addRow(arrayOf(title))
            setNotificationUri(checkNotNull(context).contentResolver, uri)
        }
    }

    override fun update(uri: Uri, values: ContentValues?, selection: String?,
                        args: Array<out String>?): Int {
        checkItem(uri)
        require(selection == null && args == null)
        require(values != null && values.keySet() == setOf("title"))
        val next = values.get("title")
        require(next == "A" || next == "B")
        title = next as String
        checkNotNull(context).contentResolver.notifyChange(uri, null, 0)
        return 1
    }

    override fun getType(uri: Uri): String {
        checkItem(uri)
        return "vnd.android.cursor.item/vnd.notes.title"
    }

    override fun insert(uri: Uri, values: ContentValues?): Uri = throw UnsupportedOperationException()
    override fun delete(uri: Uri, selection: String?, args: Array<out String>?): Int =
        throw UnsupportedOperationException()
}
