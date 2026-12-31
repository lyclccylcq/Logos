"""A hash index + doubly linked list, a heap and a monotone deque."""
from collections import deque
from heapq import heappop, heappush, heapreplace


class Entry:
    def __init__(self, key, value):
        self.key, self.value = key, value
        self.prev = self.next = None


class Recent:
    """A fixed-capacity LRU. A missing key returns a caller-provided default."""
    def __init__(self, capacity):
        if capacity < 0:
            raise ValueError("negative capacity")
        self.capacity = capacity
        self.items = {}
        self.left, self.right = Entry(None, None), Entry(None, None)
        self.left.next = self.right
        self.right.prev = self.left

    def unlink(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev

    def newest(self, node):
        tail = self.right.prev
        node.prev, node.next = tail, self.right
        tail.next = self.right.prev = node

    def get(self, key, default=None):
        if key not in self.items:
            return default
        node = self.items[key]
        self.unlink(node)
        self.newest(node)
        return node.value

    def put(self, key, value):
        if key in self.items:
            node = self.items[key]
            self.unlink(node)
            node.value = value
        else:
            node = Entry(key, value)
            self.items[key] = node
        self.newest(node)
        if len(self.items) > self.capacity:
            old = self.left.next
            self.unlink(old)
            del self.items[old.key]

    def keys(self):
        # Only for checking the order. Walking the entire list is linear.
        result = []
        node = self.left.next
        while node is not self.right:
            result.append(node.key)
            node = node.next
        return result


def largest(values, k):
    if k < 0:
        raise ValueError("negative k")
    if k == 0:
        return []
    heap = []
    for value in values:
        if len(heap) < k:
            heappush(heap, value)
        elif value > heap[0]:
            heapreplace(heap, value)
    return sorted(heap, reverse=True)


class Link:
    def __init__(self, value, tail=None):
        self.value, self.tail = value, tail


def linked(values):
    head = None
    for v in reversed(values):
        head = Link(v, head)
    return head


def merge_heads(heads):
    # Inputs are ascending, finite, acyclic, with no shared nodes.
    heap = []
    for i, head in enumerate(heads):
        if head is not None:
            heappush(heap, (head.value, i, head))
    dummy = last = Link(0)
    while heap:
        value, i, node = heappop(heap)
        # At most one live heap entry from each input. i resolves equal keys.
        if node.tail is not None:
            heappush(heap, (node.tail.value, i, node.tail))
        last.tail = node
        last = node
    last.tail = None
    return dummy.tail


def unpack(head):
    data = []
    while head is not None:
        data.append(head.value)
        head = head.tail
    return data


def maxima(values, width):
    if width < 1:
        raise ValueError("a window needs a positive width")
    candidates, result = deque(), []
    for i, value in enumerate(values):
        while candidates and candidates[0] <= i - width:
            candidates.popleft()
        while candidates and values[candidates[-1]] <= value:
            candidates.pop()
        candidates.append(i)
        if i + 1 >= width:
            result.append(values[candidates[0]])
    return result


if __name__ == "__main__":
    cache = Recent(2)
    cache.put("A", 1)
    cache.put("B", 2)
    print(cache.keys(), "read A", cache.get("A"), cache.keys())
    cache.put("C", 3)
    print("left", cache.keys(), "B", cache.get("B"))
    print("top", largest([4, 1, 7, 7, 2], 3))
    print("merge", unpack(merge_heads([linked([1, 4]), None, linked([1, 2, 9])])))
    print("window", maxima([4, 2, 2, 3, 1], 3))
