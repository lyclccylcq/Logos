package learn.notes

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import android.os.Looper
import android.os.Process
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.TimeUnit

class BinderTest {
    private fun compare(target: Class<out ProbeService>, sameProcess: Boolean) {
        // onServiceConnected needs the main thread. Never wait for it there.
        check(Looper.myLooper() != Looper.getMainLooper())
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val ready = ArrayBlockingQueue<IBinder>(1)
        val connection = object : ServiceConnection {
            override fun onServiceConnected(name: ComponentName, binder: IBinder) {
                ready.offer(binder)
            }

            override fun onServiceDisconnected(name: ComponentName) = Unit
        }
        val started = context.bindService(
            Intent(context, target), connection, Context.BIND_AUTO_CREATE
        )
        try {
            assertTrue(started)
            val raw = checkNotNull(ready.poll(10, TimeUnit.SECONDS)) { "No service callback" }
            val probe = INoteProbe.Stub.asInterface(raw)
            val input = byteArrayOf(7, 8)
            val output = probe.echo(input)
            assertArrayEquals(input, output)
            assertEquals(sameProcess, probe.processId() == Process.myPid())
            assertEquals(sameProcess, probe.threadId() == Process.myTid())
            assertEquals(sameProcess, input === output)
            output[0] = 9
            assertEquals(if (sameProcess) 9 else 7, input[0].toInt())
        } finally {
            context.unbindService(connection)
        }
    }

    @Test fun localKeepsReference() = compare(LocalProbe::class.java, true)
    @Test fun remoteCopiesValues() = compare(RemoteProbe::class.java, false)
}
