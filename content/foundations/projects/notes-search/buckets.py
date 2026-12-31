"""Faiss CPU on four invented points. No text embedding model is involved."""
import faiss
import numpy as np

faiss.omp_set_num_threads(1)
points = np.array([[-0.1, 3], [0.2, 0], [-2, 0], [3, 0]], dtype="float32")
query = np.array([[-0.2, 0]], dtype="float32")
labels = "ABCD"


def closest(tag, index):
    # Faiss returns squared Euclidean distance for these two indexes.
    distances, ids = index.search(query, 1)
    pos = int(ids[0, 0])
    assert 0 <= pos < len(labels)
    result = (labels[pos], round(float(distances[0, 0]), 2))
    print(tag, *result)
    return result


exact = faiss.IndexFlatL2(2)
exact.add(points)
baseline = closest("all", exact)
assert baseline == ("B", 0.16)

# Fix the centers so we can check every comparison by hand.
centers = faiss.IndexFlatL2(2)
centers.add(np.array([[-3, 0], [3, 0]], dtype="float32"))
buckets = faiss.IndexIVFFlat(centers, 2, 2, faiss.METRIC_L2)
assert buckets.is_trained
buckets.add(points)
assert list(centers.search(points, 1)[1][:, 0]) == [0, 1, 0, 1]

buckets.nprobe = 1
one = closest("one bucket", buckets)
buckets.nprobe = 2
both = closest("both buckets", buckets)
assert one == ("C", 3.24) and both == baseline
