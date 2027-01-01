"""Draws the free-kick art (assets/kick/*.png). Run: python3 scripts/kickart.py  (needs cairosvg, pillow, numpy).
Players are jointed figures measured in centimetres, so every frame of a run has the same body."""
import io, math, os, re
import cairosvg, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'kick')
ids = [0]

def mix(a, b, t):
    p = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02X%02X%02X' % tuple(round(x + (y - x) * t) for x, y in zip(p(a), p(b)))

def part(a, ra, b, rb, colour, dark=0.5, light=0.16):
    """A tapered limb lit from the upper left."""
    (x1, y1), (x2, y2) = a, b
    d = math.hypot(x2 - x1, y2 - y1) or 1
    nx, ny = -(y2 - y1) / d, (x2 - x1) / d
    if nx * -0.8 + ny * -0.6 < 0: nx, ny = -nx, -ny  # points at the light
    r = max(ra, rb); ids[0] += 1; g = f'g{ids[0]}'
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    s = f'<linearGradient id="{g}" gradientUnits="userSpaceOnUse" x1="{mx+nx*r:.1f}" y1="{my+ny*r:.1f}" x2="{mx-nx*r:.1f}" y2="{my-ny*r:.1f}"><stop offset="0" stop-color="{mix(colour, "#FFFFFF", light)}"/><stop offset=".4" stop-color="{colour}"/><stop offset="1" stop-color="{mix(colour, "#05070F", dark)}"/></linearGradient>'
    px, py = -(y2 - y1) / d, (x2 - x1) / d
    s += f'<path fill="url(#{g})" d="M{x1+px*ra:.1f} {y1+py*ra:.1f} L{x2+px*rb:.1f} {y2+py*rb:.1f} A{rb} {rb} 0 0 0 {x2-px*rb:.1f} {y2-py*rb:.1f} L{x1-px*ra:.1f} {y1-py*ra:.1f} A{ra} {ra} 0 0 0 {x1+px*ra:.1f} {y1+py*ra:.1f} Z"/>'
    return s

def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def leg(hip, knee, ankle, toe, kit):
    s = part(hip, 9.5, knee, 6.6, kit['skin']) + part(knee, 6.6, ankle, 4, kit['skin'])
    s += part(lerp(knee, ankle, .16), 6.9, ankle, 4.4, kit['sock']) + part(ankle, 4.6, toe, 3.4, kit['boot'], .45, .3)
    s += part(hip, 11.5, lerp(hip, knee, .68), 11, kit['shorts'])
    return s

def arm(sh, el, ha, kit):
    hand = part(ha, 4.9, lerp(ha, el, -.16), 4.6, kit['glove'], .3) if kit.get('glove') else part(ha, 3, lerp(ha, el, -.12), 2.9, kit['skin'])
    lower = kit['shirt'] if kit.get('long') else kit['skin']
    return part(sh, 5, el, 4.1, kit['skin']) + part(el, 4.2, ha, 2.9, lower) + hand + part(sh, 6.6, lerp(sh, el, .72 if not kit.get('long') else 1), 5.8 if not kit.get('long') else 4.6, kit['shirt'])

def torso(sl, sr, hl, hr, kit, number=None):
    ids[0] += 1; g = f'g{ids[0]}'
    c = kit['shirt']; top = lerp(sl, sr, .5); low = lerp(hl, hr, .5)
    s = f'<linearGradient id="{g}" gradientUnits="userSpaceOnUse" x1="{sl[0]-4}" y1="0" x2="{sr[0]+4}" y2="8"><stop offset="0" stop-color="{mix(c, "#FFFFFF", .12)}"/><stop offset=".5" stop-color="{c}"/><stop offset="1" stop-color="{mix(c, "#05070F", .5)}"/></linearGradient>'
    s += part(lerp(hl, hr, .18), 10, lerp(hl, hr, .82), 10, kit['shorts'])
    s += f'<path fill="url(#{g})" d="M{sl[0]-5} {sl[1]+2} Q{sl[0]} {sl[1]-6} {top[0]-6} {top[1]-8} L{top[0]+6} {top[1]-8} Q{sr[0]} {sr[1]-6} {sr[0]+5} {sr[1]+2} Q{(sr[0]+hr[0])/2+3} {(sr[1]+hr[1])/2} {hr[0]+5} {hr[1]} Q{low[0]} {low[1]+6} {hl[0]-5} {hl[1]} Q{(sl[0]+hl[0])/2-3} {(sl[1]+hl[1])/2} {sl[0]-5} {sl[1]+2} Z"/>'
    ang = math.degrees(math.atan2(low[1] - top[1], low[0] - top[0])) - 90
    m = lerp(top, low, .42)
    fold = f'fill="none" stroke="#05070F" stroke-opacity=".16" stroke-width="1.4" stroke-linecap="round"'
    s += f'<path {fold} d="M{hr[0]+2} {hr[1]-9} Q{low[0]+5} {low[1]-10} {low[0]} {low[1]-3} M{sl[0]+1} {sl[1]+9} Q{top[0]-8} {top[1]+14} {top[0]-10} {top[1]+24}"/>'
    if number: s += f'<text transform="translate({m[0]:.1f} {m[1]:.1f}) rotate({ang:.1f})" y="8" font-family="DejaVu Sans Condensed" font-size="23" font-weight="bold" text-anchor="middle" fill="{kit["number"]}">{number}</text>'
    return s

