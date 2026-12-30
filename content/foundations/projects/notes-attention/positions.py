"""Adjacent coordinate pairs. The sequence axis is -2, shape [B,H,T,D]."""
import torch


def rotate(x, offset=0, base=10000.0, step=1.0):
    width = x.shape[-1]
    if width < 2 or width % 2 or offset < 0 or base <= 0 or not x.is_floating_point():
        raise ValueError("check head width, type, base and starting position")
    calc = torch.float64 if x.dtype == torch.float64 else torch.float32
    pairs = torch.arange(0, width, 2, device=x.device, dtype=calc)
    rates = base ** (-pairs / width)
    positions = torch.arange(offset, offset + x.shape[-2], device=x.device, dtype=calc)
    angle = torch.outer(positions, rates) * step
    a, b = x[..., 0::2].to(calc), x[..., 1::2].to(calc)
    c, s = torch.cos(angle), torch.sin(angle)
    return torch.stack([a*c - b*s, a*s + b*c], dim=-1).flatten(-2).to(x.dtype)


if __name__ == "__main__":
    vectors = torch.tensor([1., 0.], dtype=torch.float64).repeat(1, 1, 5, 1)
    result = rotate(vectors, step=torch.pi / 2)
    print("turns", result.round().to(torch.int64)[0, 0].tolist())
    prefix = rotate(vectors[:, :, :3], step=torch.pi / 2)
    tail = rotate(vectors[:, :, 3:], offset=3, step=torch.pi / 2)
    torch.testing.assert_close(torch.cat([prefix, tail], dim=-2), result)
    print("offset 3 ok")
