"""A reasoning exercise with fixed input. No cluster or network required."""
from dataclasses import dataclass, replace
from math import ceil


@dataclass(frozen=True)
class Pod:
    name: str
    app: str
    live: bool = True
    ready: bool = True


def eligible(pods, label):
    return [p.name for p in pods if p.app == label and p.live and p.ready]


def has_majority(members, reachable):
    return len(set(members) & set(reachable)) >= len(members) // 2 + 1


def report():
    pods = [Pod("a", "notes"), Pod("b", "notes"), Pod("c", "notes")]
    print("start", eligible(pods, "notes"))
    pods[1] = replace(pods[1], ready=False)
    print("unready", eligible(pods, "notes"), "alive", sum(p.live for p in pods))
    print("wrong label", eligible(pods, "other"))
    assert eligible(pods, "notes") == ["a", "c"]
    assert not eligible(pods, "other")
    print("ideal copies", ceil(3 * 80 / 60))

    members = set("abc")
    for remaining in ["abc", "ac", "a"]:
        print("reachable", remaining, "majority", has_majority(members, remaining))
    assert has_majority(members, "ac")
    assert not has_majority(members, "aa")
    assert not has_majority(members, "ad")
    print("single copy on b", bool({"b"} & set("ac")))

    versions = {"a": 2, "b": 2, "c": 1}
    print("isolated c", versions["c"], "quorum", has_majority(members, "c"))
    print("after repair", max(versions.values()))  # only this one update, no conflicts


if __name__ == "__main__":
    report()
