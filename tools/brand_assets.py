"""Draw the channel's brand assets in code (free, editable, reproducible).

Run with the shared Python 3.12 (needs Pillow):
    C:\\Users\\User\\AppData\\Local\\Programs\\Python\\Python312\\python.exe tools\\brand_assets.py

Outputs (brand/): avatar.png, banner.png, watermark.png, look_card.png, signature.wav
"""
import math
import os
import struct
import wave

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(ROOT, "brand")
FONT = os.path.join(BRAND, "fonts", "Montserrat.ttf")

RED = "#D8332B"
TEAL = "#1E6E78"
GOLD = "#F2A93B"
CREAM = "#FFE7B8"
STEEL = "#142235"
INK = "#1b1a20"

NAME = "STRANGE GAUGE"
TAGLINE = "The strange fix had a clever reason."


def font(size, weight="ExtraBold"):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def hexcol(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(c1, c2, u):
    a, b = hexcol(c1), hexcol(c2)
    return tuple(int(round(a[i] + (b[i] - a[i]) * u)) for i in range(4))


def vgrad(w, h, top, bottom):
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=mix(top, bottom, y / max(1, h - 1)))
    return img


def draw_mark(img, cx, cy, size, bg=True):
    """The channel mark: cream loop + tail, signal-red lamp, brass-gold node."""
    d = ImageDraw.Draw(img)
    s = size / 800.0
    if bg:
        d.rounded_rectangle([cx - 400 * s, cy - 400 * s, cx + 400 * s, cy + 400 * s], radius=176 * s, fill=hexcol(STEEL))
    # tail: from lower-left into the loop
    pts = []
    for i in range(24):
        u = i / 23.0
        x = 118 + (300 - 118) * u
        y = 664 + (520 - 664) * (u ** 1.2)
        pts.append((cx + (x - 400) * s, cy + (y - 400) * s))
    d.line(pts, fill=hexcol(CREAM), width=int(62 * s), joint="curve")
    for p in (pts[0], pts[-1]):
        r = 31 * s
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=hexcol(CREAM))
    # loop ring
    r = 168 * s
    w = int(62 * s)
    d.ellipse([cx - r - w / 2, cy - 8 * s - r - w / 2, cx + r + w / 2, cy - 8 * s + r + w / 2], outline=hexcol(CREAM), width=w)
    # centre lamp
    r = 62 * s
    d.ellipse([cx - r, cy - 8 * s - r, cx + r, cy - 8 * s + r], fill=hexcol(RED))
    # node on top of the loop
    nx, ny = cx, cy - 8 * s - 168 * s
    r = 44 * s
    d.ellipse([nx - r, ny - r, nx + r, ny + r], fill=hexcol(GOLD), outline=hexcol(STEEL), width=max(2, int(10 * s)))


def avatar():
    img = Image.new("RGBA", (800, 800), hexcol(STEEL))
    draw_mark(img, 400, 404, 690, bg=False)
    # subtle ring so the circle crop reads
    d = ImageDraw.Draw(img)
    d.ellipse([36, 36, 764, 764], outline=hexcol(TEAL), width=10)
    img.convert("RGB").save(os.path.join(BRAND, "avatar.png"))
    return img.convert("RGB")


def banner():
    W, H = 2560, 1440
    img = vgrad(W, H, STEEL, "#0f3a45").convert("RGBA")
    d = ImageDraw.Draw(img)
    # glowing horizon band (gold light shape)
    for i in range(220):
        u = 1 - i / 220.0
        d.line([(0, 930 + i), (W, 930 + i)], fill=mix("#0f3a45", GOLD, 0.62 * u * u))
    # rail line crossing the lower part
    for off, col, wd in ((0, CREAM, 10), (-26, TEAL, 8), (26, RED, 8)):
        pts = []
        for i in range(60):
            u = i / 59.0
            x = -40 + (W + 80) * u
            y = 1180 + 60 * math.sin(u * math.pi * 1.4 + 0.4) + off
            pts.append((x, y))
        d.line(pts, fill=hexcol(col), width=wd)
    # safe area 1546 x 423 centred -> x 507..2053, y 508..931
    draw_mark(img, 640, 700, 300)
    f1 = font(112, "ExtraBold")
    f2 = font(54, "SemiBold")
    d.text((850, 548), "STRANGE", font=f1, fill=hexcol(CREAM))
    d.text((850, 670), "GAUGE", font=f1, fill=hexcol(GOLD))
    d.text((852, 820), TAGLINE, font=f2, fill=hexcol(CREAM, 230))
    img.convert("RGB").save(os.path.join(BRAND, "banner.png"))
    return img.convert("RGB")


