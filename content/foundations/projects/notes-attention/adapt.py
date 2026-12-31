"""Rank-one update on a frozen toy projection. No checkpoint is downloaded."""
import torch
from torch import nn
from torch.nn import functional as F


class Adapter(nn.Module):
    def __init__(self, weight, rank=1, alpha=1.0):
        super().__init__()
        if weight.ndim != 2 or not weight.is_floating_point() or not 1 <= rank <= min(weight.shape):
            raise ValueError("check base weight and rank")
        out_size, in_size = weight.shape
        self.base = nn.Parameter(weight.detach().clone(), requires_grad=False)
        self.a = nn.Parameter(weight.new_full((rank, in_size), 0.5))
        self.b = nn.Parameter(weight.new_zeros(out_size, rank))
        self.scale = alpha / rank

    def forward(self, x):
        return F.linear(x, self.base) + self.scale * F.linear(F.linear(x, self.a), self.b)

    def merged(self):
        return self.base + self.scale * (self.b @ self.a)


def run():
    layer = Adapter(torch.eye(2, dtype=torch.float64))
    original = layer.base.detach().clone()
    x = torch.tensor([[2., 0.]], dtype=torch.float64)
    target = torch.tensor([[3., 1.]], dtype=torch.float64)
    opt = torch.optim.SGD([layer.a, layer.b], lr=0.25)
    torch.testing.assert_close(layer(x), x)
    for step in (1, 2):
        opt.zero_grad(set_to_none=True)
        loss = F.mse_loss(layer(x), target)
        loss.backward()
        assert layer.base.grad is None
        print("step", step, "before", layer(x).tolist(), "loss", loss.item(),
              "A grad", layer.a.grad.tolist(), "B grad", layer.b.grad.tolist())
        opt.step()
    torch.testing.assert_close(layer.base, original)
    torch.testing.assert_close(layer(x), F.linear(x, layer.merged()))
    print("after", layer(x).tolist(), "merged ok")
    return layer


if __name__ == "__main__":
    run()
