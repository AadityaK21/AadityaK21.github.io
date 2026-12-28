"""Makes the dark copy of the fingerprint figure.

Charts can simply be inverted in CSS, but this one holds a photo and two colour
maps, which have to keep their exact colours. So only the paper around the four
panels is turned over; every pixel inside a panel is copied unchanged.

    python tools/build/dark_figure.py
"""
from pathlib import Path
from PIL import Image, ImageOps

IMG = Path(__file__).resolve().parents[2] / "assets" / "img"
COLUMNS = [(29, 447), (485, 904), (932, 1327), (1349, 1369)]  # panel frames, in pixels

src = Image.open(IMG / "stbemd-orientation.webp").convert("RGB")
out = ImageOps.invert(src)
grey = src.convert("L").load()
for x0, x1 in COLUMNS:
    column = [y for y in range(src.height) if grey[(x0 + x1) // 2, y] < 110 and grey[x0 + 4, y] < 110 and grey[x1 - 4, y] < 110]
    side = [y for y in range(src.height) if grey[x0, y] < 110]
    box = (x0, side[0], x1 + 1, side[-1] + 1)
    print(box, "frame rows", column[:1], column[-1:])
    out.paste(src.crop(box), box[:2])
out.save(IMG / "stbemd-orientation-dark.webp", quality=88, method=6)
