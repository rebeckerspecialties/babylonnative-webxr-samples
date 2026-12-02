from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from release_inputs import git, manifest


class ReleaseInputs(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        def init(path):
            path.mkdir(parents=True, exist_ok=True)
            git(path, "init", "-q")
            git(path, "config", "user.name", "Fixture")
            git(path, "config", "user.email", "fixture@example.invalid")
            git(path, "commit", "--allow-empty", "-qm", "fixture")
        init(self.root)
        for name in ("BabylonNative", "webxr-samples"):
            path = self.root / "third_party" / name
            init(path)
            git(self.root, "update-index", "--add", "--cacheinfo", "160000",
                git(path, "rev-parse", "HEAD"), f"third_party/{name}")
        git(self.root, "commit", "-qm", "pin dependencies")

    def test_detached_clean_inputs_and_actual_launcher(self):
        git(self.root / "third_party/BabylonNative", "checkout", "--detach")
        a, b = (manifest(self.root, data) for data in (b"old", b"new"))
        self.assertNotEqual(a.pop("launcherSha256"), b.pop("launcherSha256"))
        self.assertEqual(a, b)

    def test_wrong_dependency_commit(self):
        git(self.root / "third_party/BabylonNative", "commit", "--allow-empty", "-qm", "other")
        with self.assertRaisesRegex(ValueError, "Wrong BabylonNative"):
            manifest(self.root, b"menu")

    def test_dirty_inputs_in_either_repository(self):
        for path in (self.root, self.root / "third_party/webxr-samples"):
            with self.subTest(path=path):
                source = path / "unexpected.js"
                source.touch()
                with self.assertRaisesRegex(ValueError, "Dirty release inputs"):
                    manifest(self.root, b"menu")
                source.unlink()
