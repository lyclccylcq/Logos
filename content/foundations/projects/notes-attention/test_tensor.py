import io
from contextlib import redirect_stdout
from unittest import TestCase, main

import torch
import torch.nn.functional as F

from adapt import Adapter, run
from cache import allowed, append, verify
from heads import check, join, scaled, split
from plain import attend
from positions import rotate


class Tensors(TestCase):
    @classmethod
    def setUpClass(cls):
        torch.manual_seed(3)
        torch.set_num_threads(1)

    def test_heads(self):
        with redirect_stdout(io.StringIO()):
            for n in (1, 2, 4):
                check(n)
        x = torch.randn(2, 3, 8)
        torch.testing.assert_close(join(split(x, 4)), x)
        with self.assertRaises(ValueError):
            split(x, 3)

    def test_against_lists(self):
        q, k = torch.randn(2, 4, dtype=torch.float64), torch.randn(3, 4, dtype=torch.float64)
        v = torch.randn(3, 5, dtype=torch.float64)
        keep = torch.tensor([[1, 1, 0], [0, 1, 1]], dtype=torch.bool)
        out, weights = scaled(q[None, None], k[None, None], v[None, None], keep)
        probs, expected = attend(q.tolist(), k.tolist(), v.tolist(), keep.tolist())
        torch.testing.assert_close(out[0, 0], torch.tensor(expected, dtype=q.dtype))
        torch.testing.assert_close(weights[0, 0], torch.tensor(probs, dtype=q.dtype))

        # Only one of the eight tables has a nonzero query and a nonzero key.
        queries = torch.zeros(4, 2, 2, 1)
        keys = torch.zeros(4, 2, 3, 1)
        values = torch.tensor([2., 90., 10.]).reshape(1, 1, 3, 1).expand(4, 2, 3, 1)
        queries[2, 1, 0, 0] = keys[2, 1, 2, 0] = 1.
        _, weights = scaled(queries, keys, values, torch.ones(2, 3, dtype=torch.bool))
        self.assertEqual(list(weights.shape), [4, 2, 2, 3])
        self.assertEqual(weights.numel(), 48)
        torch.testing.assert_close(weights.sum(-1), torch.ones(4, 2, 2))
        self.assertGreater(weights[2, 1, 0, 2].item(), 0.5)
        self.assertEqual((weights > 0.5).sum().item(), 1)

    def test_empty_row(self):
        q = torch.randn(1, 2, 2, 4, requires_grad=True)
        k, v = [torch.randn(1, 2, 3, 4, requires_grad=True) for _ in range(2)]
        keep = torch.tensor([[0, 0, 0], [1, 0, 1]], dtype=torch.bool)
        out, weights = scaled(q, k, v, keep)
        self.assertTrue((weights[:, :, 0] == 0).all())
        self.assertTrue((out[:, :, 0] == 0).all())
        torch.testing.assert_close(weights[:, :, 1].sum(-1), torch.ones(1, 2))
        out.sum().backward()
        for x in (q, k, v):
            self.assertTrue(torch.isfinite(x.grad).all())

    def test_rotation(self):
        x = torch.randn(2, 3, 5, 6, dtype=torch.float64)
        rotated = rotate(x)
        torch.testing.assert_close(x.norm(dim=-1), rotated.norm(dim=-1))
        torch.testing.assert_close(rotate(x[:, :, 2:], 2), rotated[:, :, 2:])
        torch.testing.assert_close(rotate(x, 3) @ rotate(x, 3).transpose(-1, -2),
                                   rotated @ rotated.transpose(-1, -2))
        with self.assertRaises(ValueError):
            rotate(x[..., :5])

    def test_cache(self):
        with redirect_stdout(io.StringIO()):
            for n in (1, 2, 4):
                verify(n)
        self.assertEqual(allowed(2, 2).int().tolist(), [[1, 1, 1, 0], [1, 1, 1, 1]])

    def test_no_future_values(self):
        q = k = torch.zeros(1, 1, 4, 2)
        v = torch.tensor([2., 6., 10., 22.]).view(1, 1, 4, 1).repeat(1, 1, 1, 2)
        _, state = append(q[:, :, :2], k[:, :, :2], v[:, :, :2])
        out, _ = append(q[:, :, 2:], k[:, :, 2:], v[:, :, 2:], state)
        self.assertAlmostEqual(out[0, 0, 0, 0].item(), 6.)
        self.assertAlmostEqual(out[0, 0, 1, 0].item(), 10.)
        v[:, :, -1] = 100
        changed, _ = append(q[:, :, 2:], k[:, :, 2:], v[:, :, 2:], state)
        torch.testing.assert_close(out[:, :, 0], changed[:, :, 0])
        self.assertFalse(torch.equal(out[:, :, 1], changed[:, :, 1]))
        fresh, new_state = append(q[:, :, -1:], k[:, :, -1:], v[:, :, -1:])
        self.assertEqual(new_state[0].shape[2], 1)
        self.assertEqual(fresh[0, 0, 0, 0].item(), 100.)

    def test_adapter(self):
        with redirect_stdout(io.StringIO()):
            layer = run()
        torch.testing.assert_close(layer.a.detach(), torch.tensor([[.6875, .5]], dtype=torch.float64))
        torch.testing.assert_close(layer.b.detach(), torch.full((2, 1), .4375, dtype=torch.float64))
        zero = Adapter(torch.eye(2))
        with torch.no_grad():
            zero.a.zero_()
        x = torch.tensor([[2., 0.]])
        F.mse_loss(zero(x), torch.tensor([[3., 1.]])).backward()
        self.assertTrue((zero.a.grad == 0).all() and (zero.b.grad == 0).all())
        self.assertIsNone(zero.base.grad)


if __name__ == "__main__":
    main()
