"""先把每一行算在纸上，再运行本课的命令核对。"""
import sys
from collections import deque
from heapq import heappop


def cost():
    items = [1, 3, 4, 7, 9, 11, 13]
    for target, expected in [(11, 5), (6, -1)]:
        left, right = 0, len(items) - 1
        found = -1
        while left <= right:
            mid = (left + right) // 2
            print("target", target, "range", left, right, "middle", mid, items[mid])
            if items[mid] == target:
                found = mid
                break
            if items[mid] < target:
                left = mid + 1
            else:
                right = mid - 1
        print("index", found)
        assert found == expected


def linear():
    slots = ["A", "B", "C", "_"]
    for i in (2, 1):
        slots[i + 1] = slots[i]
        print("copy", slots)
    slots[1] = "X"

    links = {"A": "B", "B": "C", "C": None}
    links["X"] = links["A"]
    links["A"] = "X"
    chain = []
    current = "A"
    while current:
        assert current not in chain, "cycle"
        chain.append(current)
        current = links[current]
    print("array", slots, "links", chain)
    print("stack", list("ABC").pop(), "queue", deque("ABC").popleft())
    assert chain == slots == list("AXBC")


def hashing():
    buckets = [[] for _ in range(3)]
    for key, name in [(4, "A"), (7, "B"), (8, "C"), (7, "D")]:
        bucket = buckets[key % len(buckets)]
        for i, (old_key, _) in enumerate(bucket):
            if old_key == key:
                bucket[i] = (key, name)
                break
        else:
            bucket.append((key, name))
        print("put", key, name, buckets)
    assert buckets == [[], [(4, "A"), (7, "D")], [(8, "C")]]
    print("resize", 4 % 5, 7 % 5)


def trees():
    children = {4: (2, 7), 2: (None, 3)}

    def walk(key):
        if key is not None:
            left, right = children.get(key, (None, None))
            yield from walk(left)
            yield key
            yield from walk(right)

    ordered = list(walk(4))
    heap = [2, 7, 3]  # 下标 0 是根，1、2 分别是左右孩子。
    print("inorder", ordered)
    print("heap", heap, "ordered?", heap == sorted(heap))
    taken = [heappop(heap) for _ in range(len(heap))]
    print("pop", taken)
    assert ordered == [2, 3, 4, 7] and taken == [2, 3, 7]


def sort():
    left = [(2, "-"), (4, "A")]
    right = [(1, "-"), (4, "B")]
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i][0] <= right[j][0]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
        print("take", result[-1])
    result.extend(left[i:])
    result.extend(right[j:])
    print("merged", result)
    assert result == sorted(left + right, key=lambda item: item[0])


def graph():
    edges = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["A"]}
    queue = deque(["A"])
    previous = {"A": None}
    order = []
    while queue:
        key = queue.popleft()
        order.append(key)
        for other in edges[key]:
            if other not in previous:
                previous[other] = key
                queue.append(other)
        print("visit", key, "queue", list(queue))
    path = []
    key = "D"
    while key is not None:
        path.append(key)
        key = previous[key]
    path.reverse()
    print("path", path)
    assert order == list("ABCD") and path == list("ABD")

    seen = set()
    depth_first = []

    def visit(node):
        if node in seen:
            return
        seen.add(node)
        depth_first.append(node)
        for child in edges[node]:
            visit(child)

    visit("A")
    print("depth", depth_first)
    assert depth_first == list("ABDC")


if __name__ == "__main__":
    commands = {"cost": cost, "linear": linear, "hashing": hashing,
                "trees": trees, "sort": sort, "graph": graph}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit("python3 trace.py " + " | ".join(commands))
    commands[sys.argv[1]]()
