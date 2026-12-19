"""Stage and check an application release before switching the current link."""

import os
from pathlib import Path
import shutil
import subprocess


def stage_release(source, release, node):
    shutil.copytree(source, release)
    for directory, _, files in os.walk(release):
        Path(directory).chmod(0o755)
        for name in files:
            (Path(directory) / name).chmod(0o644)

    # Use the service identity, without the production environment or database.
    # A syntax check alone misses imports and files absent from the upload.
    for args in (["--check", "server/index.mjs"], ["scripts/check-runtime.mjs"]):
        check = subprocess.run(
            [str(node), *args],
            cwd=release,
            user="logos",
            group="logos",
            extra_groups=[],
            env={"PATH": os.defpath, "NODE_ENV": "production"},
            capture_output=True,
            timeout=45,
        )
        if check.returncode:
            raise RuntimeError(
                f"Release check failed at {args[-1]}. Verify the build and production dependencies."
            )
