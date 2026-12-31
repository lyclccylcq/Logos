package learn.notes

import android.os.Handler as QueueHandler
import android.os.HandlerThread
import android.os.Message
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class QueueTest {
    @Test fun runnableCallbackAndFallback() {
        val worker = HandlerThread("lesson").apply { start() }
        val output = mutableListOf<String>()
        try {
            val queue = object : QueueHandler(worker.looper, QueueHandler.Callback { message ->
                output.add("callback " + message.what)
                message.what == 1
            }) {
                override fun handleMessage(message: Message) {
                    output.add("handle " + message.what)
                }
            }
            val done = CountDownLatch(1)
            assertTrue(queue.post { output.add("post") })
            assertTrue(queue.sendEmptyMessage(1))
            assertTrue(queue.sendEmptyMessage(2))
            assertTrue(queue.post { done.countDown() })
            assertTrue(done.await(5, TimeUnit.SECONDS))
            assertEquals(listOf("post", "callback 1", "callback 2", "handle 2"), output)
        } finally {
            worker.quitSafely()
            worker.join(5000)
        }
        assertFalse(worker.isAlive)
    }

    @Test fun safeQuitDoesNotWaitForFutureWork() {
        val worker = HandlerThread("outbox").apply { start() }
        val queue = QueueHandler(worker.looper)
        val outcome = mutableListOf<String>()
        try {
            assertTrue(queue.post { outcome.add("due") })
            assertTrue(queue.postDelayed({ outcome.add("future") }, 600_000L))
        } finally {
            worker.quitSafely()
            worker.join(5000)
        }
        assertFalse(worker.isAlive)
        assertEquals(listOf("due"), outcome)
    }
}
