# sheet.py <folder> <out.png> <cols> <width> name name ...   labelled pictures side by side
import os, sys
from PIL import Image, ImageDraw, ImageFont
folder, out, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ims = [(n, Image.open(os.path.join(folder, n + '.png')).convert('RGB')) for n in sys.argv[5:] if os.path.exists(os.path.join(folder, n + '.png'))]
font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 22)
cells = [(n, im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)) for n, im in ims]
rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]
hs = [max(c.height for _, c in r) + 34 for r in rows]
s = Image.new('RGB', (cols * (w + 14) - 14, sum(hs)), '#5d5872'); d = ImageDraw.Draw(s); y = 0
for r, h in zip(rows, hs):
    for i, (n, c) in enumerate(r): d.text((i * (w + 14) + 6, y + 4), n, fill='white', font=font); s.paste(c, (i * (w + 14), y + 32))
    y += h
s.save(out); print(out, s.size, 'missing', [n for n in sys.argv[5:] if not os.path.exists(os.path.join(folder, n + '.png'))])