def watermark():
    W, H = 900, 180
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_mark(img, 92, 90, 168)
    d = ImageDraw.Draw(img)
    f = font(58, "ExtraBold")
    text = NAME
    d.text((190, 56), text, font=f, fill=hexcol(CREAM, 190), stroke_width=4, stroke_fill=hexcol(STEEL, 160))
    img.save(os.path.join(BRAND, "watermark.png"))
    return img


def mood_panel(d, x, y, w, h, c1, c2, accent, shape, label):
    d.rounded_rectangle([x, y, x + w, y + h], radius=22, fill=hexcol(c1), outline=hexcol("#000000", 60), width=2)
    # diagonal/sky gradient area in c2
    for i in range(h // 2):
        d.line([(x + 2, y + i), (x + w - 2, y + i)], fill=mix(c1, c2, 0.85 * (1 - i / (h / 2))))
    if shape == "band":
        d.polygon([(x + w * .15, y + h * .30), (x + w * .55, y + h * .30), (x + w * .85, y + h * .62), (x + w * .45, y + h * .62)], fill=hexcol(CREAM, 190))
        d.ellipse([x + w * .60, y + h * .48, x + w * .72, y + h * .60], fill=hexcol(accent))
    elif shape == "rim":
        d.rectangle([x + 2, y + h * .38, x + w - 2, y + h * .44], fill=hexcol(GOLD, 210))
        d.ellipse([x + w * .42, y + h * .30, x + w * .58, y + h * .46], fill=hexcol(CREAM, 230))
    elif shape == "cone":
        d.ellipse([x + w * .72, y + h * .12, x + w * .82, y + h * .22], fill=hexcol(GOLD, 235))
        d.polygon([(x + w * .72, y + h * .22), (x + w * .82, y + h * .22), (x + w * .56, y + h * .78), (x + w * .98, y + h * .78)], fill=hexcol(GOLD, 90))
        d.rectangle([x + w * .38, y + h * .52, x + w * .48, y + h * .60], fill=hexcol(GOLD, 230))
    elif shape == "firebox":
        d.ellipse([x + w * .22, y + h * .42, x + w * .56, y + h * .78], fill=hexcol(GOLD, 130))
        d.polygon([(x + w * .62, y + h * .10), (x + w * .74, y + h * .10), (x + w * .88, y + h * .72), (x + w * .52, y + h * .72)], fill=hexcol(CREAM, 115))
    d.text((x + 18, y + h - 52), label, font=font(26, "Bold"), fill=hexcol(CREAM))


def look_card_sheet():
    W, H = 1600, 2300
    img = Image.new("RGBA", (W, H), hexcol(STEEL))
    d = ImageDraw.Draw(img)
    d.text((70, 56), "LOOK CARD", font=font(86, "ExtraBold"), fill=hexcol(CREAM))
    d.text((72, 164), "Strange Gauge  ·  railways & mountain engineering  ·  drawn in code", font=font(34, "SemiBold"), fill=hexcol(GOLD))
    # palette chips
    chips = [("Signal Red", RED, "main"), ("Rail Teal", TEAL, "main"), ("Brass Gold", GOLD, "accent"), ("Lantern Cream", CREAM, "warm light"), ("Night Steel", STEEL, "cool shadow")]
    x0, y0, cw, ch, gap = 70, 240, 270, 210, 26
    for i, (n, hx, role) in enumerate(chips):
        x = x0 + i * (cw + gap)
        d.rounded_rectangle([x, y0, x + cw, y0 + ch], radius=20, fill=hexcol(hx), outline=hexcol("#ffffff", 70), width=2)
        tc = STEEL if hx in (CREAM, GOLD) else CREAM
        d.text((x + 16, y0 + 122), n, font=font(27, "Bold"), fill=hexcol(tc))
        d.text((x + 16, y0 + 162), hx.upper() + "  ·  " + role, font=font(18, "SemiBold"), fill=hexcol(tc))
    # moods
    d.text((70, 500), "MOODS — colour pair, accent, light shape", font=font(46, "ExtraBold"), fill=hexcol(CREAM))
    moods = [
        ("Day · snow valley", STEEL, TEAL, RED, "band"),
        ("Golden hour · hill line", TEAL, GOLD, CREAM, "rim"),
        ("Night · tunnel portal", STEEL, TEAL, GOLD, "cone"),
        ("Interior · cab / shed", STEEL, GOLD, RED, "firebox"),
    ]
    pw = 345
    for i, (label, c1, c2, acc, shape) in enumerate(moods):
        mood_panel(d, 70 + i * (pw + 25), 580, pw, 430, c1, c2, acc, shape, label)
    # props row (simple silhouettes in palette)
    d.text((70, 1070), "THREE BIG PROPS (character scale ≈ 1.72 m)", font=font(46, "ExtraBold"), fill=hexcol(CREAM))
    py = 1150
    # water tower
    px = 140
    d.rectangle([px, py, px + 260, py + 150], fill=hexcol(TEAL), outline=hexcol(CREAM), width=6)
    d.rectangle([px + 60, py + 150, px + 80, py + 380], fill=hexcol(TEAL))
    d.rectangle([px + 180, py + 150, px + 200, py + 380], fill=hexcol(TEAL))
    d.line([(px + 60, py + 250), (px + 200, py + 360)], fill=hexcol(TEAL), width=10)
    d.line([(px + 200, py + 250), (px + 60, py + 360)], fill=hexcol(TEAL), width=10)
    d.ellipse([px + 200, py + 60, px + 250, py + 110], fill=hexcol(RED))
    d.text((px, py + 400), "1 · Water tower  ~8 m", font=font(28, "SemiBold"), fill=hexcol(CREAM))
    # semaphore signal
    px = 640
    d.rectangle([px + 120, py + 60, px + 142, py + 380], fill=hexcol(CREAM))
    d.rectangle([px + 60, py + 60, px + 240, py + 110], fill=hexcol(RED), outline=hexcol(STEEL), width=4)
    d.rectangle([px + 120, py + 68, px + 140, py + 102], fill=hexcol(CREAM))
    d.ellipse([px + 116, py + 36, px + 146, py + 66], fill=hexcol(GOLD))
    d.text((px, py + 400), "2 · Semaphore signal  ~6.5 m", font=font(28, "SemiBold"), fill=hexcol(CREAM))
    # locomotive front
    px = 1130
    d.rounded_rectangle([px + 40, py + 130, px + 300, py + 380], radius=30, fill=hexcol(TEAL), outline=hexcol(INK), width=8)
    d.rectangle([px + 130, py + 40, px + 210, py + 150], fill=hexcol(INK))
    d.rectangle([px + 150, py + 70, px + 190, py + 130], fill=hexcol(CREAM, 220))
    d.ellipse([px + 100, py + 190, px + 170, py + 260], fill=hexcol(CREAM), outline=hexcol(INK), width=6)
    d.rectangle([px + 20, py + 340, px + 320, py + 380], fill=hexcol(RED))
    d.rectangle([px + 130, py + 290, px + 210, py + 325], fill=hexcol(GOLD))
    d.text((px - 10, py + 400), "3 · Locomotive front  ~3.2 m", font=font(28, "SemiBold"), fill=hexcol(CREAM))
    # compositions
    d.text((70, 1640), "COMPOSITIONS 9:16 (character 30–55 % of frame height)", font=font(46, "ExtraBold"), fill=hexcol(CREAM))
    cw2, ch2 = 380, 676
    for i in range(3):
        x = 110 + i * (cw2 + 90)
        y = 1720
        d.rounded_rectangle([x, y, x + cw2, y + ch2], radius=36, fill=hexcol("#0b1a2a"), outline=hexcol(CREAM, 140), width=5)
        if i == 0:  # vertical climb
            d.polygon([(x + 10, y + ch2 * .55), (x + cw2 * .55, y + 30), (x + cw2 - 10, y + ch2 * .40), (x + cw2 - 10, y + ch2 - 10), (x + 10, y + ch2 - 10)], fill=hexcol(TEAL, 170))
            d.line([(x + 40, y + ch2 * .9), (x + cw2 - 40, y + ch2 * .68)], fill=hexcol(CREAM), width=10)
            d.rounded_rectangle([x + cw2 * .36, y + ch2 * .44, x + cw2 * .64, y + ch2 * .72], radius=26, fill=hexcol(RED))
            d.ellipse([x + cw2 * .42, y + ch2 * .34, x + cw2 * .58, y + ch2 * .46], fill=hexcol(CREAM))
        elif i == 1:  # object in hand
            d.rectangle([x + 10, y + ch2 * .58, x + cw2 - 10, y + ch2 - 10], fill=hexcol(TEAL, 150))
            d.rounded_rectangle([x + cw2 * .30, y + ch2 * .22, x + cw2 * .70, y + ch2 * .62], radius=30, fill=hexcol(RED))
            d.ellipse([x + cw2 * .38, y + ch2 * .08, x + cw2 * .62, y + ch2 * .26], fill=hexcol(CREAM))
            d.rectangle([x + cw2 * .34, y + ch2 * .44, x + cw2 * .66, y + ch2 * .52], fill=hexcol(GOLD))
        else:  # reveal at night portal
            d.rectangle([x + 10, y + 10, x + cw2 - 10, y + ch2 - 10], fill=hexcol(STEEL))
            d.pieslice([x + cw2 * .22, y + ch2 * .12, x + cw2 * .78, y + ch2 * .74], 180, 360, fill=hexcol(TEAL, 170))
            d.rectangle([x + cw2 * .22, y + ch2 * .43, x + cw2 * .78, y + ch2 * .70], fill=hexcol("#0b1a2a"))
            d.rectangle([x + cw2 * .12, y + ch2 * .70, x + cw2 * .88, y + ch2 * .72], fill=hexcol(CREAM, 140))
            d.ellipse([x + cw2 * .70, y + ch2 * .30, x + cw2 * .78, y + ch2 * .38], fill=hexcol(GOLD))
            d.rounded_rectangle([x + cw2 * .18, y + ch2 * .58, x + cw2 * .32, y + ch2 * .78], radius=16, fill=hexcol(RED))
            d.ellipse([x + cw2 * .21, y + ch2 * .52, x + cw2 * .29, y + ch2 * .60], fill=hexcol(CREAM))
        d.text((x + 18, y + 14), ["THE VERTICAL CLIMB", "THE OBJECT IN HAND", "THE REVEAL"][i], font=font(24, "Bold"), fill=hexcol(CREAM))
    img.convert("RGB").save(os.path.join(BRAND, "look_card.png"))


def signature_wav():
    """Original brass-bell chime, synthesised from scratch in code (channel-owned)."""
    sr = 44100
    dur = 0.9
    n = int(sr * dur)
    f0 = 523.25
    partials = [(1.0, 1.0, 3.2), (2.0, 0.55, 4.4), (2.76, 0.42, 5.6), (4.07, 0.28, 7.0), (5.4, 0.18, 9.0), (8.9, 0.08, 12.0)]
    frames = bytearray()
    for i in range(n):
        t = i / sr
        attack = min(1.0, t / 0.004)
        v = 0.0
        for ratio, amp, decay in partials:
            v += amp * math.exp(-decay * t) * math.sin(2 * math.pi * f0 * ratio * t)
        v *= attack * 0.55
        v *= (1.0 if i < n - 800 else max(0.0, (n - i) / 800.0))
        s = int(max(-1.0, min(1.0, v)) * 32767)
        frames += struct.pack("<h", s)
    with wave.open(os.path.join(BRAND, "signature.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(bytes(frames))


if __name__ == "__main__":
    os.makedirs(BRAND, exist_ok=True)
    avatar()
    banner()
    watermark()
    look_card_sheet()
    signature_wav()
    for f in ("avatar.png", "banner.png", "watermark.png", "look_card.png", "signature.wav"):
        p = os.path.join(BRAND, f)
        print(f, os.path.getsize(p), "bytes")
