#!/usr/bin/env python3
"""Import painted character art into the game.

    pip install rembg onnxruntime pillow numpy
    python3 tools/art/import.py rory=/path/to/rory.png isla=/path/to/isla.jpg ...

For each character it removes the plain background (rembg + colour un-mixing against the flat
background), trims to the character, and writes:
    assets/art/<id>.webp       the standee picture (longest side <= 768 px)
    assets/art/<id>-face.webp  a square head-and-shoulders crop for cards and buttons (256 px)
    assets/art/<id>-check.png  a preview on a checkerboard (not committed; for a quick look)
Then it rewrites src/ui/art-manifest.js from every picture in assets/art/.
Character ids, sizes and names come from tools/art/characters.mjs.
"""
import hashlib, io, json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'art')
MANIFEST = os.path.join(ROOT, 'src', 'ui', 'art-manifest.js')
BOARD_MAX = 768
FACE = 256
# People have small heads, so their card face crop is a tighter slice of the top of the picture.
PEOPLE = ('rory', 'isla', 'hamish', 'morag', 'fergus', 'villager', 'villager2', 'villager3', 'guard',
          'callum', 'flora', 'angus', 'effie', 'fisher', 'rab')


def characters():
    js = "import('./tools/art/characters.mjs').then(m => console.log(JSON.stringify(m.CHARACTERS)))"
    out = subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT)
    return {c['id']: c for c in json.loads(out)}


_session = None
def matte(img):
    global _session
    from rembg import remove, new_session
    if _session is None:
        _session = new_session(os.environ.get('REMBG_MODEL', 'isnet-general-use'))
    cut = remove(img, session=_session, post_process_mask=True)
    return np.asarray(cut.split()[-1], dtype=np.float32) / 255.0


