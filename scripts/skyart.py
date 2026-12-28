"""Draws the particle sheets for the backgrounds (white, so the app can tint them). Run: python3 scripts/skyart.py (needs Pillow)."""
import math, os, random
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

# weather, fire and geometry for the other backgrounds
BW, BH = 540, 1170

def blank():
    im = Image.new('RGBA', (BW, BH), (255, 255, 255, 0))
    return im, ImageDraw.Draw(im)

def wrapped(draw_one, x, y):
    for dx in (-BW, 0, BW):
        for dy in (-BH, 0, BH):
            draw_one(x + dx, y + dy)

def rain(name, n, length, width, alpha, seed):
    random.seed(seed)
    im, d = blank()
    for _ in range(n):
        x, y, l, a = random.uniform(0, BW), random.uniform(0, BH), length * random.uniform(.6, 1.3), int(alpha * random.uniform(.5, 1))
        wrapped(lambda X, Y: d.line([(X, Y), (X - l * .12, Y + l)], fill=(255, 255, 255, a), width=width), x, y)
    im.save(os.path.join(OUT, name + '.png'), optimize=True)

def embers(name, n, r, seed):
    random.seed(seed)
    im, d = blank()
    for _ in range(n):
        x, y, k, a = random.uniform(0, BW), random.uniform(0, BH), r * random.uniform(.5, 1.5), int(random.uniform(130, 255))
        wrapped(lambda X, Y: d.ellipse([X - k, Y - k, X + k, Y + k], fill=(255, 255, 255, a)), x, y)
    glow = im.filter(ImageFilter.GaussianBlur(5))
    Image.alpha_composite(glow, im).save(os.path.join(OUT, name + '.png'), optimize=True)

def meteor():
    im = Image.new('RGBA', (400, 400), (255, 255, 255, 0))
    d = ImageDraw.Draw(im)
    for i in range(200):
        t = i / 199
        x, y = 20 + 360 * t, 20 + 360 * t
        w = 1 + 6 * t
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=(255, 255, 255, int(235 * t * t)))
    im.save(os.path.join(OUT, 'meteor.png'), optimize=True)

def burst():
    random.seed(12)
    S = 480
    im = Image.new('RGBA', (S, S), (255, 255, 255, 0))
    d = ImageDraw.Draw(im)
    for i in range(44):
        a = math.tau * i / 44 + random.uniform(-.05, .05)
        r1 = S * .47 * random.uniform(.65, 1)
        for j in range(14):
            t = .3 + .7 * j / 13
            x, y, w = S / 2 + math.cos(a) * r1 * t, S / 2 + math.sin(a) * r1 * t, 1 + 4 * j / 13
            d.ellipse([x - w, y - w, x + w, y + w], fill=(255, 255, 255, int(40 + 215 * j / 13)))
    im.save(os.path.join(OUT, 'burst.png'), optimize=True)

def hexes():
    im, d = blank()
    r = 45
    wide, tall = r * math.sqrt(3), r * 1.5
    random.seed(3)
    for row in range(-1, int(BH / tall) + 2):
        for col in range(-1, int(BW / wide) + 2):
            cx, cy = col * wide + (row % 2) * wide / 2, row * tall
            pts = [(cx + r * math.cos(math.radians(60 * k - 30)), cy + r * math.sin(math.radians(60 * k - 30))) for k in range(6)]
            fill = (255, 255, 255, 46) if random.random() < .09 else None
            d.polygon(pts, outline=(255, 255, 255, 70), fill=fill)
    im.save(os.path.join(OUT, 'hex.png'), optimize=True)

rain('rain-far', 190, 34, 1, 150, 1)
rain('rain-near', 90, 62, 2, 210, 2)
embers('embers-far', 80, 2.4, 5)
embers('embers-near', 34, 4.5, 6)
meteor()
burst()
hexes()
