from pathlib import Path
import runpy
import unittest

import numpy as np


preserves_orientation = runpy.run_path(str(Path(__file__).with_name("check-video-display.py")))["preserves_orientation"]


class VideoOrientation(unittest.TestCase):
    def test_accepts_upright_perspective_not_reflection_or_half_turn(self):
        points = np.float32([[40, 30], [120, 35], [100, 60], [50, 70]])
        self.assertTrue(preserves_orientation(np.array([[1.3, -.2, 45], [.2, .8, 32], [.0004, .0006, 1]]), points))
        for horizontal, vertical in ((1, -1), (-1, 1), (-1, -1)):
            with self.subTest(horizontal=horizontal, vertical=vertical):
                self.assertFalse(preserves_orientation(np.diag([horizontal, vertical, 1]).astype(float), points))
