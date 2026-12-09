import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { repositoryKnowledgePack as pack } from "../content/interview-2026-12/index.mjs";

function checkExample(id, checks) {
  const code = pack.points.find((point) => point.id === id).code;
  const result = spawnSync("python3", ["-c", code + "\n\n" + checks], { encoding: "utf8", timeout: 10_000 });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
}

test("Attention example preserves causality, cached/full equivalence and stable softmax", () => {
  checkExample("ig-causal-attention-code", `
q = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
k = [[1.0, 0.0], [0.0, 1.0], [2.0, 1.0]]
v = [[2.0, 3.0], [5.0, 7.0], [11.0, 13.0]]
full = causal_attention(q, k, v)
for split in (1, 2):
    incremental = causal_attention(q[split:], k, v, past=split)
    for actual, expected in zip(incremental, full[split:]):
        assert all(math.isclose(a, b, rel_tol=1e-12) for a, b in zip(actual, expected))
changed = causal_attention(q, k[:2] + [[-1000.0, 1000.0]], v[:2] + [[-999.0, 999.0]])
assert changed[:2] == full[:2]
assert full[0] == v[0]
assert causal_attention([[1000.0]], [[1000.0]], [[4.0]]) == [[4.0]]
for args in [([], [], []), ([[1]], [[1]], [[1]], -1), ([[1, 2]], [[1]], [[1]]), ([[1], [1]], [[1], [1]], [[1], [1, 2]])]:
    try:
        causal_attention(*args)
    except ValueError:
        pass
    else:
        raise AssertionError("malformed shape accepted")
`);
});

test("BPE example follows learned rank and performs nonoverlapping merges", () => {
  checkExample("ig-bpe-code", `
assert apply_bpe(list("abc"), [("a", "b"), ("b", "c")]) == ["ab", "c"]
assert apply_bpe(list("abc"), [("b", "c"), ("a", "b")]) == ["a", "bc"]
assert apply_bpe(list("aaaa"), [("a", "a"), ("aa", "aa")]) == ["aaaa"]
assert apply_bpe([], [("a", "b")]) == []
assert apply_bpe(list("abc"), []) == ["a", "b", "c"]
`);
});

test("Beam example retains EOS without expansion and can recover a better finite-width path", () => {
  checkExample("ig-beam-code", `
calls = []
def next_logprobs(tokens):
    calls.append(tokens[:])
    assert tokens[-1] != "EOS", "completed beam was expanded"
    if len(tokens) == 1:
        return {"A": -0.6, "B": -0.8}
    if tokens[-1] == "A":
        return {"EOS": -1.0, "X": -1.2}
    return {"EOS": -0.01}
assert beam_search(next_logprobs, "BOS", "EOS", 2, 3) == ["B", "EOS"]
assert beam_search(next_logprobs, "BOS", "EOS", 1, 3) == ["A", "EOS"]
assert beam_search(next_logprobs, "BOS", "EOS", 2, 0) == []
for width, steps in [(0, 1), (1, -1)]:
    try:
        beam_search(next_logprobs, "BOS", "EOS", width, steps)
    except ValueError:
        pass
    else:
        raise AssertionError("invalid search limits accepted")
`);
});
