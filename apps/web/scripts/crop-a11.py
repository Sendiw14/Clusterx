"""Asset A-11 crops: the job-dossier capture (1440 x 900 at 2x, from e2e/capture-a11.spec.ts) as 16:10, 4:3 and 4:5
WebP files of 200 KB or less. Usage: python3 scripts/crop-a11.py <raw.png> <out-dir>"""
import os, sys
from PIL import Image

raw, out = sys.argv[1], sys.argv[2]
im = Image.open(raw).convert("RGB")
W, H = im.size  # 2880 x 1800
L = 560  # the main column starts here (the sidebar is left out)
CROPS = {
    "16x10": ((L, 290, L + 2300, 290 + 1437), 1600),
    "4x3": ((L, 290, L + 1740, 290 + 1305), 1200),
    "4x5": ((L, 125, L + 1340, 125 + 1675), 1000),
}
os.makedirs(out, exist_ok=True)
for name, (box, width) in CROPS.items():
    c = im.crop(box)
    c = c.resize((width, round(width * c.height / c.width)), Image.LANCZOS)
    path = os.path.join(out, f"job-dossier-{name}.webp")
    for q in (82, 74, 66, 58):
        c.save(path, "WEBP", quality=q, method=6)
        if os.path.getsize(path) <= 200 * 1024:
            break
    kb = os.path.getsize(path) / 1024
    print(f"{name}: {c.width}x{c.height}, {kb:.1f} KB")
    assert kb <= 200, f"{name} is over 200 KB"
