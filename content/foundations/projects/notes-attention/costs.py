"""Forward matrix products only, dense MHA, two-projection FFN or gated FFN."""
def estimate(batch, length, width, inner, layers, vocab, gated=False, causal=False, last=False):
    if min(batch, length, width, inner, layers, vocab) < 1:
        raise ValueError("dimensions must be positive")
    rows = batch * length
    pairs = length * (length + 1) // 2 if causal else length * length
    one = {
        "qkv": 3 * 2 * rows * width * width,
        "scores": 2 * batch * pairs * width,
        "weighted_values": 2 * batch * pairs * width,
        "out": 2 * rows * width * width,
        "ffn": (3 if gated else 2) * 2 * rows * width * inner,
    }
    head = 2 * (batch if last else rows) * width * vocab
    return one, head, sum(one.values()) * layers + head


if __name__ == "__main__":
    for options in [{}, {"causal": True}, {"last": True}, {"gated": True}]:
        print(options, *estimate(1, 3, 4, 16, 1, 10, **options))
    print("two layers", estimate(1, 3, 4, 16, 2, 10)[-1])
