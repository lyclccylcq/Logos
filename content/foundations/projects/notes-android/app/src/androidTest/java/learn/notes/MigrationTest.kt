package learn.notes

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.UUID

class MigrationTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val file = "practice-test-${UUID.randomUUID()}.db"

    @After fun clean() {
        // Only this test's unique file. Never open or delete the editor's lab.db.
        context.deleteDatabase(file)
    }

    @Test fun upgradeKeepsTextAndStartsAtZero() {
        context.openOrCreateDatabase(file, Context.MODE_PRIVATE, null).use { db ->
            db.execSQL("CREATE TABLE draft(id INTEGER PRIMARY KEY, body TEXT NOT NULL)")
            db.execSQL("INSERT INTO draft VALUES(7, 'A')")
            db.version = 1
        }
        LocalNote(context, file).use { notes ->
            assertEquals("A", notes.read())
            checkSchema(notes)
            checkRevision(notes, 0)
            assertEquals(1L, notes.save("B"))
            checkRevision(notes, 1)
        }
        LocalNote(context, file).use { notes ->
            assertEquals("B", notes.read())
            checkRevision(notes, 1)
        }
    }

    @Test fun freshDatabaseCountsBothWritesToOneRow() {
        LocalNote(context, file).use { notes ->
            checkSchema(notes)
            assertEquals(null, notes.read())
            assertEquals(1L, notes.save("A"))
            assertEquals(1L, notes.save("A"))
            checkRevision(notes, 2)
        }
    }

    private fun checkSchema(notes: LocalNote) {
        val db = notes.readableDatabase
        assertEquals(2, db.version)
        db.rawQuery("PRAGMA table_info(draft)", null).use { fields ->
            val columns = mutableListOf<String>()
            while (fields.moveToNext()) {
                val (name, type, required, default, pk) =
                    (1..5).map { fields.getString(it) }
                columns += "$name $type $required $default $pk"
            }
            assertEquals(listOf(
                "id INTEGER 0 null 1", "body TEXT 1 null 0", "revision INTEGER 1 0 0"
            ), columns)
        }
    }

    private fun checkRevision(notes: LocalNote, expected: Long) {
        notes.readableDatabase.compileStatement(
            "SELECT revision FROM draft WHERE id=7"
        ).use { assertEquals(expected, it.simpleQueryForLong()) }
    }
}
