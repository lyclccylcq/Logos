package learn.notes

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteException
import android.database.sqlite.SQLiteOpenHelper

// One fixed practice record. Only use these methods off the UI thread.
class LocalNote(context: Context, name: String = "lab.db") :
    SQLiteOpenHelper(context, name, null, 2) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            "CREATE TABLE draft(id INTEGER PRIMARY KEY, body TEXT NOT NULL, " +
                "revision INTEGER NOT NULL DEFAULT 0)"
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) {
        if (from == 1 && to == 2) {
            db.execSQL("ALTER TABLE draft ADD COLUMN revision INTEGER NOT NULL DEFAULT 0")
        } else {
            throw SQLiteException("未定义的升级路径 $from -> $to")
        }
    }

    fun read(): String? =
        readableDatabase.rawQuery("SELECT body FROM draft WHERE id=7", null).use {
            if (it.moveToFirst()) it.getString(0) else null
        }

    // Count local writes since v2. The row count stays 1, the revision increases.
    fun save(text: String): Long {
        val db = writableDatabase
        db.beginTransaction()
        try {
            val updated = db.compileStatement(
                "UPDATE draft SET body=?, revision=revision+1 WHERE id=7"
            ).use { statement ->
                statement.bindString(1, text)
                statement.executeUpdateDelete()
            }
            if (updated == 0) {
                db.insertOrThrow("draft", null, ContentValues().apply {
                    put("id", 7)
                    put("body", text)
                    put("revision", 1)
                })
            }
            val total = db.compileStatement("SELECT COUNT(*) FROM draft").use {
                it.simpleQueryForLong()
            }
            db.setTransactionSuccessful()
            return total
        } finally {
            db.endTransaction()
        }
    }
}
