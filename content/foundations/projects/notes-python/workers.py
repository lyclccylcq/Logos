"""Compare a serial calculation with two processes reading in small batches."""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory


def read_numbers(path):
    return [int(item) for item in path.read_text(encoding="utf-8").split()]


def sum_squares(numbers):
    return sum(n * n for n in numbers)


def process_batch(paths):
    with ThreadPoolExecutor(max_workers=2) as readers:
        lists = list(readers.map(read_numbers, paths))
    return sum(sum_squares(numbers) for numbers in lists)


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        files = []
        for i, text in enumerate(("1 2", "3", "4 5", "6")):
            path = Path(folder) / f"row{i}.txt"
            path.write_text(text, encoding="utf-8")
            files.append(path)
        expected = sum(sum_squares(read_numbers(p)) for p in files)
        batches = [files[:2], files[2:]]
        with ProcessPoolExecutor(max_workers=2) as workers:
            results = list(workers.map(process_batch, batches))
        print("serial", expected)
        print("batches", results, "total", sum(results))
        assert results == [14, 77] and sum(results) == expected
