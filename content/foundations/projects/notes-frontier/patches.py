"""Hand-written grayscale samples and a fixed projection. Not a vision model."""
image = [[1, 0, 2, 2],
         [0, 1, 2, 2],
         [3, 0, 4, 4],
         [0, 3, 4, 4]]


def encode(rows):
    h, w = len(rows), len(rows[0])
    if h % 2 or w % 2 or any(len(row) != w for row in rows):
        raise ValueError("expected complete 2x2 patches")
    patches = []
    for top in range(0, h, 2):
        for left in range(0, w, 2):
            patch = [rows[y][x] for y in (top, top + 1) for x in (left, left + 1)]
            patches.append(patch)
    return patches


def project(patch):
    # [a,b,c,d] times a fixed 4-by-2 matrix.
    a, b, c, d = patch
    return [a + d, b + c]


if __name__ == "__main__":
    patches = encode(image)
    features = [project(p) for p in patches]
    text_vectors = [[1, 0], [0, 1], [1, 1]]
    print("raw", patches)
    print("features", features)
    print("joined", len(features + text_vectors), "by", len(features[0]))
    print("cropped", [project(p) for p in encode(image[:2])])
