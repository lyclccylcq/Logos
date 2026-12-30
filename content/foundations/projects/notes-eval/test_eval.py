import io
from contextlib import closing, redirect_stdout
from unittest import main, TestCase

from evidence import check
from policy import answer, setup, Session
from scores import rate, summary, cases


class Checks(TestCase):
    def test_scope(self):
        with closing(setup()) as db:
            ok = {"day": "周日", "field": "闭馆"}
            self.assertEqual("18:00", answer(db, Session("西馆", True), ok))
            self.assertEqual("20:00", answer(db, Session("东馆", True), ok))
            self.assertEqual("拒绝", answer(db, Session("西馆", False), ok))
            self.assertEqual("格式错误", answer(db, Session("西馆", True), {**ok, "branch": "东馆"}))
            self.assertEqual("不支持", answer(db, Session("西馆", True), {**ok, "field": "注记"}))
            self.assertEqual("资料不足", answer(db, Session("西馆", True), {**ok, "day": "周六"}))

    def test_label(self):
        self.assertEqual("相符", check("B1", "18", "cm"))
        self.assertEqual("单位不符", check("B1", "18", "mm"))
        self.assertEqual("无依据", check("B2", "18", "cm"))
        self.assertEqual("人工核对", check("B2", None, "mm"))

    def test_scores(self):
        self.assertEqual("N/A", rate(0, 0))
        with redirect_stdout(io.StringIO()):
            self.assertEqual((5, 0), summary(cases, "old"))
            self.assertEqual((7, 1), summary(cases, "new"))
            fixed = [{**r, "new": "1111"} if r["id"] == "09" else r for r in cases]
            self.assertEqual((8, 0), summary(fixed, "new"))


if __name__ == "__main__":
    main()
