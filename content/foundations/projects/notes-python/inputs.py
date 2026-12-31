"""Start here. Only Python itself is needed."""


def twice(n: int) -> int:
    return n * 2


def parse_count(text: str) -> int | None:
    try:
        return int(text)
    except ValueError:
        return None


answer = twice(3)
print(answer + 1)
print(parse_count("12"), parse_count("x"))

for entry in ["3", "0", "x"]:
    count = parse_count(entry)
    if count is None:
        print(entry, "invalid")
    else:
        print(entry, twice(count))