def head(c, kit, back=True, tilt=0):
    x, y = c; ids[0] += 1; g = f'g{ids[0]}'
    s = f'<radialGradient id="{g}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="{mix(kit["skin"], "#FFFFFF", .18)}"/><stop offset=".55" stop-color="{kit["skin"]}"/><stop offset="1" stop-color="{mix(kit["skin"], "#05070F", .5)}"/></radialGradient><g transform="rotate({tilt} {x} {y})">'
    s += part((x, y + 6), 5, (x, y + 16), 5.6, kit['skin'], .55)
    s += f'<ellipse cx="{x-8.6}" cy="{y+1.5}" rx="1.8" ry="3" fill="{mix(kit["skin"], "#05070F", .15)}"/><ellipse cx="{x+8.6}" cy="{y+1.5}" rx="1.8" ry="3" fill="{mix(kit["skin"], "#05070F", .45)}"/>'
    s += f'<path fill="url(#{g})" d="M{x-8.4} {y-3} Q{x-8} {y-12} {x} {y-12} Q{x+8} {y-12} {x+8.4} {y-3} Q{x+8.4} {y+6} {x+4} {y+10.4} Q{x} {y+13} {x-4} {y+10.4} Q{x-8.4} {y+6} {x-8.4} {y-3} Z"/>'
    h, hl = kit['hair'], mix(kit['hair'], '#FFFFFF', .18)
    if back: s += f'<path fill="{h}" d="M{x-8.8} {y+2} Q{x-10.6} {y-13.5} {x} {y-13.6} Q{x+10.6} {y-13.5} {x+8.8} {y+2} Q{x+7} {y+7} {x+4} {y+7.6} Q{x} {y+6.6} {x-4} {y+7.6} Q{x-7} {y+7} {x-8.8} {y+2} Z"/><path d="M{x-6.5} {y-7} Q{x-2} {y-11.6} {x+4} {y-10.6}" stroke="{hl}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    else:
        s += f'<path fill="{h}" d="M{x-8.9} {y-1} Q{x-10.4} {y-14} {x} {y-14} Q{x+10.4} {y-14} {x+8.9} {y-1} Q{x+8} {y-6} {x+5} {y-7.4} Q{x-1} {y-5.6} {x-6.4} {y-7} Q{x-8} {y-5} {x-8.9} {y-1} Z"/>'
        s += f'<g stroke="{h}" stroke-width="1.3" stroke-linecap="round"><path d="M{x-5.4} {y-3.1} L{x-2.2} {y-3}"/><path d="M{x+2.2} {y-3} L{x+5.4} {y-3.1}"/></g><ellipse cx="{x-3.6}" cy="{y-.6}" rx="1.2" ry="1" fill="#10131C"/><ellipse cx="{x+3.6}" cy="{y-.6}" rx="1.2" ry="1" fill="#10131C"/>'
        s += f'<path d="M{x} {y} L{x+1.2} {y+3.6} L{x-.6} {y+4}" stroke="{mix(kit["skin"], "#05070F", .35)}" stroke-width="1" fill="none"/><path d="M{x-2.6} {y+7} Q{x} {y+7.8} {x+2.6} {y+7}" stroke="{mix(kit["skin"], "#3A0A0A", .55)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
    return s + '</g>'

