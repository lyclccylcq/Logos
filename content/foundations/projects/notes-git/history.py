"""Follow HEAD, then locate the first change that crosses a test boundary."""
from argparse import ArgumentParser
from io import BytesIO
from zipfile import ZipFile
from lab import practice


parser = ArgumentParser(description=__doc__)
parser.add_argument("--show", action="store_true", help="print Git commands")
parser.add_argument("--first-bad", type=int, choices=range(1, 9), default=5)
threshold = parser.parse_args().first_bad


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
    versions = [r.save("note.txt", str(i), f"number {i}") for i in range(9)]
    good, bad = versions[0], versions[-1]
    git("bisect", "start", bad, good)
    # This lab has just one linear history. When the known bad commit's
    # parent is the known good one, no untested commit is left between them.
    # Do not parse translated or version-specific bisect messages.
    while git("rev-parse", bad + "^") != good:
        current = git("rev-parse", "HEAD")
        assert current not in (good, bad), "Expected an intermediate version"
        value = int(r.body())
        print("checking", value)
        if value >= threshold:
            git("bisect", "bad")
            bad = current
        else:
            git("bisect", "good")
            good = current
    assert bad == versions[threshold] and good == versions[threshold - 1]
    print("last passing value", git("show", good + ":note.txt"))
    print("first failing value", git("show", bad + ":note.txt"))
    git("bisect", "reset")
    assert git("branch", "--show-current") == "main" and r.body() == "8"
