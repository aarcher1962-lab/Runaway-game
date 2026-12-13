#!/usr/bin/env python3
"""Builds a theater-playbill poster from a game's artwork.
   python3 make_poster.py art.png out.png "Kami's|Curtain Call" "A Storybook Stage Adventure" "KAMI" URL"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import qrcode

art_path, out_path, title, subtitle, star, url = sys.argv[1:7]
FRAME_RGB = tuple(int(sys.argv[7][i:i + 2], 16) for i in (1, 3, 5)) if len(sys.argv) > 7 else (122, 18, 32)
RIBBON_RGB = tuple(int(sys.argv[8][i:i + 2], 16) for i in (1, 3, 5)) if len(sys.argv) > 8 else (190, 24, 40)
F = '/home/claude/fonts/'
lilita = lambda s: ImageFont.truetype(F + 'LilitaOne-Regular.ttf', s)
script = lambda s: ImageFont.truetype(F + 'GreatVibes-Regular.ttf', s)
nunito = lambda s: ImageFont.truetype(F + 'Nunito.ttf', s)
def nunito_bold(s):
    f = nunito(s)
    try: f.set_variation_by_axes([900])
    except Exception: pass
    return f

W = 1200; FRAME = 30
art = Image.open(art_path).convert('RGB')
art = art.resize((W, round(art.height * W / art.width)), Image.LANCZOS)
H = art.height
poster = Image.new('RGB', (W + 2 * FRAME, H + 2 * FRAME), FRAME_RGB)
d = ImageDraw.Draw(poster)
# gold frame with a thin inner line
d.rectangle([6, 6, poster.width - 7, poster.height - 7], outline=(214, 170, 72), width=8)
poster.paste(art, (FRAME, FRAME))
d.rectangle([FRAME - 4, FRAME - 4, FRAME + W + 3, FRAME + H + 3], outline=(240, 205, 110), width=4)

def shade(y0, y1, top_alpha, bottom_alpha):
    g = Image.new('L', (1, y1 - y0))
    for i in range(y1 - y0): g.putpixel((0, i), int(top_alpha + (bottom_alpha - top_alpha) * i / (y1 - y0 - 1)))
    g = g.resize((W, y1 - y0))
    dark = Image.new('RGB', (W, y1 - y0), (28, 6, 14))
    poster.paste(dark, (FRAME, FRAME + y0), g)
shade(0, 560, 215, 0)
shade(H - 520, H, 0, 225)

def text_c(y, s, font, fill, stroke=0, stroke_fill=(40, 12, 8), shadow=True, spacing=0):
    if spacing:
        widths = [d.textlength(ch, font=font) + spacing for ch in s]
        x = (poster.width - (sum(widths) - spacing)) / 2
        for ch, w in zip(s, widths):
            d.text((x, y), ch, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill); x += w
        return
    x = (poster.width - d.textlength(s, font=font)) / 2
    if shadow:
        d.text((x + 5, y + 7), s, font=font, fill=(20, 4, 6), stroke_width=stroke, stroke_fill=(20, 4, 6))
    d.text((x, y), s, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)

# header
text_c(62, "THE MISFIT ELF PRESENTS", nunito_bold(34), (255, 236, 190), spacing=5)
y = 112
for line in title.split('|'):
    text_c(y, line, lilita(150), (255, 210, 60), stroke=9)
    y += 150
text_c(y + 8, subtitle, script(72), (255, 246, 225), stroke=2, stroke_fill=(60, 20, 10))

# "Starring" ribbon near the bottom
by = poster.height - 330
rib = [(150, by), (W + 2 * FRAME - 150, by), (W + 2 * FRAME - 110, by + 55), (W + 2 * FRAME - 150, by + 110), (150, by + 110), (110, by + 55)]
d.polygon(rib, fill=RIBBON_RGB, outline=(240, 205, 110))
d.line(rib + [rib[0]], fill=(240, 205, 110), width=5)
star_line = f'STARRING  {star}'
text_c(by + 14, star_line, lilita(78), (255, 226, 120), stroke=5, shadow=False)

NO_QR = len(sys.argv) > 9 and sys.argv[9] == 'noqr'   # public copies: no QR code or scan text
if NO_QR:
    d.text(((poster.width - d.textlength('NOW PLAYING', font=lilita(64))) / 2, poster.height - FRAME - 150), 'NOW PLAYING', font=lilita(64), fill=(255, 210, 60), stroke_width=5, stroke_fill=(40, 12, 8))
    poster.save(out_path, quality=95); print(out_path, poster.size, 'no QR'); sys.exit()
# footer + QR code that opens the game
qr = qrcode.QRCode(border=2, box_size=7, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data(url); qr.make(fit=True)
qimg = qr.make_image(fill_color=(28, 6, 14), back_color=(255, 250, 236)).convert('RGB')
qs = 170; qimg = qimg.resize((qs, qs), Image.NEAREST)
qx, qy = poster.width - FRAME - qs - 34, poster.height - FRAME - qs - 30
d.rounded_rectangle([qx - 10, qy - 10, qx + qs + 10, qy + qs + 10], 16, fill=(255, 250, 236), outline=(240, 205, 110), width=4)
poster.paste(qimg, (qx, qy))
fx = FRAME + 40
d.text((fx, poster.height - FRAME - 190), 'NOW PLAYING', font=lilita(64), fill=(255, 210, 60), stroke_width=5, stroke_fill=(40, 12, 8))
d.text((fx, poster.height - FRAME - 112), 'Scan the code or tap the figure', font=nunito_bold(34), fill=(255, 246, 225))
d.text((fx, poster.height - FRAME - 68), 'to play on any phone or tablet', font=nunito_bold(34), fill=(255, 246, 225))

poster.save(out_path, quality=95)
print(out_path, poster.size)