def save(name, w, h, body, px):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
    cairosvg.svg2png(bytestring=svg.encode(), write_to=os.path.join(OUT, name + '.png'), output_width=round(w * px), output_height=round(h * px))

HOME = dict(shirt='#F1F3FB', shorts='#20338F', sock='#F1F3FB', boot='#FF5A36', skin='#B97C52', hair='#1B120C', number='#20338F')
# 160 wide, 200 tall: soles at 194, hips at 104, shoulders at 50. Seen from behind, running up and to the right.
def kicker(name, hips, shoulders, hd, legs, arms, tilt=0):
    (hl, hr), (sl, sr) = hips, shoulders
    L, R = [leg(h, *p, HOME) for h, p in ((lerp(hl, hr, .12), legs[0]), (lerp(hl, hr, .88), legs[1]))]
    front = legs[2] if len(legs) > 2 else 'R'
    b = (L + R if front == 'R' else R + L)
    far, near = (arm(sl, *arms[0], HOME), arm(sr, *arms[1], HOME))
    save(name, 160, 200, far + b + torso(sl, sr, hl, hr, HOME, '10') + near + head(hd, HOME, True, tilt), 2)

H0 = ((70, 104), (92, 104))
S0 = ((62, 52), (100, 52))
kicker('kicker', H0, S0, (81, 27), [((70, 146), (67, 184), (62, 190)), ((93, 146), (97, 184), (102, 190))], [((52, 78), (55, 101)), ((110, 78), (107, 101))])
# the run: two contacts and the two passing positions between them
kicker('run-1', ((71, 103), (92, 101)), ((65, 50), (102, 53)), (85, 27), [((64, 138), (54, 168), (47, 176)), ((101, 136), (104, 173), (110, 177)), 'L'], [((58, 76), (76, 88)), ((115, 76), (126, 60))], 4)
kicker('run-2', ((72, 100), (92, 101)), ((65, 48), (102, 50)), (85, 25), [((74, 141), (70, 181), (67, 189)), ((97, 134), (88, 150), (83, 160)), 'L'], [((54, 73), (61, 94)), ((113, 74), (114, 97))], 4)
kicker('run-3', ((72, 101), (93, 103)), ((64, 53), (101, 50)), (84, 27), [((66, 135), (68, 172), (73, 177)), ((102, 138), (112, 166), (107, 176)), 'R'], [((50, 74), (40, 58)), ((112, 76), (95, 88))], 4)
kicker('kicker-plant', ((70, 108), (93, 106)), ((54, 60), (91, 52)), (69, 34), [((70, 146), (80, 184), (86, 190)), ((106, 134), (132, 128), (141, 120)), 'L'], [((34, 54), (16, 44)), ((106, 76), (122, 92))], -10)
kicker('kicker-strike', ((70, 106), (93, 104)), ((55, 58), (90, 50)), (68, 32), [((72, 146), (80, 184), (86, 190)), ((100, 144), (99, 180), (95, 190)), 'L'], [((34, 62), (18, 78)), ((108, 68), (124, 54))], -12)
kicker('kicker-follow', ((70, 104), (93, 101)), ((57, 54), (93, 50)), (72, 28), [((73, 145), (78, 184), (84, 189)), ((94, 126), (70, 118), (60, 112)), 'R'], [((36, 70), (34, 94)), ((114, 58), (130, 42))], -8)
kicker('kicker-joy', H0, ((62, 51), (100, 51)), (81, 26), [((66, 142), (60, 182), (54, 189)), ((97, 142), (103, 182), (109, 189))], [((42, 38), (28, 10)), ((120, 38), (134, 10))])

WALLK = dict(shirt='#C3182F', shorts='#F1F3FB', sock='#C3182F', boot='#14161F')
def defender(dx, skin, hair, turn):
    k = dict(WALLK, skin=skin, hair=hair)
    b = leg((-9, 104), (-10, 146), (-9, 184), (-12, 191), k) + leg((9, 104), (10, 146), (9, 184), (12, 191), k)
    b += torso((-18, 52), (18, 52), (-11, 102), (11, 102), k) + arm((-18, 53), (-24, 80), (-6, 106), k) + arm((18, 53), (24, 80), (6, 106), k) + head((turn, 27), k, False, turn * 2)
    return f'<g transform="translate({dx} 0)">{b}</g>'
save('wall', 210, 200, ''.join(defender(x, s, h, t) for x, s, h, t in [(30, '#7A4B30', '#120D0A', 1), (80, '#E0AC84', '#7A4E22', -1), (130, '#B97C52', '#1B120C', 2), (180, '#EBC09C', '#38220F', -2)]), 2.6)

