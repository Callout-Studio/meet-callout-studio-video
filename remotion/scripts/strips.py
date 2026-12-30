"""strips.py - a shot at a glance: evenly spaced frames of a rendered shot, first and last included, each with its beat.

    python3 scripts/strips.py <folder with the rendered shots> <out folder> [frames per shot, default 24] [S03 S04 …]
"""
import re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), Path(sys.argv[2])
rest = sys.argv[3:]
n = int(rest.pop(0)) if rest and rest[0].isdigit() else 24
out.mkdir(parents=True, exist_ok=True)
BEAT = 60 / 86.1328125 * 60
W, H, COLS, PAD, BAR = 640, 360, 4, 8, 26
font = ImageFont.load_default(18)
for path in sorted(src.glob("*.mp4")):
    number = re.match(r"S?(\d\d)\b", path.stem)  # "07 Your own colours.mp4", or S07.mp4
    if not number: continue
    shot = f"S{number[1]}"
    if rest and shot not in rest: continue
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={W}:{H}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    picks = np.unique(np.round(np.linspace(0, len(f) - 1, n)).astype(int))
    rows = -(-len(picks) // COLS)
    sheet = Image.new("RGB", (COLS * (W + PAD) + PAD, rows * (H + PAD + BAR) + PAD), "#5d5872")
    draw = ImageDraw.Draw(sheet)
    for i, k in enumerate(picks):
        x, y = PAD + (i % COLS) * (W + PAD), PAD + (i // COLS) * (H + PAD + BAR)
        draw.text((x + 2, y + 1), f"{shot}  beat {k / BEAT:.2f}  frame {k}", fill="white", font=font)
        sheet.paste(Image.fromarray(f[k]), (x, y + BAR))
    sheet.save(out / f"{shot}-strip.png")
    print(out / f"{shot}-strip.png", sheet.size, len(f), "frames")
