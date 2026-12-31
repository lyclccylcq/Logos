package learn.notes

import android.content.ContentValues
import android.database.ContentObserver
import android.net.Uri
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.TimeUnit

class TitleTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val resolver = context.contentResolver
    private val item = TitleProvider.item(context)

    private fun read(uri: Uri, column: String): String {
        val cursor = checkNotNull(resolver.query(uri, arrayOf(column), null, null, null))
        return cursor.use {
            assertTrue(it.moveToFirst())
            assertEquals(1, it.count)
            it.getString(it.getColumnIndexOrThrow(column))
        }
    }

    private fun save(title: String) {
        val row = ContentValues().apply { put("title", title) }
        assertEquals(1, resolver.update(item, row, null, null))
    }

    @Test fun noticeRequiresAnotherRead() {
        save("A")
        val before = read(item, "title")
        val notices = ArrayBlockingQueue<Uri>(1)
        val observer = object : ContentObserver(null) {
            override fun onChange(selfChange: Boolean, uri: Uri?) {
                if (uri != null) notices.offer(uri)
            }
        }
        resolver.registerContentObserver(item, false, observer)
        try {
            save("B")
            assertEquals(item, notices.poll(5, TimeUnit.SECONDS))
            assertEquals("A", before)
            assertEquals("B", read(item, "title"))
        } finally {
            resolver.unregisterContentObserver(observer)
            save("A")
        }
    }

    @Test fun otherColumnsAndItemsAreRejected() {
        assertThrows(IllegalArgumentException::class.java) { read(item, "memo") }
        val other = item.buildUpon().path("/notes/8").build()
        assertThrows(IllegalArgumentException::class.java) { read(other, "title") }
    }
}
