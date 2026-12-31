"""Practice BPE. Spaces separate words, and no symbol may span a boundary."""
from collections import Counter


def apply(parts, rule):
    output = []
    i = 0
    while i < len(parts):
        if i + 1 < len(parts) and (parts[i], parts[i+1]) == rule:
            output.append(parts[i] + parts[i+1])
            i += 2
        else:
            output.append(parts[i])
            i += 1
    return output


def train(text, rounds):
    words = [list(word) for word in text.split()]
    alphabet = set(ch for word in words for ch in word)
    merges = []
    for step in range(rounds):
        counts = Counter(pair for word in words for pair in zip(word, word[1:]))
        if not counts:
            break
        pair = min(counts, key=lambda p: (-counts[p], p))
        words = [apply(word, pair) for word in words]
        merges.append(pair)
    return alphabet, merges


def encode(text, alphabet, merges):
    answer = []
    for word in text.split():
        if not set(word) <= alphabet:
            raise ValueError("unknown input character")
        parts = list(word)
        for rule in merges:
            parts = apply(parts, rule)
        answer.append(parts)
    return answer


if __name__ == "__main__":
    alphabet, merges = train("aba aba ab", 2)
    print("learn", merges)
    print("encode", encode("abab aba", alphabet, merges))
    rules = [("b", "c"), ("a", "b")]
    print("rank", encode("abc ab c", set("abc"), rules))
    print("overlap", apply(list("aaa"), ("a", "a")))
