package learn.notes

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayOutputStream

class BitmapTest {
    private fun encode(): ByteArray {
        val image = Bitmap.createBitmap(400, 300, Bitmap.Config.ARGB_8888)
        return try {
            val bytes = ByteArrayOutputStream()
            check(image.compress(Bitmap.CompressFormat.PNG, 100, bytes))
            bytes.toByteArray()
        } finally {
            image.recycle()
        }
    }

    private fun bytes(encoded: ByteArray, sample: Int, width: Int, height: Int): Int {
        val options = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val value = checkNotNull(BitmapFactory.decodeByteArray(encoded, 0, encoded.size, options))
        return try {
            assertEquals(width, value.width)
            assertEquals(height, value.height)
            assertEquals(Bitmap.Config.ARGB_8888, value.config)
            assertEquals(value.rowBytes * height, value.byteCount)
            assertTrue(value.allocationByteCount >= value.byteCount)
            value.byteCount
        } finally {
            value.recycle()
        }
    }

    @Test fun readDimensionsBeforeDecoding() {
        val file = encode()
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        assertNull(BitmapFactory.decodeByteArray(file, 0, file.size, options))
        assertEquals(400, options.outWidth)
        assertEquals(300, options.outHeight)
    }

    @Test fun comparePixelBytesOnTheSameFile() {
        val file = encode()
        val original = bytes(file, 1, 400, 300)
        val smaller = bytes(file, 4, 100, 75)
        assertTrue(original >= 480_000 && smaller >= 30_000)
        assertTrue(original > smaller)
        assertTrue(original > file.size) // The image contains one flat color.
        android.util.Log.i("NotesLab", "PNG=${file.size} original=$original smaller=$smaller")
    }
}
