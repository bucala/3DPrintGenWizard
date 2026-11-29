"""Cut the printer illustration out of a Quick Start Guide cover page into a transparent PNG.

Usage: python3 scripts/cutout_printer.py <cover.png> <out.png> <top_frac> <bottom_frac> [gap_px] [span]
'span' fills each row between its outermost strokes (for box-shaped printers like the H2S).
Background reachable from the image border becomes transparent; the printer body stays white.
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

src, out, top, bottom = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
im = Image.open(src).convert('RGB')
w, h = im.size
im = im.crop((0, int(h * top), w, int(h * bottom)))
gray = im.convert('L')
lines = gray.point(lambda v: 255 if v < 235 else 0)  # dark strokes
bbox = lines.getbbox()
pad = 12
im = im.crop((max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), bbox[2] + pad, bbox[3] + pad))
lines = lines.crop((max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), bbox[2] + pad, bbox[3] + pad))
# Close small gaps in strokes so the flood fill does not leak inside the body.
walls = lines.filter(ImageFilter.MaxFilter(int(sys.argv[5]) if len(sys.argv) > 5 else 5))
mask = Image.new('L', im.size, 0)
mask.paste(walls)
for corner in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
    ImageDraw.floodfill(mask, corner, 128)
alpha = mask.point(lambda v: 0 if v == 128 else 255)
if len(sys.argv) > 6 and sys.argv[6] == 'span':
    px = walls.load()
    a = alpha.load()
    for y in range(im.height):
        xs = [x for x in range(im.width) if px[x, y]]
        for x in range(im.width):
            a[x, y] = 255 if xs and xs[0] <= x <= xs[-1] else 0
alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
im.putalpha(alpha)
im.save(out, optimize=True)
print(out, im.size)