KEEP = dict(shirt='#B9F03A', shorts='#15181F', sock='#15181F', boot='#F1F3FB', skin='#E0AC84', hair='#3A2412', glove='#F7F8FC', long=True, number='#15181F')
def keeper(name, w, h, hips, sh, hd, legs, arms, tilt=0, back_arm=0, px=2.4):
    b = leg(hips[0], *legs[0], KEEP) + leg(hips[1], *legs[1], KEEP)
    far = arm(sh[back_arm], *arms[back_arm], KEEP)
    near = arm(sh[1 - back_arm], *arms[1 - back_arm], KEEP)
    save(name, w, h, far + b + torso(sh[0], sh[1], hips[0], hips[1], KEEP) + near + head(hd, KEEP, False, tilt), px)
keeper('keeper', 180, 200, ((79, 118), (101, 118)), ((71, 70), (109, 70)), (90, 44), [((62, 148), (60, 184), (52, 191)), ((118, 148), (120, 184), (128, 191))], [((52, 92), (42, 72)), ((128, 92), (138, 72))])
keeper('keeper-push', 180, 200, ((82, 122), (103, 126)), ((88, 74), (122, 84)), (116, 52), [((60, 148), (40, 180), (33, 189)), ((126, 142), (116, 182), (124, 191))], [((110, 62), (134, 44)), ((144, 74), (160, 56))], 18)
# full stretch to the right; mirrored for the other side
keeper('keeper-dive', 250, 130, ((104, 76), (108, 96)), ((156, 44), (164, 74)), (184, 50), [((72, 66), (38, 76), (28, 72)), ((76, 104), (48, 92), (40, 98))], [((188, 26), (218, 14)), ((196, 62), (226, 34))], 62)
print('figures')

# ---- ball
n = 320
yy, xx = np.mgrid[0:n, 0:n].astype(float)
u, v = (xx - n / 2 + .5) / (n / 2 - 2), (yy - n / 2 + .5) / (n / 2 - 2)
rr = np.hypot(u, v); z = np.sqrt(np.clip(1 - rr ** 2, 0, 1))
P = np.stack([u, v, z], -1)
phi = (1 + 5 ** .5) / 2
V = np.array([(0, a, b * phi) for a in (1, -1) for b in (1, -1)] + [(a, b * phi, 0) for a in (1, -1) for b in (1, -1)] + [(b * phi, 0, a) for a in (1, -1) for b in (1, -1)]); V /= np.linalg.norm(V[0])
F = np.array([(a, b, c) for a in (1, -1) for b in (1, -1) for c in (1, -1)] + [(0, a / phi, b * phi) for a in (1, -1) for b in (1, -1)] + [(a / phi, b * phi, 0) for a in (1, -1) for b in (1, -1)] + [(b * phi, 0, a / phi) for a in (1, -1) for b in (1, -1)]); F /= np.linalg.norm(F[0], axis=0) if False else np.linalg.norm(F, axis=1)[:, None]
c, s_ = math.cos(.42), math.sin(.42); M = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]) @ np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]])
dp = np.sort(P @ (V @ M).T, -1); df = np.sort(P @ (F @ M).T, -1)
pent, hexa = dp[..., -1], df[..., -1] * 1.0267
edge = np.minimum(np.abs(pent - hexa), np.where(hexa > pent, (df[..., -1] - df[..., -2]) * .8, 9))
base = np.where((pent > hexa)[..., None], [26, 29, 40], [244, 246, 250]).astype(float)
seam = np.clip((.012 - edge) / .012, 0, 1)[..., None]
base = base * (1 - seam) + np.array([104, 110, 128]) * seam
light = np.clip(u * -.45 + v * -.62 + z * .64, 0, 1)
shade = (.34 + .74 * light)[..., None]
col = np.clip(base * shade + 255 * (light ** 26)[..., None] * .5, 0, 255)
alpha = np.clip((1 - rr) * (n / 2), 0, 1) * 255
Image.fromarray(np.dstack([col, alpha]).astype('uint8'), 'RGBA').resize((160, 160), Image.LANCZOS).save(os.path.join(OUT, 'ball.png'))

