"""Layer traversal, grid connectivity, sequences and two sorting algorithms."""
from collections import deque
from dataclasses import dataclass


@dataclass
class Tree:
    value: int
    left: "Tree | None" = None
    right: "Tree | None" = None


def layers(root):
    queue = deque([root]) if root is not None else deque()
    result = []
    while queue:
        layer = []
        for _ in range(len(queue)):  # remember the length before adding children
            node = queue.popleft()
            layer.append(node.value)
            for child in (node.left, node.right):
                if child is not None:
                    queue.append(child)
        result.append(layer)
    return result


def regions(rows):
    if not rows:
        return 0
    h, w = len(rows), len(rows[0])
    if any(len(row) != w or any(c not in "01" for c in row) for row in rows):
        raise ValueError("expected a rectangular grid of 0 and 1")
    seen = set()
    count = 0
    for r in range(h):
        for c in range(w):
            if (r, c) in seen or rows[r][c] != "1":
                continue
            count += 1
            stack = [(r, c)]
            seen.add((r, c))
            while stack:
                y, x = stack.pop()
                for a, b in [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]:
                    if (0 <= a < h and 0 <= b < w and rows[a][b] == "1"
                            and (a, b) not in seen):
                        seen.add((a, b))
                        stack.append((a, b))
    return count


def lcs(a, b):
    table = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i, x in enumerate(a, 1):
        for j, y in enumerate(b, 1):
            if x == y:
                table[i][j] = 1 + table[i - 1][j - 1]
            else:
                table[i][j] = max(table[i - 1][j], table[i][j - 1])
    return table[-1][-1]


def quick(values):
    # Small inputs for tracing the three partitions. Allocates fresh lists.
    if len(values) < 2:
        return list(values)
    pivot = values[len(values) // 2]
    smaller, equal, larger = [], [], []
    for v in values:
        if v < pivot:
            smaller.append(v)
        elif v > pivot:
            larger.append(v)
        else:
            equal.append(v)
    return quick(smaller) + equal + quick(larger)


def merge_sort(values):
    if len(values) < 2:
        return list(values)
    mid = len(values) // 2
    a, b = merge_sort(values[:mid]), merge_sort(values[mid:])
    i, j, result = 0, 0, []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            result.append(a[i])
            i += 1
        else:
            result.append(b[j])
            j += 1
    return result + a[i:] + b[j:]


if __name__ == "__main__":
    print("layers", layers(Tree(4, Tree(2, None, Tree(3)), Tree(7))))
    print("islands", regions(["110", "010", "001"]))
    print("length", lcs("ABC", "AC"))
    values = [4, 2, 4, 1]
    print("quick", quick(values), "merge", merge_sort(values))
