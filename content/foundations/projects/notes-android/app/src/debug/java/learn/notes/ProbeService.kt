package learn.notes

import android.app.Service
import android.content.Intent
import android.os.IBinder
import android.os.Process

abstract class ProbeService : Service() {
    private val service = object : INoteProbe.Stub() {
        override fun processId() = Process.myPid()
        override fun threadId() = Process.myTid()
        override fun echo(value: ByteArray) = value
    }

    override fun onBind(intent: Intent): IBinder = service
}

class LocalProbe : ProbeService()
class RemoteProbe : ProbeService()