# ---- soft shadow and the bulge of the net
g = np.exp(-((np.mgrid[0:64, 0:160][1] - 79.5) / 42) ** 2 - ((np.mgrid[0:64, 0:160][0] - 31.5) / 15) ** 2)
Image.fromarray(np.dstack([np.zeros((64, 160, 3)), g * 190]).astype('uint8'), 'RGBA').save(os.path.join(OUT, 'shadow.png'))
b = ''
for i in range(-6, 7):
    for horizontal in (0, 1):
        pts = []
        for j in range(-24, 25):
            x, y = (j / 24 * 90, i * 15) if horizontal else (i * 15, j / 24 * 90)
            r = math.hypot(x, y); pull = 1 - .42 * math.exp(-(r / 44) ** 2)
            pts.append((100 + x * pull, 100 + y * pull))
        b += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + '" fill="none" stroke="#FFFFFF" stroke-width="1.5"/>'
buf = io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">{b}</svg>'.encode()))
net = np.array(Image.open(buf).convert('RGBA')).astype(float)
d = np.hypot(*(np.mgrid[0:200, 0:200] - 99.5)) / 92
net[..., 3] *= np.clip(1 - d ** 2, 0, 1)
Image.fromarray(net.astype('uint8'), 'RGBA').save(os.path.join(OUT, 'net.png'))

# ---- the ground at night
def ground(name, W, H, LINE, goal, back, rows, horizon, lines, boards, seed, near_):
    k = 3; w, h = W * k, H * k; gl = LINE * k
    rnd = np.random.default_rng(seed)
    img = Image.new('RGB', (w, h), '#04060E'); d = ImageDraw.Draw(img)
    # two tiers of people, out of focus
    for r in range(rows):
        y = (horizon + r * (LINE - 14 - horizon) / rows) * k
        size = (1.5 + r / rows * 1.5) * k * (1 if near_ else .7)
        lit = .38 + .5 * r / rows
        x = rnd.uniform(-size, 0)
        while x < w:
            c_ = np.array([(196, 28, 48), (236, 238, 246), (52, 84, 190), (30, 34, 52), (30, 34, 52), (70, 78, 104), (120, 128, 150)][rnd.integers(7)]) * lit * rnd.uniform(.6, 1)
            sk = np.array([(222, 178, 140), (150, 100, 70), (190, 140, 104)][rnd.integers(3)]) * lit
            yj = y + rnd.uniform(-1, 1) * k
            d.ellipse([x, yj, x + size * 1.9, yj + size * 2.6], fill=tuple(int(q) for q in c_))
            d.ellipse([x + size * .5, yj - size * .9, x + size * 1.4, yj + size * .1], fill=tuple(int(q) for q in sk))
            x += size * rnd.uniform(1.9, 2.5)
    mid = (horizon + (LINE - 14 - horizon) * .46) * k
    d.rectangle([0, mid, w, mid + 4 * k], fill='#0B1024')
    img = img.filter(ImageFilter.GaussianBlur(1.5 * k * .8)); d = ImageDraw.Draw(img)
    # advertising boards
    bh = boards[1]
    d.rectangle([0, gl - bh * k, w, gl], fill='#0C1640'); d.rectangle([0, gl - bh * k, w, gl - bh * k + 2], fill='#4E6BE0')
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(bh * k * .56))
    for x in boards[0]: d.text((x * k, gl - bh * k * .48), 'SCORED', font=f, fill='#C7D4FF', anchor='mm')
    a = np.array(img).astype(float)
    # grass: mown bands that narrow with distance, blades as noise, light pooled in the middle
    yy = np.arange(gl, h); depth = np.minimum(1, (yy - gl) / ((180 if near_ else 342) * k))
    dist = 1 / (depth + .16)
    band = (np.floor(dist * 2.6) % 2)
    near, far_ = np.array([20, 78, 40.]), np.array([46, 138, 66.])
    g_ = far_ + (near - far_) * (depth ** .7)[:, None] + (band * 11 - 4)[:, None]
    px = np.repeat(g_[:, None, :], w, 1)
    noise = rnd.normal(0, 1, (h - gl, w)); soft = np.array(Image.fromarray((noise * 40 + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))).astype(float) - 128
    px += (soft * (.25 + .75 * depth)[:, None] * .55)[..., None]
    pool = np.exp(-((np.arange(w) - w / 2) / (w * .62)) ** 2)[None, :] * (1 - .25 * depth[:, None])
    a[gl:] = px * (.62 + .46 * pool)[..., None]
    img = Image.fromarray(a.clip(0, 255).astype('uint8')).convert('RGBA')
    # chalk, net and frame, drawn large and then shrunk
    L, R, T = goal; bl, br, bt, bb = back
    s = ''.join(f'<path d="{p}" fill="none" stroke="#F3F7F2" stroke-opacity=".8" stroke-width="{sw}"/>' for p, sw in lines)
    s += f'<path d="M{L} {T} L{bl} {bt} H{br} L{R} {T} V{LINE} L{br} {bb} H{bl} L{L} {LINE} Z" fill="#03050C" opacity=".42"/>'
    st = 'fill="none" stroke="#FFFFFF"'; nx = round((br - bl) / (8 if near_ else 5)); ny = round((bb - bt) / (8 if near_ else 5))
    sag = 3 if near_ else 1.5
    s += f'<path {st} stroke-opacity=".34" stroke-width=".55" d="' + ''.join(f'M{bl+(br-bl)*i/nx:.1f} {bt} V{bb} M{bl+(br-bl)*i/nx:.1f} {bt} L{L+(R-L)*i/nx:.1f} {T} ' for i in range(nx + 1)) + ''.join(f'M{bl} {bt+(bb-bt)*i/ny:.1f} Q{(bl+br)/2} {bt+(bb-bt)*i/ny+sag:.1f} {br} {bt+(bb-bt)*i/ny:.1f} M{L} {T+(LINE-T)*i/ny:.1f} L{bl} {bt+(bb-bt)*i/ny:.1f} M{R} {T+(LINE-T)*i/ny:.1f} L{br} {bt+(bb-bt)*i/ny:.1f} ' for i in range(ny + 1)) + '"/>'
    t = 5.2 if near_ else 3
    s += f'<path d="M{L} {LINE} V{T} H{R} V{LINE}" fill="none" stroke="#8D96AE" stroke-width="{t}" stroke-linejoin="round"/><path d="M{L-.8} {LINE} V{T-.8} H{R-.8} V{LINE}" fill="none" stroke="#FFFFFF" stroke-width="{t*.62}" stroke-linejoin="round"/>'
    for x in (W * .08, W * .92):
        s += f'<radialGradient id="f{int(x)}"><stop offset="0" stop-color="#FFF" stop-opacity=".95"/><stop offset=".12" stop-color="#E5EDFF" stop-opacity=".55"/><stop offset="1" stop-color="#A9C0FF" stop-opacity="0"/></radialGradient><circle cx="{x}" cy="{horizon - 24}" r="{W*.3}" fill="url(#f{int(x)})"/>'
    over = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{s}</svg>'.encode(), output_width=w, output_height=h))).convert('RGBA')
    img.alpha_composite(over)
    img.convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=86, optimize=True)

