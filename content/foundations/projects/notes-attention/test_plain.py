from math import exp
from unittest import TestCase, main
from plain import attend, causal
from beam import choices, search, EOS
from costs import estimate


class Examples(TestCase):
    def test_attention(self):
        q, k, v = [[0], [0]], [[0]] * 3, [[2], [6], [10]]
        w, out = attend(q, k, v, causal(1, 2))
        self.assertEqual(out, [[4.0], [6.0]])
        self.assertEqual(w[0], [0.5, 0.5, 0.0])
        # The average of 2,6,10 equals the average of 2 and 10. Vary the masked key.
        for middle in (6, 90):
            weights, actual = attend([[0]], k, [[2], [middle], [10]], [[1, 0, 1]])
            self.assertEqual(weights, [[0.5, 0.0, 0.5]])
            self.assertEqual(actual, [[6.0]])
        self.assertEqual(attend([[0]], k, [[2], [90], [10]], [[1, 1, 1]])[1], [[34.0]])
        self.assertEqual(attend([[99]], [[99]], [[2]], [[0]]), ([[0.0]], [[0.0]]))
        self.assertEqual(attend([[99]], [[99]], [[2]], [[1]])[1], [[2.0]])
        with self.assertRaises(ValueError):
            attend(q, k, v, [[1, 1], [1, 1]])

    def test_beam(self):
        first = search(choices, 1, 3)
        second = search(choices, 2, 3)
        self.assertEqual(first[0][0], ("A", EOS))
        self.assertEqual(second[0][0], ("B", EOS))
        self.assertAlmostEqual(exp(second[0][1]), .36)
        self.assertEqual(len(second), len(set(seq for seq, _ in second)))
        self.assertEqual(search(choices, 4, 0), [((), 0.0)])
        def finish(prefix):
            self.assertEqual(prefix, ())
            return {EOS: 1.0}
        self.assertEqual(search(finish, 3, 3), [((EOS,), 0.0)])
        with self.assertRaises(ValueError):
            search(choices, 0, 3)
        with self.assertRaises(ValueError):
            search(lambda seq: {"A": 1.2}, 1, 1)

    def test_costs(self):
        args = (1, 3, 4, 16, 1, 10)
        self.assertEqual(estimate(*args)[-1], 1536)
        self.assertEqual(estimate(*args, last=True)[-1], 1376)
        self.assertEqual(estimate(*args, causal=True)[-1], 1488)
        self.assertEqual(estimate(*args, gated=True)[-1], 1920)


if __name__ == "__main__":
    main()
