"""Small regression tests for fabricated notices. Run with python3 test_search.py."""
from unittest import TestCase, main
from unittest.mock import patch

from ask import answer, ACTIVE, PUBLIC
from retrieve import load, eligible, retrieve
import versions


class Notices(TestCase):
    def setUp(self):
        # A fresh copy for every test. None of these changes touch notices.csv.
        self.rows = load()
        patcher = patch.object(versions, "rows", self.rows)
        patcher.start()
        self.addCleanup(patcher.stop)
        versions.cache.clear()

    def ask(self, active=ACTIVE, rights=PUBLIC):
        found = versions.search("周日 闭馆", active, rights)
        return answer(found, "周日 闭馆", "周日", "闭馆", active, rights)

    def test_version(self):
        self.assertIn("17:00", self.ask({**ACTIVE, "A": "1"}))
        self.assertIn("18:00", self.ask())
        self.assertEqual("资料不足", self.ask({**ACTIVE, "A": "3"}))
        self.assertEqual("资料不足", self.ask({}))
        self.assertEqual(4, len(versions.cache))

    def test_cached_id_rechecked_after_access_change(self):
        self.assertIn("18:00", self.ask())
        for row in self.rows:
            if row["id"] == "A":
                row["access"] = "staff"
        self.assertEqual("资料不足", self.ask())
        self.assertNotIn("A", [r["id"] for r in versions.search("周日 闭馆", ACTIVE, PUBLIC)])
        self.assertEqual(1, len(versions.cache))

    def test_revoke(self):
        self.assertEqual("资料冲突，待核实", self.ask(rights={"public", "staff"}))
        self.assertIn("18:00", self.ask())
        self.assertEqual("资料不足", self.ask(rights=set()))
        self.assertEqual(3, len(versions.cache))

    def test_synonym(self):
        visible = eligible(self.rows, ACTIVE, PUBLIC)
        words, dense, final = retrieve(visible, "星期日 关门")
        self.assertEqual([], words)
        self.assertEqual("A", dense[0])
        self.assertEqual(["A", "B", "C"], final)

    def test_no_hit(self):
        self.assertEqual("资料不足", answer(self.rows, "周六 闭馆", "周六", "闭馆", ACTIVE, PUBLIC))
        self.assertEqual(([], [], []), retrieve(self.rows, "电话"))


if __name__ == "__main__":
    main()
