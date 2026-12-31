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


# Follow all four starter lessons in order, in a fresh sandbox.
with practice() as r:
    git = r.git
    r.write("note.txt", "B")
    git("add", "note.txt")
    r.write("note.txt", "C")
    assert git("status", "--short") == "MM note.txt"
    assert (git("show", "HEAD:note.txt"), git("show", ":note.txt"), r.body()) == ("A", "B", "C")
    git("add", "note.txt")
    assert "+C" in git("diff", "--cached", "--", "note.txt").splitlines()
    git("commit", "-m", "记录最终的 C")
    start = git("rev-parse", "HEAD")
    assert git("branch", "--show-current") == "main"
    assert git("show", "HEAD:note.txt") == "C" and not git("status", "--short")
    git("clone", "--bare", ".", "../study-remote.git")
    git("remote", "add", "origin", "../study-remote.git")
    git("fetch", "origin")
    assert "origin/main" in git("branch", "--remotes")
    git("switch", "-c", "feature/notes", "origin/main")
    end = r.save("todo.txt", "复习", "增加复习项")
    git("switch", "main")
    assert not (r.path / "todo.txt").exists()
    git("merge", "--ff-only", "feature/notes")
    assert git("show", "HEAD:todo.txt") == "复习"
    assert git("rev-parse", "HEAD") == end != start
    assert git("rev-parse", "origin/main") == start
    print("handoff C, feature/notes -> main, origin/main unchanged")
    r.write("note.txt", "D")
    git("add", "note.txt")
    assert "+D" in git("diff", "--cached", "--", "note.txt").splitlines()
    assert not git("diff", "--", "note.txt")
    git("restore", "--staged", "--", "note.txt")
    assert not git("diff", "--cached", "--", "note.txt")
    assert "+D" in git("diff", "--", "note.txt").splitlines()
    values = git("show", "HEAD:note.txt"), git("show", ":note.txt"), r.body()
    print("after unstage", *values)
    assert values == ("C", "C", "D")
