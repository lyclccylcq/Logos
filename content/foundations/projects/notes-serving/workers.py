"""Optional two-process, CPU-only gradient reduction on the loopback interface."""
import os
import platform
from pathlib import Path
from tempfile import TemporaryDirectory
from datetime import timedelta

import torch
import torch.distributed as dist
import torch.multiprocessing as mp


def train(rank, uri):
    torch.set_num_threads(1)
    dist.init_process_group("gloo", init_method=uri, rank=rank, world_size=2,
                            timeout=timedelta(seconds=30))
    try:
        batch = torch.tensor([2.0]) if rank == 0 else torch.tensor([-1.0, -1.0, -1.0])
        w = torch.tensor(1.0, requires_grad=True)
        # The derivative of w * sample equals the sample.
        (w * batch).sum().backward()
        totals = torch.tensor([w.grad.item(), float(batch.numel())])
        dist.all_reduce(totals, op=dist.ReduceOp.SUM)
        gradient = totals[0] / totals[1]
        with torch.no_grad():
            w -= 0.1 * gradient
        if not torch.isclose(w, torch.tensor(1.025)):
            raise AssertionError("weighted update failed")
        print("worker", rank, "total", totals.tolist(), "weight", round(w.item(), 4))
    finally:
        dist.destroy_process_group()


if __name__ == "__main__":
    if platform.system() not in {"Darwin", "Linux"} or not dist.is_gloo_available():
        raise SystemExit("Use sync.py on this platform.")
    os.environ["GLOO_SOCKET_IFNAME"] = "lo0" if platform.system() == "Darwin" else "lo"
    with TemporaryDirectory() as folder:
        uri = (Path(folder) / "join").resolve().as_uri()
        mp.spawn(train, nprocs=2, args=(uri,))
