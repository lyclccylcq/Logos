"""Build the private PlantUML image cache without contacting a rendering service."""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import hashlib
import os
import re
import subprocess

JAR_SHA256 = "4a01ea09b317180fb8e7eef712dfdca725409d2ee1919e4b5adfe9d8362b6fe5"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("repo", type=Path)
    parser.add_argument("jar", type=Path)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.jar.read_bytes()).hexdigest() != JAR_SHA256:
        raise ValueError("Expected PlantUML 1.2025.10 from Maven Central")
    os.umask(0o077)
    args.cache.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temp:
        root = Path(temp)
        sources = {}
        for path in sorted((args.repo / "docs/56-AI大模型面试详解").rglob("*.md")):
            blocks = re.findall(r"^`{3}plantuml[^\n]*\n([\s\S]+?)^`{3}[ \t]*$", path.read_text(), re.M)
            for block in blocks:
                if re.search(r"^\s*!|<img:|<image:|%load", block, re.M | re.I):
                    raise ValueError("External content in " + path.name)
                name = hashlib.sha256(block.encode()).hexdigest()
                sources[name] = path.name
                # Force in-process layout and discard any author-supplied output name.
                normalized = re.sub(r"^@startuml[^\n]*", "@startuml\n!pragma layout smetana", block.strip())
                # Map the author's suffix colours to PlantUML's activity notation.
                normalized = re.sub(r"^([ \t]*)(:[^;]+;)[ \t]*<<(#\w+)>>", r"\1\3\2", normalized, flags=re.M)
                if name.startswith("3275a88b83fe"):
                    normalized = re.sub(r'^partition "(.+)" \{', lambda m: 'partition "' +
                                        re.sub(r"<[^>]+>", "", m[1]).strip() + '" {', normalized, flags=re.M)
                    normalized = re.sub(r"note right: (.*)", r"note right\n\1\nend note", normalized)
                (root / (name + ".puml")).write_text(normalized + "\n")
        if len(sources) != 167:
            raise ValueError("Unexpected diagram count: " + str(len(sources)))
        result = subprocess.run(
            ["java", "-Xmx512m", "-Djava.awt.headless=true", "-DPLANTUML_SECURITY_PROFILE=SANDBOX",
             "-jar", str(args.jar.resolve()), "-charset", "UTF-8", "-nometadata", "-stdrpt:1",
             "-tpng", "-nbthread", "3", "."],
            cwd=root, capture_output=True, text=True, timeout=240)
        if result.returncode:
            print(result.stderr[-700:])
            raise RuntimeError("Rendering failed")
        for name in sources:
            raw = (root / (name + ".png")).read_bytes()
            if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError(sources[name])
            (args.cache / (name + ".png")).write_bytes(raw)
        print("PlantUML images", len(sources))


if __name__ == "__main__":
    main()
