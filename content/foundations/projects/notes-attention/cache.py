"""One layer, one request, inference only. Append K and V before scoring."""
import torch
from torch.nn import functional as F
from heads import scaled
from positions import rotate


def allowed(past, size, device=None):
    q_pos = past + torch.arange(size, device=device)
    k_pos = torch.arange(past + size, device=device)
    return k_pos[None, :] <= q_pos[:, None]


def expand(tensor, query_heads):
    heads = tensor.size(1)
    if heads == 0 or query_heads % heads:
        raise ValueError("incompatible head counts")
    return tensor.repeat_interleave(query_heads // heads, dim=1)


@torch.no_grad()
def append(q, k, v, state=None):
    # A fresh call with state=None begins a new sequence.
    if (q.ndim != 4 or k.shape != v.shape or k.ndim != 4 or q.size(0) != k.size(0)
            or q.shape[2:] != k.shape[2:] or q.size(2) == 0):
        raise ValueError("incompatible chunk")
    past = state[0].size(2) if state is not None else 0
    q, k = rotate(q, past), rotate(k, past)
    if state is not None:
        old_k, old_v = state
        k = torch.cat([old_k, k], dim=2)
        v = torch.cat([old_v, v], dim=2)
    keep = allowed(past, q.size(2), q.device)
    out, _ = scaled(q, expand(k, q.size(1)), expand(v, q.size(1)), keep)
    return out, (k, v)  # store only the original KV heads


def verify(kv_heads=2):
    torch.manual_seed(9)
    q = torch.randn(1, 4, 5, 4, dtype=torch.float64)
    k, v = [torch.randn(1, kv_heads, 5, 4, dtype=torch.float64) for _ in range(2)]
    full = F.scaled_dot_product_attention(rotate(q), expand(rotate(k), 4), expand(v, 4),
                                          dropout_p=0.0, is_causal=True)
    for cuts in ([5], [2, 2, 1], [1, 1, 1, 1, 1]):
        parts = []
        start, state = 0, None
        for size in cuts:
            block = slice(start, start + size)
            part, state = append(q[:, :, block], k[:, :, block], v[:, :, block], state)
            start += size
            parts.append(part)
        torch.testing.assert_close(torch.cat(parts, dim=2), full)
    print("KV heads", kv_heads, "elements", sum(x.numel() for x in state), "three paths ok")


if __name__ == "__main__":
    torch.set_num_threads(1)
    print(allowed(2, 2).int().tolist())
    for heads in (4, 2, 1):
        verify(heads)
    # Non-square scores: a 2-token suffix reading a 4-token sequence.
    q, k = torch.zeros(1, 1, 2, 2), torch.zeros(1, 1, 4, 2)
    v = torch.tensor([2., 6., 10., 22.]).reshape(1, 1, 4, 1)
    for name, options in [("none", {}), ("upper left", {"is_causal": True}),
                          ("past 2", {"attn_mask": allowed(2, 2)})]:
        out = F.scaled_dot_product_attention(q, k, v, **options)
        print(name, out.reshape(-1).tolist())
