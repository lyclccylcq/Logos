package learn.notes

import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import androidx.work.*
import androidx.work.testing.SynchronousExecutor
import androidx.work.testing.TestWorkerBuilder
import androidx.work.testing.WorkManagerTestInitHelper
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.TimeUnit

// A fake server for the test process. No network calls and no private data.
private class Receipts {
    val calls = mutableListOf<String>()
    val accepted = mutableSetOf<String>()

    @Synchronized fun record(key: String, loseReply: Boolean): ListenableWorker.Result {
        calls.add(key)
        accepted.add(key)
        return if (loseReply) ListenableWorker.Result.retry() else ListenableWorker.Result.success()
    }
}

class Upload(context: Context, params: WorkerParameters) : Worker(context, params) {
    internal lateinit var send: (String, Boolean) -> Result

    override fun doWork(): Result {
        val key = inputData.getString("op") ?: return Result.failure()
        val loseReply = inputData.getBoolean("loseFirst", false) && runAttemptCount == 0
        return send(key, loseReply)
    }
}

class UploadTest {
    private val app = InstrumentationRegistry.getInstrumentation().targetContext
    private val server = Receipts()
    private val executor = SynchronousExecutor()

    @Test fun waitsForAnAvailableNetwork() {
        val factory = object : WorkerFactory() {
            override fun createWorker(context: Context, name: String,
                                      params: WorkerParameters): ListenableWorker? =
                if (name == Upload::class.java.name)
                    Upload(context, params).apply { send = server::record }
                else null
        }
        val config = Configuration.Builder().setExecutor(executor).setWorkerFactory(factory).build()
        WorkManagerTestInitHelper.initializeTestWorkManager(app, config)
        try {
            val manager = WorkManager.getInstance(app)
            val driver = checkNotNull(WorkManagerTestInitHelper.getTestDriver(app))
            val work = OneTimeWorkRequest.Builder(Upload::class.java)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setInputData(workDataOf("op" to "U7")).build()
            fun state() = checkNotNull(manager.getWorkInfoById(work.id).get(5, TimeUnit.SECONDS)).state
            manager.enqueue(work).result.get(5, TimeUnit.SECONDS)
            assertEquals(WorkInfo.State.ENQUEUED, state())
            assertTrue(server.calls.isEmpty())
            driver.setAllConstraintsMet(work.id)
            assertEquals(WorkInfo.State.SUCCEEDED, state())
            assertEquals(listOf("U7"), server.calls)
        } finally {
            WorkManagerTestInitHelper.closeWorkDatabase()
        }
    }

    private fun attempt(data: Data, count: Int): ListenableWorker.Result {
        val worker = TestWorkerBuilder.from(app, Upload::class.java, executor)
            .setInputData(data).setRunAttemptCount(count).build()
        worker.send = server::record
        return worker.doWork()
    }

    @Test fun missedReplyDoesNotCreateASecondEffect() {
        val input = workDataOf("op" to "U7", "loseFirst" to true)
        assertEquals(ListenableWorker.Result.retry(), attempt(input, 0))
        assertEquals(ListenableWorker.Result.success(), attempt(input, 1))
        assertEquals(listOf("U7", "U7"), server.calls)
        assertEquals(setOf("U7"), server.accepted)
    }

    @Test fun missingIdIsFinal() {
        assertEquals(ListenableWorker.Result.failure(), attempt(Data.EMPTY, 0))
        assertTrue(server.calls.isEmpty())
    }
}
