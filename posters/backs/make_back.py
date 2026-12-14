#!/usr/bin/env python3
"""Back-of-cartridge cards, 60 x 75 mm, 4 mm corners, 600 dpi.
Title band from the playbill art, a soft parchment gradient tinted to the front,
a Christmas note, a 26 mm NFC circle, the QR code and the link."""
import textwrap
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import qrcode

F = '/home/claude/fonts/'
lilita = lambda s: ImageFont.truetype(F + 'LilitaOne-Regular.ttf', s)
script = lambda s: ImageFont.truetype(F + 'GreatVibes-Regular.ttf', s)
def nunito(s, wght):
    f = ImageFont.truetype(F + 'Nunito.ttf', s)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f

DPI = 600
mm = lambda v: round(v / 25.4 * DPI)
PX_W, PX_H, R = mm(60), mm(75), mm(4)          # 1417 x 1772, r 94
FR = 28                                         # frame band, same as the front label
INK = (40, 14, 10)
GOLD, GOLD2 = (214, 170, 72), (240, 205, 110)

def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))

def card(g):
    frame = g['frame']
    img = Image.new('RGB', (PX_W, PX_H), frame)
    iw = PX_W - 2 * FR
    # --- parchment gradient, tinted by the art's colours so it echoes the front
    art = Image.open(g['art']).convert('RGB')
    top_c = art.crop((0, art.height // 3, art.width, art.height // 2)).resize((1, 1), Image.BOX).getpixel((0, 0))
    bot_c = art.crop((0, art.height * 3 // 4, art.width, art.height)).resize((1, 1), Image.BOX).getpixel((0, 0))
    cream = (255, 249, 236)
    c0, c1 = mix(cream, top_c, 0.10), mix(cream, mix(bot_c, frame, 0.5), 0.24)
    grad = Image.new('RGB', (1, PX_H))
    for y in range(PX_H): grad.putpixel((0, y), mix(c0, c1, y / (PX_H - 1)))
    img.paste(grad.resize((iw, PX_H - 2 * FR)), (FR, FR))
    # --- title band: top of the playbill art, darkened, with the playbill lettering
    BAND = mm(20.5)
    a = art.resize((iw, round(art.height * iw / art.width)), Image.LANCZOS)
    top = round(g['shift'] * iw / 1200)
    band = a.crop((0, top, iw, top + BAND))
    sh = Image.new('L', (1, BAND))
    for i in range(BAND): sh.putpixel((0, i), int(225 - 70 * i / (BAND - 1)))
    band.paste(Image.new('RGB', (iw, BAND), (28, 6, 14)), (0, 0), sh.resize((iw, BAND)))
    img.paste(band, (FR, FR))
    d = ImageDraw.Draw(img)
    d.line([(FR, FR + BAND), (PX_W - FR, FR + BAND)], fill=GOLD2, width=5)

    def center(y, s, font, fill, stroke=0, sf=(40, 12, 8), shadow=False, spacing=0):
        if spacing:
            ws = [d.textlength(c, font=font) + spacing for c in s]; x = (PX_W - (sum(ws) - spacing)) / 2
            for c, w in zip(s, ws): d.text((x, y), c, font=font, fill=fill); x += w
            return
        x = (PX_W - d.textlength(s, font=font)) / 2
        if shadow: d.text((x + 4, y + 6), s, font=font, fill=(20, 4, 6), stroke_width=stroke, stroke_fill=(20, 4, 6))
        d.text((x, y), s, font=font, fill=fill, stroke_width=stroke, stroke_fill=sf)

    center(FR + 26, "THE MISFIT ELF PRESENTS", nunito(30, 900), (255, 236, 190), spacing=4)
    y = FR + 66
    tp = g['title_px']
    for line in g['title'].split('|'):
        center(y, line, lilita(tp), (255, 210, 60), stroke=8, shadow=True); y += tp
    center(y + 2, g['sub'], script(62), (255, 246, 225), stroke=2, sf=(60, 20, 10))

    # --- the note
    y = FR + BAND + 34
    head = f"Merry Christmas, {g['kid']}!"
    center(y, head, script(96), mix(frame, INK, 0.35), stroke=1, sf=mix(frame, INK, 0.35)); y += 112
    center(y, "CHRISTMAS 2026", nunito(26, 800), mix(frame, INK, 0.2), spacing=6); y += 50
    body = nunito(48, 650)
    words, lines, cur = g['note'].split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=body) > iw - 90: lines.append(cur); cur = w
        else: cur = t
    lines.append(cur)
    for ln in lines:
        center(y, ln, body, INK); y += 62
    center(y + 4, "Love, Grandpa Arlen", script(80), mix(frame, INK, 0.35), stroke=1, sf=mix(frame, INK, 0.35))
    note_bottom = y + 4 + 90

    # --- bottom row: NFC circle (26 mm) and QR code
    LINK_Y = PX_H - FR - 30 - 46
    row_h = mm(26)
    ry = LINK_Y - 22 - row_h
    assert ry > note_bottom, (g['kid'], ry, note_bottom)
    D = mm(26); cx0 = FR + 62
    # soft cream disc, dashed outline, tiny hint in the middle
    d.ellipse([cx0, ry, cx0 + D, ry + D], fill=mix(cream, frame, 0.04))
    import math
    cx, cy, rr = cx0 + D / 2, ry + D / 2, D / 2
    for k in range(48):
        a0, a1 = 2 * math.pi * k / 48, 2 * math.pi * (k + 0.55) / 48
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], math.degrees(a0), math.degrees(a1), fill=mix(frame, cream, 0.35), width=5)
    center_x = lambda s, f: cx - d.textlength(s, font=f) / 2
    hint = nunito(30, 800)
    d.text((center_x("NFC", hint), cy - 40), "NFC", font=hint, fill=mix(cream, frame, 0.35))
    sm = nunito(24, 700)
    d.text((center_x("sticker here", sm), cy + 4), "sticker here", font=sm, fill=mix(cream, frame, 0.35))

    qr = qrcode.QRCode(border=1, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(g['url']); qr.make(fit=True)
    q = qr.make_image(fill_color=(28, 6, 14), back_color=(255, 250, 236)).convert('RGB')
    QS = row_h - 60
    q = q.resize((QS, QS), Image.NEAREST)
    qx = PX_W - FR - 62 - QS - 18; qy = ry + 12
    d.rounded_rectangle([qx - 18, qy - 18, qx + QS + 18, qy + QS + 18], 22, fill=(255, 250, 236), outline=GOLD2, width=5)
    img.paste(q, (qx, qy))
    cap = nunito(28, 900)
    capx = qx + QS / 2 - d.textlength("SCAN TO PLAY", font=cap) / 2
    d.text((capx, qy + QS + 26), "SCAN TO PLAY", font=cap, fill=mix(frame, INK, 0.2))

    # --- link text
    link = g['url'].replace('https://', '')
    lf = nunito(38, 800)
    while d.textlength(link, font=lf) > iw - 70: lf = nunito(lf.size - 2, 800)
    center(LINK_Y, link, lf, mix(frame, INK, 0.3))

    # --- frame band with gold lines, rounded corners
    out = img.convert('RGBA')
    inner = Image.new('L', (PX_W, PX_H), 0)
    ImageDraw.Draw(inner).rounded_rectangle([FR, FR, PX_W - 1 - FR, PX_H - 1 - FR], R - FR, fill=255)
    out = Image.composite(out, Image.new('RGBA', (PX_W, PX_H), frame + (255,)), inner)
    d = ImageDraw.Draw(out)
    d.rounded_rectangle([6, 6, PX_W - 7, PX_H - 7], R - 6, outline=GOLD, width=7)
    d.rounded_rectangle([FR - 3, FR - 3, PX_W - FR + 2, PX_H - FR + 2], R - FR + 3, outline=GOLD2, width=4)
    mask = Image.new('L', (PX_W, PX_H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, PX_W - 1, PX_H - 1], R, fill=255)
    out.putalpha(mask)
    return out

BASE = 'https://aarcher1962-lab.github.io/Runaway-game/'
TAIL = "Every time you play, know that I'm cheering you on and loving you to the moon and back."
GAMES = [
    dict(kid='Abel', file='Abels Alley', title="Abel's|Alley", sub='The Great Escape', art='abel/abel_art.jpg', shift=0, title_px=128, frame=(90, 46, 20),
         note="I built this whole wild railroad just for you, one gear and one jump at a time. " + TAIL),
    dict(kid='Greysen', file='Greysens Gauntlet', title="Greysen's|Gauntlet", sub='Dino Park Dash', art='greysen/greysen_art.jpg', shift=150, title_px=128, frame=(15, 74, 50),
         note="I made you a park full of dinosaurs, eggs and one very silly T-rex. " + TAIL),
    dict(kid='Kami', file='Kamis Curtain Call', title="Kami's|Curtain Call", sub='A Storybook Stage Adventure', art='kami/kami_art.png', shift=300, title_px=110, frame=(122, 18, 32),
         note="I built you a stage of your very own, and the spotlight is all yours. " + TAIL),
    dict(kid='Finlee', file='Indiana Finn', title="Indiana|Finn", sub='Trail of Adventure', art='finlee/finn_art_v2.png', shift=190, title_px=128, frame=(31, 58, 34),
         note="I made you a trail full of targets, fish and adventure. May your aim stay true. " + TAIL),
]

if __name__ == '__main__':
    import os
    os.makedirs('backs', exist_ok=True)
    for g in GAMES:
        g['url'] = BASE + g['kid'].lower() + '/'
        c = card(g)
        p = f"backs/{g['file']} cartridge back 60x75mm.png"
        c.save(p, dpi=(DPI, DPI)); print(p, c.size)
