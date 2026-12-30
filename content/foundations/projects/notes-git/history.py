"""Follow HEAD, then locate the first change that crosses a test boundary."""
from io import BytesIO
from zipfile import ZipFile
from lab import practice


with practice() as r:
    git = r.git
    start = git("rev-parse", "HEAD")
    git("tag", "v1")
    git("switch", "-c", "more")
    r.save("note.txt", "B", "new text")
    r.save("todo.txt", "review", "new task")
    git("switch", "main")
    git("merge", "--squash", "more")
    assert git("rev-parse", "HEAD") == start
    print("squash left HEAD at v1", git("diff", "--cached", "--name-only").splitlines())
    git("commit", "-m", "both changes")
    parents = git("show", "-s", "--format=%P", "HEAD").split()
    print("after commit", len(parents), "parent, body", r.body())
    assert parents == [start] and r.body() == "B"
    archive = git("archive", "-v", "--format=zip", "v1", data=True)
    with ZipFile(BytesIO(archive)) as package:
        assert package.namelist() == ["note.txt"]
        print("v1 archive", package.read("note.txt").strip().decode())
        assert package.read("note.txt") == b"A\n"
    git("switch", "--detach", "v1")
    print("detached", git("branch", "--show-current") == "", r.body())
    assert git("branch", "--show-current") == "" and r.body() == "A"
    git("switch", "main")
    git("revert", "--no-edit", "HEAD")
    assert r.body() == "A" and git("rev-list", "--count", "HEAD") == "3"
    print("revert", r.body(), "history", git("rev-list", "--count", "HEAD"))


with practice() as r:
    git = r.git
    good = r.save("note.txt", "0", "number 0")
    for i in range(1, 9):
        current = r.save("note.txt", str(i), f"number {i}")
        if i == 5:
            first_bad = current
    git("bisect", "start", "HEAD", good)
    for _ in range(10):
        value = int(r.body())
        print("checking", value)
        result = git("bisect", "bad" if value >= 5 else "good")
        if "is the first bad commit" in result:
            assert first_bad in result
            break
    else:
        raise AssertionError("No boundary found")
    print("first failing value", git("show", first_bad + ":note.txt"))
    git("bisect", "reset")
    assert git("branch", "--show-current") == "main" and r.body() == "8"
