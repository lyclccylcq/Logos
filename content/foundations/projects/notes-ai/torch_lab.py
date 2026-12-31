import torch
from torch import nn

torch.set_num_threads(1)
torch.manual_seed(7)
# The embedding table maps each input ID directly to three scores.
model = nn.Embedding(num_embeddings=3, embedding_dim=3)
nn.init.zeros_(model.weight)
optimizer = torch.optim.SGD(model.parameters(), lr=1.0)
loss_fn = nn.CrossEntropyLoss()
x, y = torch.tensor([0, 1]), torch.tensor([1, 2])
unseen_x, unseen_y = torch.tensor([2]), torch.tensor([0])

for step in range(11):
    if step in (0, 1, 10):
        model.eval()
        with torch.no_grad():
            print(step, "train", round(loss_fn(model(x), y).item(), 4),
                  "unseen", round(loss_fn(model(unseen_x), unseen_y).item(), 4),
                  "A", [round(v, 4) for v in model.weight[0].tolist()])
    if step == 10:
        break
    model.train()
    optimizer.zero_grad()
    prediction = model(x)
    loss = loss_fn(prediction, y)
    loss.backward()
    if step == 0:
        print("gradient", [round(v, 4) for v in model.weight.grad[0].tolist()])
        assert torch.count_nonzero(model.weight).item() == 0
    optimizer.step()

assert loss_fn(model(x), y).item() < 0.3
assert torch.count_nonzero(model.weight[2]).item() == 0
