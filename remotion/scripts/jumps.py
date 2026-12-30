"""jumps.py - finds frames where the picture jumps, and stretches where nothing moves.

    python3 scripts/jumps.py S01.mp4 S02.mp4 …

A jump is a change much bigger than the ones just before and after it (a cut inside a
shot, something popping in). A still stretch is a third of a second or more without any change.
"""
import subprocess, sys
import numpy as np

W, H = 480, 270
for path in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
    d = np.abs(np.diff(f, axis=0))
    mean, share = d.mean(axis=(1, 2)), (d > 12).mean(axis=(1, 2)) * 100
    jumps = []
    for i in range(len(mean)):
        near = np.r_[mean[max(0, i - 4):i], mean[i + 1:i + 5]]
        if mean[i] > 0.9 and mean[i] > 3.2 * (np.median(near) + 0.12): jumps.append(f"{i + 1} ({mean[i]:.1f}, {share[i]:.0f}% of the picture)")
    still, run = [], 0
    for i, m in enumerate(np.r_[mean, 9]):
        if m < 0.004: run += 1
        else:
            if run >= 20: still.append(f"{i - run}-{i}")
            run = 0
    print(f"{path.split('/')[-1]}: {len(f)} frames | jumps: {', '.join(jumps) or 'none'} | still: {', '.join(still) or 'none'}")
