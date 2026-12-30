from lab import practice


with practice() as r:
    git = r.git
    r.write("note.txt", "B")
    git("add", "note.txt")
    r.write("note.txt", "C")
    print("status", git("status", "--short"))
    values = git("show", "HEAD:note.txt"), git("show", ":note.txt"), r.body()
    print("HEAD, index, file", *values)
    assert values == ("A", "B", "C")
    assert git("status", "--short") == "MM note.txt"

    git("restore", "--staged", "--", "note.txt")
    assert git("show", ":note.txt") == "A" and r.body() == "C"
    r.write("new.txt", "untracked")
    git("add", "-u")
    print("update only", git("diff", "--cached", "--name-only"))
    assert git("diff", "--cached", "--name-only") == "note.txt"
    assert "?? new.txt" in git("status", "--short")
    git("commit", "-C", "HEAD")
    assert git("show", "HEAD:note.txt") == "C"
    assert git("log", "--pretty=%s", "-2").splitlines() == ["start", "start"]

    r.write(".gitignore", "*.txt")
    print("ignored", git("check-ignore", "note.txt", "new.txt"))
    assert git("check-ignore", "note.txt", "new.txt") == "new.txt"
    assert git("ls-files", "--", "*.txt") == "note.txt"
    git("mv", "note.txt", "saved.txt")
    git("add", ".gitignore")
    git("commit", "-m", "rename the note")
    git("rm", "--cached", "saved.txt")
    print("removed from index, still on disk", (r.path / "saved.txt").exists())
    assert (r.path / "saved.txt").exists()
    assert git("ls-files", "saved.txt") == ""
