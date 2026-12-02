"""Packs the fav-*.png renders from app-icons.mjs into favicon.ico (16, 32, 48) and removes them. Usage: python3 -I scripts/app-icons.py <dir>"""
import sys, pathlib
from PIL import Image
d = pathlib.Path(sys.argv[1])
imgs = [Image.open(d / f"fav-{s}.png").convert("RGBA") for s in (48, 32, 16)]
imgs[0].save(d / "favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)], append_images=imgs[1:])
for s in (16, 32, 48): (d / f"fav-{s}.png").unlink()
print("favicon.ico", (d / "favicon.ico").stat().st_size, "B")
