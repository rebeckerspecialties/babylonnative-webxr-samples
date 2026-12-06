"""Identify the exact tracked inputs of the public Android release."""
import hashlib
import json
import os
from pathlib import Path
import re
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


def manifest(root, launcher, engine_revision=None):
    data = {"samples": revision(root), "runtime": pinned(root, "BabylonNative"),
            "upstream": pinned(root, "webxr-samples"),
            "launcherSha256": hashlib.sha256(launcher).hexdigest()}
    if engine_revision:
        data["babylonjs"] = engine_revision
    return data


def launcher_revision(receipt, expected):
    actual = json.loads(receipt)["revision"]
    if actual != expected:
        raise ValueError("Launcher Babylon.js revision does not match the requested build")
    if actual is not None and not re.fullmatch("[a-f0-9]{40}", actual):
        raise ValueError("Launcher Babylon.js revision must be a full commit")
    return actual


if __name__ == "__main__":
    target = Path(sys.argv[2])
    root = Path(__file__).resolve().parent.parent
    launcher = Path(sys.argv[1])
    engine_revision = launcher_revision(launcher.with_name("babylonjs-source.json").read_bytes(),
                                        os.getenv("WEBXR_BABYLON_REVISION"))
    data = manifest(root, launcher.read_bytes(), engine_revision)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data, sort_keys=True) + "\n")
