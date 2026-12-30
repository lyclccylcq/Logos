"""PyTorch 2.10 CPU exercises. All masks in this file use True = keep."""
import math
import torch
from torch import nn
from torch.nn import functional as F


def split(x, heads):
    b, t, d = x.shape
    if heads < 1 or d % heads:
        raise ValueError("width must be divisible by head count")
    return x.reshape(b, t, heads, d // heads).transpose(1, 2)


def join(x):
    b, h, t, d = x.shape
    return x.transpose(1, 2).reshape(b, t, h * d)


def scaled(q, k, v, keep):
    # Shapes: q[B,H,Q,D], k[B,H,K,D], v[B,H,K,V].
    if keep.dtype != torch.bool:
        raise ValueError("expected a Boolean mask")
    logits = q @ k.transpose(-1, -2) / math.sqrt(q.size(-1))
    keep = torch.broadcast_to(keep, logits.shape)
    valid_rows = keep.any(-1, keepdim=True)
    logits = logits.masked_fill(~keep, -torch.inf)
    # Handle empty rows before softmax to keep the backward pass finite too.
    safe = torch.where(valid_rows, logits, torch.zeros_like(logits))
    weights = torch.softmax(safe, dim=-1).masked_fill(~keep, 0.0)
    return weights @ v, weights


class Heads(nn.Module):
    def __init__(self, width, heads):
        super().__init__()
        if heads < 1 or width < 1 or width % heads:
            raise ValueError("check the width and head count")
        self.heads = heads
        self.qkv = nn.Linear(width, 3 * width, bias=False)
        self.out = nn.Linear(width, width, bias=False)

    def forward(self, x, keep):
        q, k, v = [split(t, self.heads) for t in self.qkv(x).chunk(3, dim=-1)]
        mixed, weights = scaled(q, k, v, keep)
        return self.out(join(mixed)), weights


def check(size=2):
    torch.manual_seed(4)
    width = 8
    x = torch.randn(2, 3, width, dtype=torch.float64)
    keep = torch.ones(3, 3, dtype=torch.bool).tril()
    mine = Heads(width, size).double()
    reference = nn.MultiheadAttention(width, size, bias=False, batch_first=True).double()
    with torch.no_grad():
        reference.in_proj_weight.copy_(mine.qkv.weight)
        reference.out_proj.weight.copy_(mine.out.weight)
    result, weights = mine(x, keep)
    # MultiheadAttention uses True = BLOCK for its Boolean attn_mask.
    expected, ref_weights = reference(x, x, x, attn_mask=~keep, average_attn_weights=False)
    torch.testing.assert_close(result, expected)
    torch.testing.assert_close(weights, ref_weights)
    q, k, v = [split(t, size) for t in mine.qkv(x).chunk(3, dim=-1)]
    # Functional scaled_dot_product_attention uses True = KEEP.
    sdpa = F.scaled_dot_product_attention(q, k, v, attn_mask=keep, dropout_p=0.0)
    torch.testing.assert_close(mine.out(join(sdpa)), result)
    print("heads", size, "scores", list(weights.shape), "output", list(result.shape), "both ok")


if __name__ == "__main__":
    torch.set_num_threads(1)
    check(1)
    check(2)
    check(4)
