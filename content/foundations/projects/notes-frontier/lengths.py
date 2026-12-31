"""Count visible pairs in dense causal attention. No GPU communication."""

positions = list(range(8))
for groups in [(positions[:4], positions[4:]), (positions[::2], positions[1::2])]:
    loads = [sum(p + 1 for p in group) for group in groups]
    print("groups", groups, "work", loads, "total", sum(loads))

for pos in (0, 2, 6, 7):
    print("position", pos, "half scale", pos / 2, "match ends", round(3 * pos / 7, 3))
assert 7 / 2 > 3 and 7 * (3 / 7) == 3
print("full score cells", 4 * 4, 8 * 8)
print("causal pairs", 4 * 5 // 2, 8 * 9 // 2)
