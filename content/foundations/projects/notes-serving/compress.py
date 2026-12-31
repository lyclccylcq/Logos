from math import log


def quantize(x, step, low=-8, high=7):
    code = min(high, max(low, round(x / step)))
    restored = step * code
    return code, restored, round(abs(x - restored), 3)


def loss(teacher, student):
    return round(sum(-p * log(q) for p, q in zip(teacher, student, strict=True)), 4)


for step in (0.25, 0.5):
    for x in (0.62, 3):
        print("quantize", step, x, quantize(x, step))
teacher = [0.7, 0.2, 0.1]
for student in ([0.7, 0.2, 0.1], [0.7, 0.1, 0.2]):
    print("hard", loss([1, 0, 0], student), "soft", loss(teacher, student))
