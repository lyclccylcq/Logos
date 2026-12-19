import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("a staged release must pass runtime checks as the service user before switching versions", () => {
  // No sudo, system users, active releases or live service files are used.
  const result = spawnSync(
    "python3",
    [
      "-B",
      "-c",
      `
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch
from subprocess import CompletedProcess

sys.path.insert(0, "deploy/evolve")
from release import stage_release

with TemporaryDirectory() as directory:
    root = Path(directory)
    source = root / "upload"
    source.mkdir(mode=0o700)
    (source / "package.json").write_text("{}")
    release = root / "new"
    with patch("release.subprocess.run") as run:
        run.side_effect = [CompletedProcess([], 0), CompletedProcess([], 1)]
        try:
            stage_release(source, release, "/node")
        except RuntimeError as error:
            assert "check-runtime.mjs" in str(error)
        else:
            raise AssertionError("accepted a broken release")
        assert run.call_count == 2
        for call in run.call_args_list:
            assert call.kwargs["user"] == call.kwargs["group"] == "logos"
            assert call.kwargs["cwd"] == release
            assert "LOGOS_DB_PATH" not in call.kwargs["env"]
        assert (release.stat().st_mode & 0o777) == 0o755
        assert ((release / "package.json").stat().st_mode & 0o777) == 0o644
        run.side_effect = [CompletedProcess([], 0), CompletedProcess([], 0)]
        stage_release(source, root / "working", "/node")
`,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
});
