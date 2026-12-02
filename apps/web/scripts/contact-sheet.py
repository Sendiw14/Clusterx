"""Contact sheet of captures for layout review only (redesign brief section 9). Usage: python3 -I contact-sheet.py <shots dir> <width suffix> <out.png>"""
import sys, os
from PIL import Image, ImageDraw
src, suffix, out = sys.argv[1], sys.argv[2], sys.argv[3]
files = sorted(f for f in os.listdir(src) if f.endswith(f"-{suffix}.png"))
thumb_w = 360 if suffix != "390" else 200
cols = 6 if suffix != "390" else 9
crop_h = int(thumb_w * 1.6)
tiles = []
for f in files:
    im = Image.open(os.path.join(src, f)).convert("RGB")
    h = int(im.height * thumb_w / im.width)
    im = im.resize((thumb_w, h)).crop((0, 0, thumb_w, min(h, crop_h)))
    tiles.append((f, im))
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (thumb_w + 16) + 16, rows * (crop_h + 40) + 16), "#e6e6e6")
d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(tiles):
    x, y = 16 + (i % cols) * (thumb_w + 16), 16 + (i // cols) * (crop_h + 40)
    sheet.paste(im, (x, y + 22))
    d.text((x, y + 4), f.replace(f"-{suffix}.png", "")[:44], fill="#000")
sheet.save(out)
print(out, len(tiles))
