"""Disposable Kafka 4.1.2 exercise. macOS/Linux/WSL, synthetic events only."""
import base64
from contextlib import contextmanager
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import uuid


@contextmanager
def instance(home, work, env, cluster, node, port, controller):
    # Only node 1 also controls the cluster. Both use their own temporary directories.
    folder = work / str(node)
    folder.mkdir()
    env = dict(env, LOG_DIR=str(folder / "logs"))
    broker = f"PLAINTEXT://127.0.0.1:{port}"
    listeners = broker + (f",CONTROLLER://127.0.0.1:{controller}" if node == 1 else "")
    config = folder / "server.properties"
    config.write_text(f"""process.roles={"broker,controller" if node == 1 else "broker"}
node.id={node}
controller.quorum.bootstrap.servers=127.0.0.1:{controller}
listeners={listeners}
advertised.listeners={listeners}
controller.listener.names=CONTROLLER
inter.broker.listener.name=PLAINTEXT
listener.security.protocol.map=PLAINTEXT:PLAINTEXT,CONTROLLER:PLAINTEXT
log.dirs={folder / "data"}
offsets.topic.replication.factor=1
offsets.topic.num.partitions=1
group.initial.rebalance.delay.ms=250
transaction.state.log.replication.factor=1
transaction.state.log.min.isr=1
share.coordinator.state.topic.replication.factor=1
share.coordinator.state.topic.min.isr=1
auto.create.topics.enable=false
""", encoding="utf-8")
    with (folder / "service.log").open("w", encoding="utf-8") as log:
        mode = "--standalone" if node == 1 else "--no-initial-controllers"
        cmd = [home / "bin/kafka-storage.sh", "format", mode, "-t", cluster, "-c", config]
        subprocess.run(cmd, stdout=log, stderr=log, timeout=45, cwd=folder, check=True, env=env)
        server = subprocess.Popen([home / "bin/kafka-server-start.sh", config],
                                  cwd=folder, env=env, stdout=log, stderr=log)
        try:
            yield
            if server.poll() is not None:
                raise RuntimeError("练习实例意外退出。请检查本机回环权限和剩余内存。")
        finally:
            if server.poll() is None:
                server.terminate()
            try:
                server.wait(timeout=20)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


def experiment(root, home, pair):
    source = Path(__file__).resolve().parent
    env = {k: os.environ[k] for k in ("PATH", "HOME", "JAVA_HOME", "LANG") if k in os.environ}
    env.update(KAFKA_HEAP_OPTS="-Xms256m -Xmx384m")
    libs = str(home / "libs" / "*")
    names = [source / "Replay.java", source / "ReplicaGate.java", source / "Groups.java"]
    subprocess.run(["javac", "-proc:none", "-encoding", "UTF-8", "-cp", libs,
                    "-d", str(root), *names], cwd=root, env=env, timeout=40, check=True)
    with socket.socket() as one, socket.socket() as two, socket.socket() as three:
        for s in (one, two, three):
            s.bind(("127.0.0.1", 0))
        port, controller, extra = (s.getsockname()[1] for s in (one, two, three))
    cluster = base64.urlsafe_b64encode(uuid.uuid4().bytes).decode().rstrip("=")

    def run(name, *args):
        subprocess.run(["java", "-cp", str(root) + os.pathsep + libs, name, str(port),
                        cluster, *args], cwd=root, env=env, timeout=125, check=True)

    with instance(home, root, env, cluster, 1, port, controller):
        run("Replay")
        if pair:
            run("Groups")
            with instance(home, root, env, cluster, 2, extra, controller):
                run("ReplicaGate", "both")
            run("ReplicaGate", "one")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] != "--pair"):
        raise SystemExit("用法：python3 broker.py Kafka解压目录 [--pair]")
    home = Path(sys.argv[1]).expanduser().resolve()
    if not (home / "libs/kafka-clients-4.1.2.jar").is_file():
        raise SystemExit("需要 Kafka 4.1.2 二进制包的解压目录。")
    with tempfile.TemporaryDirectory(prefix="practice-", dir="/tmp") as tmp:
        work = Path(tmp)
        try:
            experiment(work, home, "--pair" in sys.argv[2:])
        except (subprocess.SubprocessError, RuntimeError):
            for log in work.glob("*/service.log"):
                lines = log.read_text(encoding="utf-8", errors="replace").splitlines()
                print("\n".join(line for line in lines if "ERROR" in line)[-1000:], file=sys.stderr)
            raise
