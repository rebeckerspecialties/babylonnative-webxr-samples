"""Identify the exact tracked inputs of the public Android release."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys


def git(root, *args):
    return subprocess.check_output(["git", "-C", root, *args], text=True).strip()


def revision(root):
    changes = git(root, "status", "--porcelain", "--untracked-files=normal", "--ignore-submodules=all")
    if changes:
        raise ValueError(f"Dirty release inputs: {root}\n{changes}")
    return git(root, "rev-parse", "HEAD")


def pinned(root, name):
    path = root / "third_party" / name
    record = git(root, "ls-tree", "HEAD", "--", f"third_party/{name}").split()
    if len(record) != 4 or record[:2] != ["160000", "commit"] or git(path, "rev-parse", "--show-toplevel") != str(path.resolve()):
        raise ValueError(f"Missing pinned submodule: {name}")
    if revision(path) != record[2]:
        raise ValueError(f"Wrong {name} checkout; expected {record[2]}")
    return record[2]


def manifest(root, launcher):
    return {"samples": revision(root), "runtime": pinned(root, "BabylonNative"),
            "upstream": pinned(root, "webxr-samples"),
            "launcherSha256": hashlib.sha256(launcher).hexdigest()}


if __name__ == "__main__":
    target = Path(sys.argv[2])
    root = Path(__file__).resolve().parent.parent
    data = manifest(root, Path(sys.argv[1]).read_bytes())
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data, sort_keys=True) + "\n")
