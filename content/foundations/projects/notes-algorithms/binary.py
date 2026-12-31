def first(values, target):
    """Return the first matching position in an ascending list, else -1."""
    lo, hi, result = 0, len(values) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if values[mid] < target:
            lo = mid + 1
        else:
            if values[mid] == target:
                result = mid
            hi = mid - 1
    return result


if __name__ == "__main__":
    for values, goal in [([2, 4, 4, 4, 8], 4), ([2], 2), ([], 0), ([2, 4], 3)]:
        print(values, goal, first(values, goal))
