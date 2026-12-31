"""Check a fictional label by region and unit. This is not an OCR engine."""
# The first row is the confirmed transcription. None means unreadable.
source = {"A1": ("12", "mm"), "B1": ("18", "cm"), "B2": (None, "mm")}


def check(region, text, unit):
    if region not in source:
        return "无出处"
    actual, original_unit = source[region]
    if actual is None:
        return "人工核对" if text is None else "无依据"
    if text != actual:
        return "读数错误"
    if unit != original_unit:
        return "单位不符"
    return "相符"


if __name__ == "__main__":
    for item in [("A1", "12", "mm"), ("A1", "18", "mm"), ("B1", "18", "mm"),
                 ("B2", "12", "mm"), ("B2", None, "mm"), ("C3", "12", "mm")]:
        print(*item, check(*item))
