"""五个独立的小实验。命令与预期结果见 README.md。"""

import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier, Lock, Thread


def files():
    # 只改变子进程的工作目录。两次启动用完全相同的代码。
    reader = """from pathlib import Path
p = Path('notes.txt')
print(p.read_text(encoding='utf-8') if p.is_file() else 'missing')"""

    def read(folder):
        return subprocess.check_output(
            [sys.executable, "-I", "-S", "-c", reader],
            cwd=folder, text=True, timeout=10,
        ).strip()

    with TemporaryDirectory() as folder:
        base = Path(folder)
        child = base / "demo"
        child.mkdir()
        (child / "notes.txt").write_text("A", encoding="utf-8")
        first = read(base), read(child)
        print("one file", *first)
        assert first == ("missing", "A")
        (base / "notes.txt").write_text("B", encoding="utf-8")
        second = read(base), read(child)
        print("two files", *second)
        assert second == ("B", "A")


def processes():
    # 子进程得到初值的副本，通过标准输出传回新值和进程号。
    draft = ["A"]
    cmd = """import os, sys
draft = [sys.argv[1]]
draft[0] = 'B'
print(os.getpid(), draft[0])"""
    result = subprocess.check_output(
        [sys.executable, "-I", "-S", "-c", cmd, draft[0]],
        text=True, timeout=10,
    )
    pid, value = result.split()
    print("child", value, "parent", draft[0])
    assert int(pid) != os.getpid() and value == "B" and draft == ["A"]

    # 同一进程。用栅栏让两位写入者都先读到旧数，固定复现错误顺序。
    count = [0]
    both_read = Barrier(2, timeout=5)
    gate = Lock()

    def lose_one():
        before = count[0]
        both_read.wait()
        count[0] = before + 1

    def safe():
        with gate:
            count[0] = count[0] + 1

    for work, expected in [(lose_one, 1), (safe, 2)]:
        count[0] = 0
        threads = [Thread(target=work) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        print(work.__name__, count[0])
        assert count[0] == expected


def scheduling():
    # 每格 1 毫秒。甲先占核心，阻塞后乙一次完成，不中途抢占。
    def run(wait):
        line = "AA"
        wake_up = len(line) + wait
        line += "BBB"
        line += "." * max(0, wake_up - len(line))
        line += "A"
        print("wait", wait, line, "A ran", line.count("A"), "end", len(line))
        return line

    long_wait, short_wait = run(4), run(2)
    assert long_wait == "AABBB.A"
    assert short_wait == "AABBBA"


def memory():
    # 小型手算页表，只翻译编号，不访问真实进程的内存。
    pages = {0: (4, False), 1: (None, True), 2: (8, True)}

    def translate(address, write=False):
        page, offset = divmod(address, 100)
        if page not in pages:
            return "outside"
        frame, writable = pages[page]
        if write and not writable:
            return "protected"
        if frame is None:
            return "not-resident"
        return frame * 100 + offset

    cases = [(235, False, 835), (135, False, "not-resident"),
             (35, True, "protected"), (35, False, 435),
             (300, False, "outside")]
    for addr, write, expected in cases:
        actual = translate(addr, write)
        print("write" if write else "read", addr, actual)
        assert actual == expected


if __name__ == "__main__":
    commands = {"files": files, "processes": processes,
                "scheduling": scheduling, "memory": memory}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit("python3 lab.py files | processes | scheduling | memory")
    commands[sys.argv[1]]()
