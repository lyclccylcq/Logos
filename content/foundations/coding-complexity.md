# 二分查找与时间复杂度

## 基本原理

时间复杂度描述输入规模增大时计算量的增长趋势。二分查找利用有序性，每次检查区间中点，排除不可能包含目标的一半。先约定输入按升序排列，返回任意一个匹配下标，找不到时返回 `-1`。这里使用两端都包含的闭区间。

## 初始化和更新边界

```python
def binary_search(values, target):
    """values 必须按升序排列，找到时返回某个匹配索引。"""
    left, right = 0, len(values) - 1
    while left <= right:
        middle = left + (right - left) // 2
        if values[middle] == target:
            return middle
        if values[middle] < target:
            left = middle + 1
        else:
            right = middle - 1
    return -1
```

`binary_search([2, 4, 6, 8], 6)` 返回 2。第一次中点下标是 1，值 4 偏小，下一次只查下标 2 到 3。更新时跳过已检查的中点，保证区间缩小。只剩一个元素时 `left == right`，仍需检查。

## 边界与复杂度

空数组初始右端为 −1，直接返回 −1。出现重复值时，普通写法不保证最左位置。若要找第一次出现的位置，命中后记录下标并继续查左半边，循环结束后返回记录的结果。

长度为 n 的数组最多经过对数级的折半就能结束，最坏时间复杂度为 `O(log n)`，迭代写法额外空间为 `O(1)`。逐个扫描最坏要比较 n 次，但不要求数组有序。

## 延伸核对

[Python bisect：排序序列查找](https://docs.python.org/3/library/bisect.html)
