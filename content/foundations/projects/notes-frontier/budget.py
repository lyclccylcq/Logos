"""Artificial acceptance results and token counts. No actual model ran."""
# A one means the candidate passed an independent check. Last item is selected index.
items = [("1000", 0), ("0101", 1), ("1100", 1), ("1111", 2), ("0010", 2),
         ("0100", 1), ("1001", 3), ("0010", 0), ("0000", 0), ("0000", 1)]
present = sum("1" in flags for flags, index in items)
passed = sum(flags[index] == "1" for flags, index in items)
missed = [i for i, (flags, k) in enumerate(items, 1) if "1" in flags and flags[k] == "0"]
single = sum(flags[0] == "1" for flags, index in items)
print("single", single, "covered", present, "selected", passed, "missed", missed)
print("tokens", sum(len(flags) * 100 for flags, index in items))
for name, success, units, slow_ms in [("short", single, 10, 300), ("wide", passed, 42, 800)]:
    print(name, "cost per success", round(units / success, 2), "within 500 ms", slow_ms <= 500)
