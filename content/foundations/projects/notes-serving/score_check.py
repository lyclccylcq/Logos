"""Optional CPU cross-check of search.adjust. No model, data or access token."""
import os
from itertools import product

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

import torch
import transformers
from transformers.generation.logits_process import RepetitionPenaltyLogitsProcessor
from search import adjust

print("versions", torch.__version__, transformers.__version__)
histories = [[0, 0, 1], [1, 1, 0], [0, 1, 2], [2, 2, 2], [1, 1, 1], [2, 1, 2]]
checked = 0
for penalty in (0.5, 1.0, 1.2, 2.0, 4.0):
    processor = RepetitionPenaltyLogitsProcessor(penalty)
    for row in product((-2.0, 0.0, 2.0, 3.0), repeat=3):
        scores = torch.tensor([row] * len(histories), dtype=torch.float64)
        library = processor(torch.tensor(histories), scores)
        exercise = [adjust(row, history, penalty) for history in histories]
        torch.testing.assert_close(library, torch.tensor(exercise, dtype=torch.float64),
                                   rtol=1e-14, atol=1e-14)
        checked += len(histories)
print("checked", checked)
