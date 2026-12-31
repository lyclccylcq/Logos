package learn.notes

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@Composable
fun Editor(model: NotesModel, preview: (String) -> Unit) {
    val draft by model.draft.collectAsStateWithLifecycle()
    val result by model.result.collectAsStateWithLifecycle()
    val disk by model.disk.collectAsStateWithLifecycle()
    val busy by model.busy.collectAsStateWithLifecycle()
    var favorite by rememberSaveable { mutableStateOf(false) }
    Column(
        Modifier.fillMaxSize().safeDrawingPadding().imePadding()
            .verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(if (favorite) "笔记 7 · 已收藏" else "笔记 7", style = MaterialTheme.typography.headlineSmall)
        OutlinedTextField(
            value = draft, onValueChange = model::edit, modifier = Modifier.fillMaxWidth(),
            label = { Text("练习草稿（最多 80 个 UTF-16 单位）") }
        )
        StarButton(favorite) { favorite = it }
        Button(onClick = model::race) { Text("模拟新旧请求") }
        Text("${result.label} · 忽略 ${result.ignored} 次")
        Button(onClick = { preview(draft) }) { Text("预览并返回") }
        Button(onClick = { model.local(true) }, enabled = !busy) { Text("保存到本机") }
        Button(onClick = { model.local(false) }, enabled = !busy) { Text("读取本机记录") }
        Text(disk)
    }
}

@Composable
fun StarButton(starred: Boolean, onChange: (Boolean) -> Unit) {
    Button(onClick = { onChange(!starred) }) {
        Text(if (starred) "取消收藏" else "收藏")
    }
}
