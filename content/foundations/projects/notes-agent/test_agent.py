import unittest
from unittest.mock import patch
from loop import NOTICES, dispatch, run
from preferences import Preferences
from recover import Desk, accept, delegate
from route import evaluate, decide, direction
from decisions import stale, revised, supported
from receipts import pair


class Checks(unittest.TestCase):
    def test_answer_not_instruction(self):
        events, result = run("星期日")
        self.assertEqual("周日闭馆 18:00 [A2]", result)
        self.assertEqual(["search", "read"], [name for _, name, _ in events])
        self.assertEqual("资料不足", run("周日", visible={"B"})[1])
        self.assertEqual("证据不符", run("周日", active={})[1])
        with patch.dict(NOTICES["A"], branch="东馆"):
            self.assertEqual("证据不符", run("周日")[1])

    def test_parse_and_rights(self):
        inputs = ["{", "[]", '{"name":"read","args":{"id":1}}',
                  '{"name":"read","args":{"id":"A","role":"staff"}}']
        for raw in inputs:
            self.assertEqual(("invalid", None), dispatch(raw, {"A"}, {"read"}))
        raw = '{"name":"read","args":{"id":"A"}}'
        self.assertEqual(("denied", None), dispatch(raw, {"A"}, set()))
        self.assertEqual(("unavailable", None), dispatch(raw, set(), {"read"}))

    def test_stop(self):
        self.assertEqual("预算耗尽", run("周日", budget=1)[1])
        repeated = lambda day, found: {"name": "search", "args": {"day": day}}
        self.assertEqual("没有进展", run("周日", policy=repeated)[1])
        self.assertEqual("资料不足", run("周六")[1])
        self.assertEqual([], run("")[0])

    def test_routes(self):
        self.assertEqual((4, 1), evaluate(0, 0)[1:])
        self.assertEqual((6, 0), evaluate(.6, .1)[1:])
        self.assertEqual((5, 0), evaluate(.8, .1)[1:])

    def test_plan(self):
        self.assertEqual(stale(), ["check", "use-old"])
        self.assertEqual(revised(3), (["check", "read-new", "verify-new"], "done"))
        self.assertEqual(revised(1), (["check"], "unfinished"))
        record = {"day": "周日", "time": "18:00"}
        self.assertFalse(supported("NOT APPROVED", record))
        self.assertFalse(supported('{"passed":1,"day":"周日","time":"18:00"}', record))
        self.assertTrue(supported('{"passed":true,"day":"周日","time":"18:00"}', record))

    def test_vectors(self):
        self.assertEqual(decide([1, 1]), "ask")
        self.assertEqual(decide([0, 0]), "ask")
        self.assertEqual(decide([2, 1]), "lookup")
        self.assertEqual(decide([1, 2]), "change")
        self.assertIsNone(direction([(1, -1), (-1, 1)]))
        with self.assertRaises(ValueError):
            direction([(1, 2), (2,)])

    def test_receipts(self):
        a, b = ("x", "empty", None), ("y", "found", ["A"])
        requests = [("x", "{}"), ("y", "{}")]
        self.assertEqual(pair(requests, [b, a]), [a, b])
        for replies in [[b], [a, a], [a, ("z", "found", [])]]:
            with self.assertRaises(ValueError):
                pair(requests, replies)
        with self.assertRaises(ValueError):
            pair(requests * 2, [a, b])
        raw = '{"name":"read","args":{"id":"B","id":"A"}}'
        self.assertEqual(dispatch(raw, {"A"}, {"read"}), ("invalid", None))

    def test_memory(self):
        p = Preferences()
        scope = ("demo", "u1", "west")
        self.assertEqual("denied", p.put(scope, "中文", 0, False))
        self.assertEqual("saved", p.put(scope, "中文", 0, True))
        for other in [("demo", "u1", "east"), ("demo", "u2", "west"), ("test", "u1", "west")]:
            self.assertEqual("未指定", p.get(other))
        self.assertEqual("English", p.get(scope, "English"))
        self.assertEqual("中文", p.get(scope))
        self.assertEqual("deleted", p.put(scope, None, 1, True))
        self.assertEqual("conflict", p.put(scope, "中文", 1, True))
        self.assertEqual({}, p.records)
        self.assertEqual(set(), p.index)

    def test_timeout(self):
        d = Desk()
        with self.assertRaises(TimeoutError):
            d.reserve("id", "A", True)
        self.assertEqual("booked", d.reserve("id", "A"))
        self.assertEqual("conflict", d.reserve("id", "B"))
        self.assertEqual(1, d.writes)
        self.assertEqual("cancelled", d.cancel("id"))
        self.assertEqual("cancelled", d.cancel("id"))
        self.assertEqual("cancelled", d.reserve("id", "A"))
        self.assertEqual(2, d.writes)

    def test_events(self):
        state = {"task": "Q", "version": 2, "results": {}}
        self.assertEqual("accepted", accept(state, "Q", 2, "A", 2))
        self.assertEqual("duplicate", accept(state, "Q", 2, "A", 2))
        self.assertEqual("stale", accept(state, "P", 2, "A", 0))
        self.assertEqual("stale", accept(state, "Q", 1, "A", 0))
        self.assertEqual("conflict", accept(state, "Q", 2, "A", 3))
        self.assertEqual({"A": 2}, state["results"])
        self.assertIsNone(delegate(["A", "B"], "A", 1))
        self.assertIsNone(delegate(["A", "B"], "C", 0))


if __name__ == "__main__":
    unittest.main()
