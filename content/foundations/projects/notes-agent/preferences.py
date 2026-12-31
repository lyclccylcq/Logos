"""Opt-in fictional preferences and short task state. All storage is in memory."""
from dataclasses import dataclass, field


@dataclass
class Preferences:
    records: dict = field(default_factory=dict)
    latest: dict = field(default_factory=dict)
    # Model the derived index with a set of active record keys and versions.
    index: set = field(default_factory=set)

    def put(self, scope, language, expected, authorized):
        if not authorized:
            return "denied"
        current = self.latest.get(scope, 0)
        if current != expected:
            return "conflict"
        if language not in ("中文", "English", None):
            return "invalid"
        self.latest[scope] = current + 1
        self.index.discard((scope, current))
        if language is None:
            self.records.pop(scope, None)
            return "deleted"
        self.records[scope] = language
        self.index.add((scope, current + 1))
        return "saved"

    def get(self, scope, temporary=None):
        if temporary:
            return temporary
        token = (scope, self.latest.get(scope, 0))
        return self.records[scope] if token in self.index else "未指定"


if __name__ == "__main__":
    prefs = Preferences()
    a, b = ("demo", "u1", "west"), ("demo", "u2", "west")
    print(prefs.put(a, "中文", 0, False), prefs.get(a))
    print(prefs.put(a, "中文", 0, True), prefs.get(a), prefs.get(b))
    print("one turn", prefs.get(a, "English"), "next", prefs.get(a))
    print(prefs.put(a, "English", 1, True), prefs.get(a), "index", len(prefs.index))
    print(prefs.put(a, "中文", 1, True), prefs.get(a))
    print(prefs.put(a, None, 2, True), prefs.get(a), "index", len(prefs.index))
    print("late", prefs.put(a, "中文", 2, True), prefs.get(a))