def down(path, by): # moves every y in a path
    out, n, cmd = [], 0, 'M'
    for tok in re.findall(r'[A-Z]|-?[\d.]+', path):
        if tok.isalpha(): cmd, n = tok, 0; out.append(tok); continue
        isy = cmd == 'V' or (cmd in 'MLQ' and n % 2 == 1) or (cmd == 'A' and n % 7 == 6)
        out.append(str(float(tok) + by) if isy else tok); n += 1
    return ' '.join(out)
U, V = 180, 112  # how much further down the goal line sits than in the first version
ground('stadium', 340, 760, 150 + U, (34, 306, 52 + U), (54, 286, 66 + U, 138 + U), 17, 62,
       [(down(p, U), w) for p, w in [('M0 150 H340', 2), ('M56 150 L32 184 H308 L284 150', 2), ('M22 150 L-34 234 H374 L318 150', 2.4), ('M118 234 Q170 266 222 234', 2.4)]], ((96, 170, 244), 15), 4, True)
ground('stadium-far', 340, 760, 118 + V, (104, 236, 68 + V), (114, 226, 75 + V, 112 + V), 22, 62,
       [(down(p, V), w) for p, w in [('M0 118 H340', 1.4), ('M114 118 L104 140 H236 L226 118', 1.4), ('M76 118 L38 192 H302 L264 118', 1.6), ('M134 192 Q170 216 206 192', 1.6), ('M-20 408 H360', 2.2), ('M74 408 A96 34 0 1 0 266 408 A96 34 0 1 0 74 408', 2.2), ('M168 408 H172', 4)]], ((44, 296), 10), 9, False)
