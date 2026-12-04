"""Фото клиента -> webp нужных размеров для сайта «Рейс».

Как пользоваться:
  1. Положите исходники (jpg/png/heic->jpg) в любую папку и назовите файлы так, как они будут
     называться на сайте: hero-ship.jpg, ch-port.jpg, car-carnival.jpg, insp-wheel.jpg ...
     Префикс имени задаёт ширины (те же, что в js/util.js -> U.img):
       hero-*      900 / 1600 / 2400
       ch-auction  800 / 1400 / 1900
       ch-keys     800 / 1400 / 2250
       ch-*        900 / 1600 / 2400
       insp-*      600 / 1100
       car-*       600 / 1200
  2. (Необязательно) рядом положите blur.json — что размыть (номера, эмблемы, лица), в процентах кадра:
       {"car-carnival": [[86, 46, 90, 51]], "hero-ship": [[16, 51.5, 25, 55]]}
     и crop.json — обрезка в процентах [x0, y0, x1, y1]:
       {"ch-auction": [40, 36, 92, 94]}
  3. python -I tools/prep_photos.py ПАПКА_С_ИСХОДНИКАМИ img
  4. В js/config.js укажите путь без размера и расширения: image: { src: 'img/ch-port', ... }

Нужен Pillow (pip install pillow).
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageOps

WIDTHS = [
    ('hero-', [900, 1600, 2400]),
    ('ch-auction', [800, 1400, 1900]),
    ('ch-keys', [800, 1400, 2250]),
    ('ch-', [900, 1600, 2400]),
    ('insp-', [600, 1100]),
    ('car-', [600, 1200]),
]


def widths_for(name):
    for prefix, ws in WIDTHS:
        if name.startswith(prefix):
            return ws
    return [800, 1600]


def blur_box(im, box_pct):
    W, H = im.size
    a, b, c, d = box_pct
    box = (int(W * a / 100), int(H * b / 100), int(W * c / 100), int(H * d / 100))
    bw, bh = box[2] - box[0], box[3] - box[1]
    r = max(5, int(min(bw, bh) * .22))
    pad = r * 3
    pb = (max(0, box[0] - pad), max(0, box[1] - pad), min(W, box[2] + pad), min(H, box[3] + pad))
    reg = im.crop(pb).filter(ImageFilter.GaussianBlur(r))
    mask = Image.new('L', reg.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (box[0] - pb[0], box[1] - pb[1], box[2] - pb[0], box[3] - pb[1]), radius=int(min(bw, bh) * .45), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(max(3, r * .8)))
    im.paste(reg, pb, mask)


def load_json(folder, name):
    p = os.path.join(folder, name)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}


def main(src, dst):
    blurs, crops = load_json(src, 'blur.json'), load_json(src, 'crop.json')
    os.makedirs(dst, exist_ok=True)
    for fn in sorted(os.listdir(src)):
        name, ext = os.path.splitext(fn)
        if ext.lower() not in ('.jpg', '.jpeg', '.png', '.webp'):
            continue
        im = ImageOps.exif_transpose(Image.open(os.path.join(src, fn))).convert('RGB')
        for box in blurs.get(name, []):
            blur_box(im, box)
        if name in crops:
            W, H = im.size
            x0, y0, x1, y1 = crops[name]
            im = im.crop((int(W * x0 / 100), int(H * y0 / 100), int(W * x1 / 100), int(H * y1 / 100)))
        out = []
        for w in widths_for(name):
            w2 = min(w, im.width)
            h2 = round(im.height * w2 / im.width)
            path = os.path.join(dst, f'{name}-{w}.webp')
            im.resize((w2, h2), Image.LANCZOS).save(path, 'WEBP', quality=72, method=6)
            out.append(f'{w}:{os.path.getsize(path) // 1024}KB')
        warn = '  (исходник меньше нужной ширины — попросите крупнее)' if im.width < widths_for(name)[-1] else ''
        print(name, im.size, ' '.join(out), warn)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])
