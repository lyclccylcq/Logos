from tokenizers import Tokenizer, models, trainers

# Build two vocabularies locally. No external model or vocabulary.
for size in (7, 8):
    encoder = Tokenizer(models.BPE(unk_token="[UNK]"))
    trainer = trainers.BpeTrainer(vocab_size=size, special_tokens=["[UNK]"], show_progress=False)
    encoder.train_from_iterator(["low", "low", "lower", "log"], trainer=trainer)
    reading = encoder.encode("lowlog")
    print("vocab", encoder.get_vocab_size(), "pieces", reading.tokens, "ids", reading.ids)
    assert "".join(reading.tokens) == "lowlog"
    print("unseen", encoder.encode("low?").tokens)
