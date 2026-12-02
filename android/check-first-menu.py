"""Check a threadtime log of a cold launch with --ez firstMenuPacing true."""
import argparse
import json
from pathlib import Path

from layer_pacing import require_compositor_pacing, require_pacing


def check_pixels(image):
    import cv2
    import numpy as np

    if image is None or image.shape[1] <= image.shape[0] or image.shape[1] % 2:
        raise ValueError("Expected a two-eye Quest display capture")
    for index, eye in enumerate(np.hsplit(image, 2)):
        # A button face on the launcher. Ignore isolated pixels and thin Guardian lines.
        mask = cv2.inRange(eye, (96, 71, 11), (139, 109, 45))
        stats = cv2.connectedComponentsWithStats(mask)[2][1:]
        area = max((a for _, _, w, h, a in stats if w > h and a > 0.45*w*h), default=0)
        if area / mask.size <= 0.002:
            raise ValueError(f"Missing launcher button in eye {index}: {area}/{mask.size}")


def check(log, pid, fov=None):
    prefix = "XR first menu pacing "
    records = []
    for line in log.splitlines():
        fields = line.split(None, 6)
        if len(fields) != 7 or fields[2] != str(pid) or fields[5].rstrip(":") != "BabylonNative":
            continue
        message = fields[6].lstrip(": ")
        if message.startswith(prefix):
            records.append(json.loads(message[len(prefix):]))
    if len(records) != 1 or records[0]["steadyMs"] < 32000:
        raise ValueError(f"Expected a complete first-menu run for PID {pid}: {records}")
    record = records[0]
    errors = []
    for verify in [lambda: require_pacing(record, 72),
                   lambda: require_compositor_pacing(log, pid, record, 72, marker="XR displaying first menu", seconds=30, fov=fov)]:
        try:
            verify()
        except RuntimeError as error:
            errors.append(str(error))
    if errors:
        raise ValueError("; ".join(errors))
    return record


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("log", type=Path)
    parser.add_argument("pid", type=int)
    parser.add_argument("display", type=Path, help="Uncropped screencap from the same launch, after the pacing window")
    parser.add_argument("--foveation", action="store_true", help="Require Fov=2 throughout the measured Quest interval")
    args = parser.parse_args()
    import cv2
    check_pixels(cv2.imread(str(args.display)))
    print(check(args.log.read_text(), args.pid, 2 if args.foveation else None))
