from lab import practice, Repo


with practice() as r:
    git = r.git
    # The "remote" is another directory. Both clones stay in this temporary tree.
    git("clone", "--bare", ".", "../desk.git")
    git("remote", "add", "origin", "../desk.git")
    git("fetch", "origin")
    peer = Repo(r.path.parent / "second", r.env)
    peer.git("clone", "../desk.git", ".")
    peer.save("note.txt", "B", "second writes B")
    peer.git("push", "origin", "main")
    print("before fetch", git("show", "origin/main:note.txt"), r.body())
    assert git("show", "origin/main:note.txt") == "A"
    git("fetch", "origin")
    print("after fetch", git("show", "origin/main:note.txt"), r.body())
    assert git("show", "origin/main:note.txt") == "B" and r.body() == "A"

    r.save("note.txt", "C", "first writes C")
    git("merge", "--ff-only", "origin/main", failure=True)
    git("merge", "--no-edit", "origin/main", failure=True)
    print("conflict", git("status", "--short"))
    assert git("status", "--short") == "UU note.txt"
    stages = [git("show", f":{i}:note.txt") for i in [1, 2, 3]]
    print("base, here, incoming", *stages)
    assert stages == ["A", "C", "B"]
    r.save("note.txt", "B+C", "agree to keep both")
    parents = git("show", "-s", "--format=%P", "HEAD").split()
    print("parents", len(parents), "resolved", r.body())
    assert len(parents) == 2
    git("push", "origin", "main")
    peer.git("pull", "--ff-only", "origin", "main")
    assert peer.body() == "B+C"
    print("second sees", peer.body())

    # Forget one local reference. The separately stored branch remains.
    git("branch", "-r", "-d", "origin/main")
    assert "origin/main" not in git("branch", "-r")
    assert "refs/heads/main" in git("ls-remote", "--heads", "origin", "main")
    git("fetch", "origin")
    print("back after fetch", git("show", "origin/main:note.txt"))
