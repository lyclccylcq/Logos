"""Run the unmodified generic RabbitMQ 4.2.9 distribution as a temporary local process."""
from contextlib import contextmanager, ExitStack
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import tempfile
import time

import pika


def ports():
    with ExitStack() as stack:
        sockets = [stack.enter_context(socket.socket()) for _ in range(3)]
        for listener in sockets:
            listener.bind(("127.0.0.1", 0))
        return [listener.getsockname()[1] for listener in sockets]


@contextmanager
def child(command, directory, env):
    with (directory / "console.log").open("ab") as log:
        process = subprocess.Popen(
            command, cwd=directory, env=env, stdin=subprocess.DEVNULL,
            stdout=log, stderr=log, start_new_session=True,
        )
        try:
            yield process
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=30)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
                    raise RuntimeError("练习进程未正常退出，不能继续比较重启结果。")


def wait_port(process, port):
    for _ in range(240):
        if process.poll() is not None:
            raise RuntimeError("练习服务启动失败。请核对 Erlang、RabbitMQ 通用包版本与空闲端口。")
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                return
        except OSError:
            time.sleep(0.2)
    raise TimeoutError("本机服务启动超时，请核对运行条件。")


@contextmanager
def temporary_node(home):
    server = home / "sbin" / "rabbitmq-server"
    epmd = shutil.which("epmd")
    if not server.is_file() or not epmd or not shutil.which("erl"):
        raise SystemExit("请检查通用包解压目录和 erl、epmd 命令。")
    port, dist, names = ports()
    with tempfile.TemporaryDirectory(prefix="notes-rabbit-") as folder:
        work = Path(folder)
        password = secrets.token_hex(20)
        settings = [
            f"listeners.tcp.1 = 127.0.0.1:{port}",
            "distribution.listener.interface = 127.0.0.1",
            "default_user = study",
            f"default_pass = {password}",
        ]
        (work / "lab.conf").write_text("\n".join(settings) + "\n", encoding="utf-8")
        (work / "plugins").write_text("[].\n", encoding="ascii")
        env = {
            "PATH": os.environ["PATH"], "HOME": folder, "TMPDIR": folder,
            "ERL_EPMD_PORT": str(names), "ERL_EPMD_ADDRESS": "127.0.0.1",
            "RABBITMQ_CONFIG_FILE": str(work / "lab.conf"),
            "RABBITMQ_CONF_ENV_FILE": str(work / "unused.conf"),
            "RABBITMQ_ENABLED_PLUGINS_FILE": str(work / "plugins"),
            "RABBITMQ_MNESIA_BASE": str(work / "db"),
            "RABBITMQ_LOG_BASE": str(work / "log"),
            "RABBITMQ_PID_FILE": str(work / "local.pid"),
            "RABBITMQ_DIST_PORT": str(dist),
            "RABBITMQ_NODENAME": "lab" + secrets.token_hex(4) + "@localhost",
            "RABBITMQ_SERVER_ADDITIONAL_ERL_ARGS": "+S 2:2 -start_epmd false",
            "RUNNING_UNDER_SYSTEMD": "true",
        }

        @contextmanager
        def start():
            with child([str(server)], work, env) as broker:
                wait_port(broker, port)
                parameters = pika.ConnectionParameters(
                    host="127.0.0.1", port=port, virtual_host="/",
                    credentials=pika.PlainCredentials("study", password),
                    socket_timeout=5, blocked_connection_timeout=8,
                )
                connection = pika.BlockingConnection(parameters)
                try:
                    yield connection
                finally:
                    if connection.is_open:
                        connection.close()

        with child([epmd, "-address", "127.0.0.1", "-port", str(names)], work, env) as name_service:
            wait_port(name_service, names)
            yield start
