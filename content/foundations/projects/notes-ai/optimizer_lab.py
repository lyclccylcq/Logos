import torch


def once(kind):
    value = torch.nn.Parameter(torch.tensor([2.0]))
    optimizer = kind([value], lr=0.1, weight_decay=0.1)
    optimizer.zero_grad()
    loss = value.sum() * 0
    loss.backward()  # A real zero gradient tensor, not an absent gradient.
    assert value.grad.item() == 0
    optimizer.step()
    return round(value.item(), 4)


print("Adam", once(torch.optim.Adam))
print("AdamW", once(torch.optim.AdamW))
assert once(torch.optim.Adam) == 1.9
assert once(torch.optim.AdamW) == 1.98
