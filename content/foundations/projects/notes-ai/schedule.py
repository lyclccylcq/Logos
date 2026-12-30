from math import cos, pi, sqrt

# Eight planned optimizer updates, including two warmup steps.
rates = []
for step in range(1, 9):
    if step <= 2:
        rate = 0.1 * step / 2
    else:
        phase = (step - 2) / 6
        rate = 0.1 * (1 + cos(pi * phase)) / 2
    rates.append(round(rate, 4))
print("rates", rates)
gradient = [3.0, 4.0]
norm = sqrt(sum(x * x for x in gradient))
scale = min(1.0, 2.0 / norm) if norm else 1.0
print("clipped", [round(x * scale, 3) for x in gradient])
print("small", 0.5 ** 10, "large", 2 ** 10)
