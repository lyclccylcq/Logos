"""Use a fresh local Unix socket. Never connect to an existing Redis server."""
import argparse
from contextlib import contextmanager
import shutil
from threading import Timer
import subprocess
import tempfile
import time
from pathlib import Path


def run_cli(path, commands=None):
    args = ["redis-cli", "-s", str(path)]
    if commands is None:
        subprocess.run(args, check=True)
        return
    output = subprocess.run(
        args + ["--raw"], input=commands.strip() + "\n", capture_output=True,
        text=True, check=True, timeout=5,
    ).stdout
    print(output.strip())
    return output.splitlines()


def demo(path):
    print("1 列表与集合")
    first = run_cli(path, """
RPUSH jobs A A
SADD tags A A
LLEN jobs
SCARD tags
""")
    assert first == ["2", "1", "2", "1"], first
    print("2 覆盖过期键")
    ttl = run_cli(path, """
SET draft A EX 60
SET draft B
TTL draft
TTL missing
""")
    assert ttl == ["OK", "OK", "-1", "-2"], ttl
    print("3 执行期错误后继续")
    result = run_cli(path, """
SET n 7
MULTI
INCR n
LPOP n
INCR n
EXEC
GET n
""")
    assert any("WRONGTYPE" in line for line in result) and result[-1] == "9"
    print("4 观察冲突")
    one = subprocess.Popen(["redis-cli", "-s", str(path), "--raw"],
                           stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    watchdog = Timer(8, one.kill)
    watchdog.start()
    try:
        one.stdin.write("WATCH n\nGET n\n")
        one.stdin.flush()
        if [one.stdout.readline().strip() for _ in range(2)] != ["OK", "9"]:
            raise RuntimeError("WATCH 或读取失败，请检查 redis-cli 版本和输出。")
        print("乙先写入")
        run_cli(path, "SET n 20")
        print("甲的 EXEC 放弃写入 10，随后读到")
        out, _ = one.communicate("MULTI\nSET n 10\nEXEC\nGET n\n", timeout=5)
        print(out.splitlines()[-1])
        assert out.splitlines()[-1] == "20"
    finally:
        watchdog.cancel()
        if one.poll() is None:
            one.kill()
        one.wait()


@contextmanager
def local_server(folder, name, *settings, config=None):
    path = Path(folder, name + ".sock")
    server = subprocess.Popen([
        "redis-server", *([str(config)] if config else []),
        "--port", "0", "--unixsocket", str(path),
        "--unixsocketperm", "700", "--appendonly", "no", "--save", "",
        "--dir", str(folder), *settings,
    ], cwd=folder, stdout=subprocess.DEVNULL)
    try:
        for _ in range(100):
            if server.poll() is not None:
                raise SystemExit("本地练习库未能启动，请检查 Redis 版本和临时目录权限。")
            if path.exists():
                break
            time.sleep(0.05)
        else:
            raise SystemExit("练习库启动超时。")
        yield path
    finally:
        if server.poll() is None:
            server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


def restart():
    for mode, expected in [("memory", 0), ("snapshot", 1), ("log", 3)]:
        with tempfile.TemporaryDirectory(prefix="notes-", dir="/tmp") as folder:
            settings = ("--appendonly", "yes", "--appendfsync", "always") if mode == "log" else ()
            with local_server(folder, "first", *settings) as path:
                first = run_cli(path, "SET draft 1")
                assert first == ["OK"], first
                if mode == "snapshot":
                    saved = run_cli(path, "SAVE")
                    assert saved == ["OK"], saved
                last = run_cli(path, "SET draft 2\nSET draft 3\nGET draft")
                assert last == ["OK", "OK", "3"], last
            with local_server(folder, "second", *settings) as path:
                # 0 is our label for a missing key. All stored values are positive.
                current = run_cli(path, "GET draft")
                value = int(current[-1] or 0) if current else 0
                print(mode, "restored", value)
                assert value == expected


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--shell", action="store_true", help="打开全新的命令行")
    group.add_argument("--restart", action="store_true", help="对照三种保存方式")
    group.add_argument("--threads", action="store_true", help="仅检查网络线程配置")
    args = parser.parse_args()
    if not all(shutil.which(name) for name in ("redis-server", "redis-cli")):
        raise SystemExit("请先让 redis-server 和 redis-cli 在本终端的 PATH 中可用。")
    if args.restart:
        restart()
        return
    extras = ("--io-threads", "3", "--io-threads-do-reads", "yes") if args.threads else ()
    with tempfile.TemporaryDirectory(prefix="notes-", dir="/tmp") as folder:
        with local_server(folder, "lab", *extras) as path:
            if args.shell:
                print("在这个临时库中输入 PING 开始，输入 quit 退出并丢弃练习数据。", flush=True)
                run_cli(path)
            elif args.threads:
                result = run_cli(path, "CONFIG GET io-threads\nCONFIG GET io-threads-do-reads\nPING")
                assert result == ["io-threads", "3", "io-threads-do-reads", "yes", "PONG"]
            else:
                demo(path)


if __name__ == "__main__":
    main()
