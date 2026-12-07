"""Smaller copies of the painted pictures for the 3D board, so they take less graphics memory on phones.

  assets/art/small/<id>.webp    characters and props, longest side 512 px (the board shows them about 250 px tall)
  assets/story/small/<id>.webp  backdrops at 540x960 (the board only shows them blurred behind the squares)

Cards, the Characters page and the story reels keep the full-size pictures. import.py and import_backdrop.py call
this after every import; run it by hand (python3 tools/art/small_copies.py) to rebuild them all.
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART = os.path.join(ROOT, 'assets', 'art')
STORY = os.path.join(ROOT, 'assets', 'story')
ART_MAX = 512
STORY_SIZE = (540, 960)


def _sources(folder, skip_faces):
    for f in sorted(os.listdir(folder)):
        if f.endswith('.webp') and not (skip_faces and f.endswith('-face.webp')):
            yield f


def make_small():
    made = 0
    for folder, faces in ((ART, True), (STORY, False)):
        out = os.path.join(folder, 'small')
        os.makedirs(out, exist_ok=True)
        for f in _sources(folder, faces):
            src, dst = os.path.join(folder, f), os.path.join(out, f)
            if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
                continue
            img = Image.open(src)
            if folder == ART:
                img = img.convert('RGBA')
                img.thumbnail((ART_MAX, ART_MAX), Image.LANCZOS)
                img.save(dst, 'WEBP', quality=88, alpha_quality=100, method=6)
            else:
                img.convert('RGB').resize(STORY_SIZE, Image.LANCZOS).save(dst, 'WEBP', quality=80, method=6)
            made += 1
        # a picture that was removed takes its small copy with it
        for f in os.listdir(out):
            if not os.path.exists(os.path.join(folder, f)):
                os.remove(os.path.join(out, f))
    print(f'small copies: {made} made')


if __name__ == '__main__':
    make_small()