def background_colour(rgb):
    h, w, _ = rgb.shape
    k = max(4, min(h, w) // 40)
    corners = np.concatenate([rgb[:k, :k].reshape(-1, 3), rgb[:k, -k:].reshape(-1, 3),
                              rgb[-k:, :k].reshape(-1, 3), rgb[-k:, -k:].reshape(-1, 3)])
    return np.median(corners, axis=0)


def cut_out(path, soft=False):
    img = Image.open(path).convert('RGB')
    rgb = np.asarray(img, dtype=np.float32)
    a = matte(img)
    bg = background_colour(rgb)
    if soft:
        # see-through magic (glowing mist, sparkles) on a white background: the background remover drops it,
        # so keep anything that is tinted away from the background colour as partly see-through
        tint = np.abs(rgb - bg).max(axis=2) / 255.0
        a = np.maximum(a, np.clip((tint - 0.03) * 1.9, 0, 1))
    # Pixels that are basically the flat background become fully clear.
    dist = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    a = np.where((dist < (6 if soft else 14)) & (a < 0.6), 0.0, a)
    a = np.where(a < 0.04, 0.0, a)
    a = np.where(a > 0.96, 1.0, a)
    # Un-mix the background colour out of soft edges so there is no white or blue halo.
    aa = np.clip(a, 1e-3, 1.0)[..., None]
    fg = np.clip((rgb - (1 - aa) * bg) / aa, 0, 255)
    fg = np.where(a[..., None] > 0.5, rgb, fg)
    rgba = np.dstack([fg, a * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, 'RGBA')
    bbox = out.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bbox:
        raise SystemExit(f'{path}: nothing left after removing the background')
    out = out.crop(bbox)
    pad = max(2, int(max(out.size) * 0.015))
    canvas = Image.new('RGBA', (out.width + 2 * pad, out.height + pad), (0, 0, 0, 0))
    canvas.paste(out, (pad, pad))  # no padding under the feet: the bottom edge is the ground
    return canvas


def face_crop(img, box=None, frac=0.42):
    """Square head crop. box = (cx, cy, side) as fractions of the trimmed picture, from characters.mjs `face`."""
    a = np.asarray(img.getchannel('A')) > 24
    h, w = a.shape
    if box:
        cx, cy, side = int(box[0] * w), int(box[1] * h), int(box[2] * h)
    else:
        top = int(np.argmax(a.any(axis=1)))
        side = int(min(w, h * frac))
        band = a[top:top + side]
        ys, xs = np.nonzero(band)
        cx = int(np.median(xs)) if len(xs) else w // 2
        cy = top + side // 2 - int(side * 0.04)
    x0 = max(0, min(w - side, cx - side // 2))
    y0 = max(0, cy - side // 2)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(img.crop((x0, y0, x0 + side, y0 + side)), (0, 0))
    return sq.resize((FACE, FACE), Image.LANCZOS)


def checker(img):
    w, h = img.size
    bg = Image.new('RGBA', (w, h), (255, 255, 255, 255))
    t = 24
    px = bg.load()
    for y in range(h):
        for x in range(w):
            if ((x // t) + (y // t)) % 2:
                px[x, y] = (205, 215, 205, 255)
    bg.alpha_composite(img)
    return bg


def save_webp(img, path, quality=90):
    img.save(path, 'WEBP', quality=quality, alpha_quality=100, method=6)


def write_manifest(chars):
    entries = {}
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.webp') or f.endswith('-face.webp'):
            continue
        cid = f[:-5]
        p = os.path.join(OUT, f)
        with Image.open(p) as im:
            w, h = im.size
        with open(p, 'rb') as fh:
            v = hashlib.sha1(fh.read()).hexdigest()[:8]
        c = chars.get(cid, {})
        e = {'w': w, 'h': h, 'size': c.get('size', 1.2), 'v': v}
        if c.get('maxW'):
            e['maxW'] = c['maxW']
        if os.path.exists(os.path.join(OUT, cid + '-face.webp')):
            e['face'] = True
        entries[cid] = e
    body = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in entries.items())
    with open(MANIFEST, 'w') as fh:
        fh.write('// Generated by tools/art/import.py. Do not edit by hand.\n'
                 '// Painted character art in assets/art/: pixel size, standing height in tiles, cache version.\n'
                 f'export const ART_MANIFEST = {{\n{body}{"," if body else ""}\n}};\n')
    return entries


def clear_dark_wisps(img):
    """Pale see-through mist on a dark background keeps some of the background colour in it.
    Fade out the dark parts so the wisps don't show as grey-black smudges on the light board."""
    a = np.asarray(img).astype(np.float32)
    lum = a[..., :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    a[..., 3] *= np.clip((lum - 40) / 50, 0, 1)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def main(args):
    os.makedirs(OUT, exist_ok=True)
    chars = characters()
    for arg in args:
        if '=' not in arg:
            raise SystemExit(f'expected id=path, got {arg}')
        cid, path = arg.split('=', 1)
        if cid not in chars:
            raise SystemExit(f'unknown character id {cid!r}; see tools/art/characters.mjs')
        img = cut_out(path, soft=bool(chars[cid].get('soft')))
        if chars[cid].get('wisps'):
            img = clear_dark_wisps(img)
        board = img.copy()
        board.thumbnail((BOARD_MAX, BOARD_MAX), Image.LANCZOS)
        save_webp(board, os.path.join(OUT, cid + '.webp'))
        frac = 0.42 if cid in PEOPLE else 0.62  # people have smaller heads
        save_webp(face_crop(img, chars[cid].get('face'), frac), os.path.join(OUT, cid + '-face.webp'))
        prev = board.copy()
        prev.thumbnail((384, 384))
        checker(prev).convert('RGB').save(os.path.join(OUT, cid + '-check.png'))
        kb = os.path.getsize(os.path.join(OUT, cid + '.webp')) // 1024
        print(f'{cid}: {board.size[0]}x{board.size[1]} ({kb} KB)')
    entries = write_manifest(chars)
    print(f'manifest: {len(entries)} characters with art')
    from small_copies import make_small
    make_small()


if __name__ == '__main__':
    main(sys.argv[1:])
