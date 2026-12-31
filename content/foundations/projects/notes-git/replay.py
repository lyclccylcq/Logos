from lab import practice


with practice() as r:
    git = r.git
    r.write("note.txt", "draft")
    r.write("loose.txt", "new")
    git("stash", "push", "-m", "tracked only")
    print("after stash", r.body(), git("status", "--short"))
    assert r.body() == "A" and git("status", "--short") == "?? loose.txt"
    git("stash", "apply")
    assert r.body() == "draft" and len(git("stash", "list").splitlines()) == 1
    print("after apply", r.body(), "entries", len(git("stash", "list").splitlines()))

with practice() as r:
    git = r.git
    git("switch", "-c", "feature")
    original = r.save("todo.txt", "review", "small task")
    git("branch", "before", original)
    git("switch", "main")
    base = r.save("note.txt", "B", "different file")
    git("switch", "feature")
    git("rebase", "main")
    replayed = git("rev-parse", "HEAD")
    print("rebase changed id", original != replayed)
    assert replayed != original and git("rev-parse", "HEAD^") == base
    assert git("rev-parse", "before") == original
    git("switch", "-c", "pick", "main")
    git("cherry-pick", original)
    print("same tree after pick", not git("diff", "--name-only", "feature", "pick"))
    assert git("diff", "--name-only", "feature", "pick") == ""
    assert git("rev-parse", "HEAD^") == base
    # Both copies may even have the same ID if all metadata also matches.
    print("original still on before", git("show", "before:note.txt"))
