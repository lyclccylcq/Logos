"""Deterministic reference tests. Run with python3 test_examples.py -v."""
from collections import OrderedDict
from itertools import combinations, product
from math import sqrt
from random import Random
from unittest import TestCase, main

from binary import first
from bpe import apply, train, encode
from containers import Recent, largest, linked, merge_heads, unpack, maxima
from paths import Tree, layers, regions, lcs, quick, merge_sort
from rank import closest


class Examples(TestCase):
    def test_cache(self):
        rng = Random(7)
        for cap in (0, 1, 3):
            actual, reference = Recent(cap), OrderedDict()
            for _ in range(100):
                key = rng.choice("ABCD")
                if rng.getrandbits(1):
                    value = rng.randrange(-9, 10)
                    actual.put(key, value)
                    reference[key] = value
                    reference.move_to_end(key)
                    if len(reference) > cap:
                        reference.popitem(last=False)
                else:
                    self.assertEqual(actual.get(key), reference.get(key))
                    if key in reference:
                        reference.move_to_end(key)
                self.assertEqual(actual.keys(), list(reference))

    def test_window(self):
        with self.assertRaises(ValueError):
            maxima([1], 0)
        self.assertEqual(maxima([0, -1], 1), [0, -1])
        for n in range(7):
            for a in product((-1, 0, 1), repeat=n):
                for k in range(1, n+2):
                    self.assertEqual(maxima(a, k), [max(a[i:i+k]) for i in range(n-k+1)])

    def test_top_k(self):
        with self.assertRaises(ValueError):
            largest([], -1)
        self.assertEqual(largest([4, 1, 7, 7, 2], 3), [7, 7, 4])
        for n in range(7):
            for a in product((-1, 0, 1), repeat=n):
                for k in range(n+2):
                    self.assertEqual(largest(a, k), sorted(a, reverse=True)[:k])

    def test_merge(self):
        rng = Random(8)
        for _ in range(100):
            rows = [sorted(rng.choices(range(7), k=rng.randrange(8))) for j in range(rng.randrange(7))]
            expected = sorted(x for row in rows for x in row)
            node = merge_heads([linked(row) for row in rows])
            for value in expected:
                self.assertIsNotNone(node)
                self.assertEqual(value, node.value)
                node = node.tail
            self.assertIsNone(node)
        self.assertEqual(unpack(merge_heads([])), [])

    def test_sorts(self):
        for n in range(7):
            for a in product((-1, 0, 1), repeat=n):
                b = sorted(a)
                self.assertEqual(quick(a), b)
                self.assertEqual(merge_sort(a), b)

    def test_binary(self):
        for n in range(7):
            for a in product((-1, 0, 1), repeat=n):
                b = sorted(a)
                for target in (-2, -1, 0, 1, 2):
                    self.assertEqual(first(b, target), b.index(target) if target in b else -1)

    def test_layers(self):
        self.assertEqual(layers(None), [])
        self.assertEqual(layers(Tree(1, Tree(2, None, Tree(3)), Tree(4))), [[1], [2, 4], [3]])

    def test_regions(self):
        self.assertEqual(regions([]), 0)
        self.assertEqual(regions(["00", "00"]), 0)
        self.assertEqual(regions(["10", "01"]), 2)
        self.assertEqual(regions(["11", "11"]), 1)
        with self.assertRaises(ValueError):
            regions(["1", "10"])

    def test_subsequence(self):
        # Independent oracle for short strings: enumerate all subsequences.
        def sets(s):
            return {part for k in range(len(s)+1) for part in combinations(s, k)}
        words = ["".join(seq) for n in range(5) for seq in product("ab", repeat=n)]
        for a in words:
            for b in words:
                self.assertEqual(lcs(a, b), max(map(len, sets(a) & sets(b))))

    def test_cosine(self):
        scores = closest([1, 0], [[1, 1], [0, 0], [1e-30, 0], [2, 0], [-1, 0]], 8)
        self.assertEqual([i for i, s in scores], [2, 3, 0, 4])
        self.assertAlmostEqual(scores[2][1], 1 / sqrt(2))
        for args in [([0], [], 1), ([1], [[1, 2]], 1), ([1], [], -1), ([float("nan")], [], 0)]:
            with self.assertRaises(ValueError):
                closest(*args)
        self.assertEqual(closest([1], [[1]], 0), [])

    def test_bpe(self):
        vocab, rules = train("aba aba ab", 2)
        self.assertEqual(rules, [("a", "b"), ("ab", "a")])
        self.assertEqual(encode("abab  aba", vocab, rules), [["ab", "ab"], ["aba"]])
        self.assertEqual(encode("abc ab c", set("abc"), [("b", "c"), ("a", "b")]),
                         [["a", "bc"], ["ab"], ["c"]])
        self.assertEqual(apply(list("aaa"), ("a", "a")), ["aa", "a"])
        self.assertEqual(encode("", vocab, rules), [])
        with self.assertRaises(ValueError):
            encode("abc", vocab, rules)


if __name__ == "__main__":
    main()
