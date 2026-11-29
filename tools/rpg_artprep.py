"""
rpg_artprep.py - turn the garage-box Legend art into game files (Nov 29 2026)

  python tools/rpg_artprep.py <STANDALONETEST dir> [rpg/art]

Reads  <dir>/objects/RPG_*/RPG_*.png  (transparent sprites from make_objects_bulk.py)
       <dir>/murals/RPG_T_*.png        (map tiles from murals.py)  -> seamless wrap, 64x64
       <dir>/murals/RPG_B_*.png        (battle backdrops)          -> 1024x512 JPG
Writes rpg/art/<id>.png|jpg and rpg/art/manifest.json (list of ids the game may load).
Sprites are trimmed to their visible pixels and scaled so the long side is 192 px (monsters) or 128 px (everything else).
"""
import os, sys, json, glob
from PIL import Image
import numpy as np

src = sys.argv[1]
dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'rpg', 'art')
os.makedirs(dst, exist_ok=True)
ids = []

def trim(im):
    a = np.array(im.convert('RGBA'))
    a[a[:, :, 3] < 24, 3] = 0
    ys, xs = np.nonzero(a[:, :, 3])
    if not len(xs):
        return None
    return Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

for f in sorted(glob.glob(os.path.join(src, 'objects', 'RPG_*', 'RPG_*.png'))):
    oid = os.path.splitext(os.path.basename(f))[0]
    if oid.endswith('_klein') or oid.endswith('_texture'):
        continue
    im = trim(Image.open(f))
    if im is None:
        print('empty', oid); continue
    side = 192 if oid.startswith('RPG_M_') else 128
    k = side / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save(os.path.join(dst, oid + '.png'), optimize=True)
    ids.append(oid)

def seamless(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    h, w = a.shape[:2]
    b = np.roll(np.roll(a, h // 2, 0), w // 2, 1)          # edges of b wrap cleanly
    yy, xx = np.mgrid[0:h, 0:w]
    m = np.minimum(np.minimum(xx, w - 1 - xx) / (w / 2), np.minimum(yy, h - 1 - yy) / (h / 2))
    m = np.clip(m * 1.6, 0, 1)[..., None]                    # 1 in the middle, 0 at the edges
    return Image.fromarray((a * m + b * (1 - m)).astype(np.uint8))

for f in sorted(glob.glob(os.path.join(src, 'murals', 'RPG_T_*.png'))):
    oid = os.path.splitext(os.path.basename(f))[0]
    seamless(Image.open(f)).resize((64, 64), Image.LANCZOS).save(os.path.join(dst, oid + '.png'), optimize=True)
    ids.append(oid)

for f in sorted(glob.glob(os.path.join(src, 'murals', 'RPG_B_*.png'))):
    oid = os.path.splitext(os.path.basename(f))[0]
    Image.open(f).convert('RGB').resize((1024, 512), Image.LANCZOS).save(os.path.join(dst, oid + '.jpg'), quality=82)
    ids.append(oid)

json.dump(sorted(ids), open(os.path.join(dst, 'manifest.json'), 'w'))
print(len(ids), 'art files ->', dst)
