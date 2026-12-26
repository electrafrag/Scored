"""Draws the particle sheets for the backgrounds (white, so the app can tint them). Run: python3 scripts/skyart.py (needs Pillow)."""
import os, random
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
W, H, S = 360, 780, 2

def sheet(name, seed, count, paint, blur=0):
    random.seed(seed)
    im = Image.new('RGBA', (W * S, H * S), (255, 255, 255, 0))
    d = ImageDraw.Draw(im)
    for _ in range(count):
        paint(d, random.randint(14, W - 14) * S, random.randint(14, H - 14) * S)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    im.save(os.path.join(OUT, name + '.png'), optimize=True)

def star(d, x, y):
    r = random.choice([1, 1, 1, 2, 2, 3])
    a = random.randint(120, 255)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a))
    if r == 3:
        d.line([x - 9, y, x + 9, y], fill=(255, 255, 255, a // 2), width=1)
        d.line([x, y - 9, x, y + 9], fill=(255, 255, 255, a // 2), width=1)

def bokeh(d, x, y):
    r = random.randint(5, 13) * S
    a = random.randint(45, 115)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a), outline=(255, 255, 255, a + 50), width=2)

def confetti(d, x, y):
    im_w, im_h = random.randint(3, 5) * S, random.randint(7, 11) * S
    k = random.uniform(-1, 1)
    d.polygon([(x, y), (x + im_w, y + im_w * k), (x + im_w - im_h * k, y + im_w * k + im_h), (x - im_h * k, y + im_h)], fill=(255, 255, 255, random.randint(170, 240)))

sheet('stars-a', 1, 90, star)
sheet('stars-b', 2, 70, star)
sheet('bokeh-a', 3, 14, bokeh, 2)
sheet('bokeh-b', 4, 11, bokeh, 5)
sheet('confetti-a', 5, 34, confetti)
sheet('confetti-b', 6, 34, confetti)
