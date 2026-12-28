"""Draws the free-kick sprites (assets/kick/*.png). Run: python3 scripts/kickart.py  (needs cairosvg)."""
import math, os, random, cairosvg

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'kick')
OUTLINE = '#0B0E18'

def save(name, w, h, body, scale=4):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
    cairosvg.svg2png(bytestring=svg.encode(), write_to=os.path.join(OUT, name + '.png'), output_width=w * scale, output_height=h * scale)

def limb(pts, width, colour):
    d = 'M' + ' L'.join(f'{x} {y}' for x, y in pts)
    base = f'fill="none" stroke-linecap="round" stroke-linejoin="round" d="{d}"'
    return f'<path {base} stroke="{OUTLINE}" stroke-width="{width + 1.6}"/><path {base} stroke="{colour}" stroke-width="{width}"/>'

def shape(d, fill):
    return f'<path d="{d}" fill="{fill}" stroke="{OUTLINE}" stroke-width="0.9" stroke-linejoin="round"/>'

def boot(x, y, angle=0, colour='#FF5A36'):
    return f'<g transform="translate({x} {y}) rotate({angle})">{shape("M-4 -3 Q4 -5 7 0 Q8 3 4 3 L-4 3 Z", colour)}</g>'

def leg(hip, knee, foot, skin, sock, angle=0, boots='#FF5A36'):
    mid = ((knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2)
    return limb([hip, knee, mid], 8.5, skin) + limb([mid, foot], 7.5, sock) + boot(foot[0], foot[1] + 2, angle, boots)

def arm(shoulder, elbow, hand, shirt, skin, glove=None):
    g = f'<circle cx="{hand[0]}" cy="{hand[1]}" r="{4.6 if glove else 3}" fill="{glove or skin}" stroke="{OUTLINE}" stroke-width="0.9"/>'
    return limb([elbow, hand], 5.6, glove and shirt or skin) + limb([shoulder, elbow], 7.6, shirt) + g

def head(x, y, skin, hair, back=False):
    s = f'<rect x="{x-3.5}" y="{y+6}" width="7" height="8" fill="{skin}"/><ellipse cx="{x}" cy="{y}" rx="9" ry="10" fill="{skin}" stroke="{OUTLINE}" stroke-width="0.9"/>'
    if back:
        s += shape(f'M{x-9} {y+2} Q{x-11} {y-12} {x} {y-11} Q{x+11} {y-12} {x+9} {y+2} Q{x+6} {y+8} {x} {y+7} Q{x-6} {y+8} {x-9} {y+2} Z', hair)
    else:
        s += shape(f'M{x-9} {y-1} Q{x-10} {y-12} {x} {y-11} Q{x+10} {y-12} {x+9} {y-1} Q{x+5} {y-7} {x} {y-6} Q{x-5} {y-7} {x-9} {y-1} Z', hair)
        s += f'<circle cx="{x-3.2}" cy="{y}" r="1.1" fill="{OUTLINE}"/><circle cx="{x+3.2}" cy="{y}" r="1.1" fill="{OUTLINE}"/>'
    return s

def torso(cx, top, shirt, shade, number=None):
    s = shape(f'M{cx-13} {top} Q{cx} {top-4} {cx+13} {top} L{cx+10} {top+30} Q{cx} {top+33} {cx-10} {top+30} Z', shirt)
    s += f'<path d="M{cx+5} {top} L{cx+13} {top} L{cx+10} {top+30} L{cx+4} {top+31} Z" fill="{shade}" opacity="0.55"/>'
    if number:
        s += f'<text x="{cx}" y="{top+22}" font-family="DejaVu Sans" font-size="15" font-weight="bold" text-anchor="middle" fill="{shade}">{number}</text>'
    return s

def shorts(cx, top, colour):
    return shape(f'M{cx-10} {top} L{cx+10} {top} L{cx+12} {top+15} L{cx+2} {top+16} L{cx} {top+8} L{cx-2} {top+16} L{cx-12} {top+15} Z', colour)

SHIRT, SHADE = '#F4F6FF', '#2746C7'
def kicker(name, legs, arms, lean=0):
    b = ''.join(leg((30 + dx, 62), k, f, '#C98E63', '#2746C7', a) for dx, k, f, a in legs)
    b += f'<g transform="rotate({lean} 30 60)">' + shorts(30, 56, '#1B2F8F') + torso(30, 28, SHIRT, SHADE, '10')
    b += ''.join(arm(s, e, h, SHIRT, '#C98E63') for s, e, h in arms) + head(30, 16, '#C98E63', '#20140C', back=True) + '</g>'
    save(name, 72, 100, f'<g transform="translate(6 0)">{b}</g>')

kicker('kicker', [(-6, (22, 79), (19, 93), 0), (6, (38, 79), (41, 93), 0)], [((18, 32), (11, 44), (10, 55)), ((42, 32), (49, 44), (50, 55))])
kicker('kicker-strike', [(-6, (23, 80), (22, 93), 0), (6, (46, 70), (55, 68), -35)], [((18, 32), (6, 38), (3, 28)), ((42, 32), (52, 42), (55, 52))], -10)
kicker('kicker-joy', [(-6, (22, 79), (18, 92), 0), (6, (38, 79), (42, 92), 0)], [((18, 32), (8, 20), (7, 6)), ((42, 32), (52, 20), (53, 6))])

def defender(x, skin, hair):
    b = leg((x - 5, 60), (x - 7, 77), (x - 7, 92), skin, '#B3132F', 0, '#111111') + leg((x + 5, 60), (x + 7, 77), (x + 7, 92), skin, '#B3132F', 0, '#111111')
    b += torso(x, 27, '#E0243F', '#8E0F26') + shorts(x, 55, '#F4F6FF')
    b += arm((x - 11, 31), (x - 14, 45), (x - 3, 56), '#E0243F', skin) + arm((x + 11, 31), (x + 14, 45), (x + 3, 56), '#E0243F', skin)
    return b + head(x, 15, skin, hair)

save('wall', 116, 100, '<g transform="translate(3 0)">' + ''.join(defender(x, s, h) for x, s, h in [(16, '#8D5A3B', '#15100C'), (42, '#E7B48C', '#B5782F'), (68, '#C98E63', '#20140C'), (94, '#F0C4A0', '#4A2C17')]) + '</g>')

K, KD, SKIN = '#C6F432', '#6E9312', '#E7B48C'
def keeper_ready():
    b = leg((34, 56), (27, 72), (25, 90), SKIN, '#20242E', 0, '#111111') + leg((46, 56), (53, 72), (55, 90), SKIN, '#20242E', 0, '#111111')
    b += shorts(40, 50, '#20242E') + torso(40, 23, K, KD, '1')
    b += arm((28, 27), (15, 36), (9, 27), K, SKIN, '#FFFFFF') + arm((52, 27), (65, 36), (71, 27), K, SKIN, '#FFFFFF')
    save('keeper', 80, 96, b + head(40, 11, SKIN, '#3A2412'))
keeper_ready()
# full stretch to the right; mirrored in the app for the other side
dive = leg((34, 36), (20, 44), (6, 47), SKIN, '#20242E', 100, '#111111') + leg((38, 40), (27, 55), (14, 60), SKIN, '#20242E', 120, '#111111')
dive += '<g transform="translate(34 40) rotate(72) translate(-40 -52)">' + shorts(40, 50, '#20242E') + torso(40, 23, K, KD, '1')
dive += arm((29, 27), (27, 10), (33, -6), K, SKIN, '#FFFFFF') + arm((51, 27), (54, 10), (45, -8), K, SKIN, '#FFFFFF') + head(40, 12, SKIN, '#3A2412') + '</g>'
save('keeper-dive', 110, 76, f'<g transform="translate(8 2)">{dive}</g>')

pent = lambda cx, cy, r, a0=-90: 'M' + ' L'.join(f'{cx + r*math.cos(math.radians(a0 + 72*i)):.2f} {cy + r*math.sin(math.radians(a0 + 72*i)):.2f}' for i in range(5)) + 'Z'
ball = '<defs><radialGradient id="g" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.65" stop-color="#E4E8F2"/><stop offset="1" stop-color="#8F98AE"/></radialGradient><clipPath id="c"><circle cx="20" cy="20" r="18.6"/></clipPath></defs>'
ball += '<circle cx="20" cy="20" r="19" fill="url(#g)" stroke="#161A26" stroke-width="1.4"/><g clip-path="url(#c)" fill="#1A1F2E" stroke="#59617A" stroke-width="0.8">'
ball += f'<path d="{pent(20, 20, 6.4)}"/>'
for i in range(5):
    a = math.radians(-90 + 72 * i)
    ball += f'<path d="{pent(20 + 18*math.cos(a), 20 + 18*math.sin(a), 5.6, 90 + 72*i)}"/><path fill="none" d="M{20 + 6.4*math.cos(a):.2f} {20 + 6.4*math.sin(a):.2f} L{20 + 13*math.cos(a):.2f} {20 + 13*math.sin(a):.2f}"/>'
save('ball', 40, 40, ball + '</g>')

# the stadium, 340 x 330
random.seed(4)
W, H, LINE, TOP, L, R = 340, 330, 150, 52, 34, 306
s = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050816"/><stop offset="1" stop-color="#1B2450"/></linearGradient>'
s += '<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7A3D"/><stop offset="1" stop-color="#0E4A27"/></linearGradient>'
s += '<radialGradient id="glow"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.25" stop-color="#BFD4FF" stop-opacity="0.45"/><stop offset="1" stop-color="#BFD4FF" stop-opacity="0"/></radialGradient></defs>'
s += f'<rect width="{W}" height="{LINE}" fill="url(#sky)"/>'
for row in range(11):
    y = 40 + row * 9
    s += f'<rect x="0" y="{y+3}" width="{W}" height="6" fill="#0A0F24" opacity="0.6"/>'
    for i in range(52):
        x = i * 6.7 + random.uniform(-1.5, 1.5) + (row % 2) * 3
        c = random.choice(['#E0243F', '#F4F6FF', '#3E66E8', '#F2B705', '#8A93B5', '#4A5274', '#4A5274'])
        s += f'<circle cx="{x:.1f}" cy="{y + random.uniform(-1, 1):.1f}" r="2.1" fill="{c}" opacity="{random.uniform(0.35, 0.8):.2f}"/>'
for x in (30, 310):
    s += f'<circle cx="{x}" cy="20" r="46" fill="url(#glow)"/>' + ''.join(f'<circle cx="{x + dx}" cy="{16 + dy}" r="2.6" fill="#FFFFFF"/>' for dx in (-12, -4, 4, 12) for dy in (0, 8))
s += f'<rect x="0" y="{LINE-17}" width="{W}" height="17" fill="#101A45"/>'
s += ''.join(f'<text x="{x}" y="{LINE-5}" font-family="DejaVu Sans" font-size="10" font-weight="bold" text-anchor="middle" fill="#9FB4FF">SCORED</text>' for x in (96, 170, 244))
s += f'<rect x="0" y="{LINE}" width="{W}" height="{H-LINE}" fill="url(#grass)"/>'
y, band = LINE, 9
while y < H:
    s += f'<rect x="0" y="{y}" width="{W}" height="{band}" fill="#FFFFFF" opacity="0.05"/>'
    y += band * 2; band *= 1.32
chalk = 'fill="none" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="2"'
s += f'<path {chalk} d="M0 {LINE} H{W} M{L+22} {LINE} L{L-2} {LINE+34} H{R+2} L{R-22} {LINE} M22 {LINE} L-34 {LINE+84} H{W+34} L{W-22} {LINE} M118 {LINE+84} Q170 {LINE+116} 222 {LINE+84}"/>'
# goal: back net, sides, then the frame
bl, br, bt, bb = L + 20, R - 20, TOP + 14, LINE - 12
net = 'stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="0.7" fill="none"'
s += f'<path d="M{L} {TOP} L{bl} {bt} H{br} L{R} {TOP} V{LINE} L{br} {bb} H{bl} L{L} {LINE} Z" fill="#02040C" opacity="0.45"/>'
s += f'<path {net} d="' + ''.join(f'M{x} {bt} V{bb} M{x} {bt} L{L + (x-bl)*(R-L)/(br-bl):.1f} {TOP} ' for x in range(bl, br + 1, 10)) + ''.join(f'M{bl} {y} H{br} ' for y in range(bt, bb + 1, 9)) + '"/>'
for k in range(0, 11):
    t = k / 10
    s += f'<path {net} d="M{L} {TOP + t*(LINE-TOP):.1f} L{bl} {bt + t*(bb-bt):.1f} M{R} {TOP + t*(LINE-TOP):.1f} L{br} {bt + t*(bb-bt):.1f}"/>'
frame = f'M{L} {LINE} V{TOP} H{R} V{LINE}'
s += f'<path d="{frame}" fill="none" stroke="#05070F" stroke-width="8.5" stroke-linejoin="round"/><path d="{frame}" fill="none" stroke="#F4F6FF" stroke-width="5.5" stroke-linejoin="round"/>'
save('stadium', W, H, s, 3)

# the long view for a shot from the halfway line: the same ground, further away, with the whole half in front
random.seed(9)
W, H = 340, 460
GY = 118  # goal line
CX = W / 2
s = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03040D"/><stop offset="1" stop-color="#1B2450"/></linearGradient>'
s += '<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7A3D"/><stop offset="1" stop-color="#0C3F21"/></linearGradient>'
s += '<radialGradient id="glow"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.25" stop-color="#BFD4FF" stop-opacity="0.45"/><stop offset="1" stop-color="#BFD4FF" stop-opacity="0"/></radialGradient></defs>'
s += f'<rect width="{W}" height="{GY}" fill="url(#sky)"/>'
for row in range(12):
    y = 34 + row * 6
    for i in range(72):
        x = i * 4.8 + random.uniform(-1, 1) + (row % 2) * 2
        c = random.choice(['#E0243F', '#F4F6FF', '#3E66E8', '#F2B705', '#8A93B5', '#4A5274', '#4A5274'])
        s += f'<circle cx="{x:.1f}" cy="{y + random.uniform(-.7, .7):.1f}" r="1.4" fill="{c}" opacity="{random.uniform(0.35, 0.85):.2f}"/>'
for x in (26, 314):
    s += f'<circle cx="{x}" cy="16" r="36" fill="url(#glow)"/>' + ''.join(f'<circle cx="{x + dx}" cy="{13 + dy}" r="1.8" fill="#FFFFFF"/>' for dx in (-9, -3, 3, 9) for dy in (0, 6))
s += f'<rect x="0" y="{GY-11}" width="{W}" height="11" fill="#101A45"/>'
s += ''.join(f'<text x="{x}" y="{GY-3}" font-family="DejaVu Sans" font-size="7" font-weight="bold" text-anchor="middle" fill="#9FB4FF">SCORED</text>' for x in (44, 296))
s += f'<rect x="0" y="{GY}" width="{W}" height="{H-GY}" fill="url(#grass)"/>'
y, band = GY, 8
while y < H:
    s += f'<rect x="0" y="{y}" width="{W}" height="{band:.1f}" fill="#FFFFFF" opacity="0.05"/>'
    y += band * 2; band *= 1.25
chalk = 'fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.6"'
s += f'<path {chalk} d="M0 {GY} H{W} M114 {GY} L104 {GY+22} H236 L226 {GY} M76 {GY} L38 {GY+74} H302 L264 {GY} M134 {GY+74} Q170 {GY+98} 206 {GY+74} M-20 {H-52} H{W+20}"/>'
s += f'<ellipse cx="{CX}" cy="{H-52}" rx="96" ry="34" {chalk}/><circle cx="{CX}" cy="{H-52}" r="3" fill="#FFFFFF"/>'
L, R, TOP = CX - 66, CX + 66, 68
bl, br, bt, bb = int(L + 10), int(R - 10), TOP + 7, GY - 6
net = 'stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="0.5" fill="none"'
s += f'<path d="M{L} {TOP} L{bl} {bt} H{br} L{R} {TOP} V{GY} L{br} {bb} H{bl} L{L} {GY} Z" fill="#02040C" opacity="0.5"/>'
s += f'<path {net} d="' + ''.join(f'M{x} {bt} V{bb} ' for x in range(bl, br + 1, 7)) + ''.join(f'M{bl} {y} H{br} ' for y in range(bt, bb + 1, 6)) + '"/>'
frame = f'M{L} {GY} V{TOP} H{R} V{GY}'
s += f'<path d="{frame}" fill="none" stroke="#05070F" stroke-width="5.4" stroke-linejoin="round"/><path d="{frame}" fill="none" stroke="#F4F6FF" stroke-width="3.4" stroke-linejoin="round"/>'
save('stadium-far', W, H, s, 3)
