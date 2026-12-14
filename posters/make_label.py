#!/usr/bin/env python3
"""Cartridge labels: the playbill's top part (frame, "presents", title, art) without the
Starring ribbon and below, sized 50 x 59 mm with 4 mm rounded corners.

Saved as a 600-dpi PNG (transparent corners) plus one print-ready PDF sheet.
"""
import sys
from PIL import Image, ImageDraw, ImageFont

F = '/home/claude/fonts/'
lilita = lambda s: ImageFont.truetype(F + 'LilitaOne-Regular.ttf', s)
script = lambda s: ImageFont.truetype(F + 'GreatVibes-Regular.ttf', s)
def nunito_bold(s):
    f = ImageFont.truetype(F + 'Nunito.ttf', s)
    try: f.set_variation_by_axes([900])
    except Exception: pass
    return f

MM_W, MM_H, MM_R = 50.0, 59.0, 4.0
DPI = 600
PX_W, PX_H = round(MM_W / 25.4 * DPI), round(MM_H / 25.4 * DPI)        # 1181 x 1394
R = round(MM_R / 25.4 * DPI)

def label(art_path, title, subtitle, frame_rgb, art_shift=0.0, title_px=150, sub_px=72):
    """Draw at poster scale (1260 wide) then shrink to exact print size."""
    W = 1260; FRAME = 30; H = round(W * MM_H / MM_W)
    aw = W - 2 * FRAME
    art = Image.open(art_path).convert('RGB')
    art = art.resize((aw, round(art.height * aw / art.width)), Image.LANCZOS)
    vis = H - 2 * FRAME
    top = round(min(max(art_shift, 0), art.height - vis))           # slide the art up to keep the hero in frame
    art = art.crop((0, top, aw, top + vis))
    img = Image.new('RGB', (W, H), frame_rgb)
    img.paste(art, (FRAME, FRAME))
    d = ImageDraw.Draw(img)
    # darken the top so the lettering reads, like the playbill
    shade = Image.new('L', (1, 560)); [shade.putpixel((0, i), int(215 * (1 - i / 559))) for i in range(560)]
    img.paste(Image.new('RGB', (aw, 560), (28, 6, 14)), (FRAME, FRAME), shade.resize((aw, 560)))
    d = ImageDraw.Draw(img)
    def center(y, s, font, fill, stroke, spacing=0):
        if spacing:
            ws = [d.textlength(c, font=font) + spacing for c in s]; x = (W - (sum(ws) - spacing)) / 2
            for c, w in zip(s, ws): d.text((x, y), c, font=font, fill=fill); x += w
            return
        x = (W - d.textlength(s, font=font)) / 2
        d.text((x + 5, y + 7), s, font=font, fill=(20, 4, 6), stroke_width=stroke, stroke_fill=(20, 4, 6))
        d.text((x, y), s, font=font, fill=fill, stroke_width=stroke, stroke_fill=(40, 12, 8))
    center(62, "THE MISFIT ELF PRESENTS", nunito_bold(34), (255, 236, 190), 0, spacing=5)
    y = 112
    for line in title.split('|'):
        center(y, line, lilita(title_px), (255, 210, 60), 9); y += title_px
    if subtitle: center(y + 8, subtitle, script(sub_px), (255, 246, 225), 2)
    img = img.resize((PX_W, PX_H), Image.LANCZOS).convert('RGBA')
    k = PX_W / W; fr = round(FRAME * k)
    # frame band that follows the rounded corners, with gold lines on both edges
    inner = Image.new('L', (PX_W, PX_H), 0)
    ImageDraw.Draw(inner).rounded_rectangle([fr, fr, PX_W - 1 - fr, PX_H - 1 - fr], max(R - fr, 8), fill=255)
    band = Image.new('RGBA', (PX_W, PX_H), frame_rgb + (255,))
    img = Image.composite(img, band, inner)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([6, 6, PX_W - 7, PX_H - 7], R - 6, outline=(214, 170, 72), width=7)
    d.rounded_rectangle([fr - 3, fr - 3, PX_W - fr + 2, PX_H - fr + 2], max(R - fr, 8) + 3, outline=(240, 205, 110), width=4)
    mask = Image.new('L', (PX_W, PX_H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, PX_W - 1, PX_H - 1], R, fill=255)
    img.putalpha(mask)
    return img

if __name__ == '__main__':
    out = sys.argv[1]
    lab = label(*sys.argv[2:4], sys.argv[4], tuple(int(sys.argv[5][i:i + 2], 16) for i in (1, 3, 5)), float(sys.argv[6]), int(sys.argv[7]))
    lab.save(out, dpi=(DPI, DPI))
    print(out, lab.size)
