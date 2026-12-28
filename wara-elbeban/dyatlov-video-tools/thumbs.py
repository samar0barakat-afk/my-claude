#!/usr/bin/env python3
import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageOps, ImageFilter
sys.path.insert(0, "/tmp/scripts")
W, H = 1280, 720
BEIGE = (217, 203, 163); AMBER = (224, 164, 88); RUST = (196, 70, 48); DEEP = (5, 7, 10)
OUT = "/tmp/media/thumbs"
import os; os.makedirs(OUT, exist_ok=True)
def kufi(s):
    f = ImageFont.truetype("/tmp/fonts/ReemKufi.ttf", s, layout_engine=ImageFont.Layout.RAQM)
    try: f.set_variation_by_axes([700])
    except Exception: pass
    return f
def cover(im, w, h, cx=0.5, cy=0.5):
    r = max(w / im.width, h / im.height); im = im.resize((int(im.width * r + 1), int(im.height * r + 1)), Image.LANCZOS)
    x = int((im.width - w) * cx); y = int((im.height - h) * cy); return im.crop((x, y, x + w, y + h))
def vig(im, k=0.75):
    m = Image.new("L", im.size, 0); d = ImageDraw.Draw(m); d.ellipse([-W * .1, -H * .2, W * 1.1, H * 1.2], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(160)); return Image.composite(im, Image.blend(im, Image.new("RGB", im.size, DEEP), k), m)
def txt(d, xy, s, size, fill, anchor="mm", stroke=10):
    d.text(xy, s, font=kufi(size), fill=fill, anchor=anchor, direction="rtl", language="ar", stroke_width=stroke, stroke_fill=DEEP)
def badge(d):
    # small brand door, bottom-left
    x, y = 70, 600
    d.arc([x - 34, y - 70, x + 34, y - 2], 180, 360, fill=BEIGE, width=5)
    d.line([(x - 34, y - 36), (x - 34, y + 40)], fill=BEIGE, width=5); d.line([(x + 34, y - 36), (x + 34, y + 40)], fill=BEIGE, width=5)
    d.rectangle([x - 3, y - 52, x + 3, y + 40], fill=AMBER)

tent = Image.open("/tmp/media/photos/tent.jpg").convert("RGB")
woods = Image.open("/tmp/media/photos/woods2.png").convert("RGB")

# A: the cut tent, tight crop, red slash, 3 words
im = cover(ImageOps.grayscale(tent).convert("RGB"), W, H, 0.85, 0.55)
im = ImageEnhance.Contrast(im).enhance(1.35); im = Image.blend(im, Image.new("RGB", im.size, (30, 45, 70)), 0.18)
im = vig(im, 0.6); d = ImageDraw.Draw(im)
d.line([(880, 250), (940, 560)], fill=RUST, width=14)
txt(d, (380, 180), "قطعوها", 150, BEIGE); txt(d, (380, 350), "من جوه", 150, RUST)
txt(d, (380, 500), "١٩٥٩", 90, AMBER, stroke=8); badge(d); im.save(f"{OUT}/thumb_A_cut-from-inside.jpg", quality=92)

# B: night forest + glowing door, "محدش رجع"
im = cover(woods, W, H, 0.5, 0.6); im = Image.blend(ImageOps.grayscale(im).convert("RGB"), Image.new("RGB", im.size, (20, 32, 52)), 0.45)
im = ImageEnhance.Brightness(im).enhance(0.55); im = vig(im, 0.7); d = ImageDraw.Draw(im)
glow = Image.new("L", (W, H), 0); gd = ImageDraw.Draw(glow); gd.rectangle([930, 180, 990, 600], fill=200)
glow = glow.filter(ImageFilter.GaussianBlur(40)); im = Image.composite(Image.new("RGB", im.size, AMBER), im, glow.point(lambda v: int(v * .6)))
d = ImageDraw.Draw(im)
d.arc([840, 120, 1080, 360], 180, 360, fill=BEIGE, width=10); d.line([(840, 240), (840, 640)], fill=BEIGE, width=10); d.line([(1080, 240), (1080, 640)], fill=BEIGE, width=10)
d.rectangle([955, 170, 965, 640], fill=AMBER)
txt(d, (400, 250), "٩ خرجوا", 150, BEIGE); txt(d, (400, 440), "محدش رجع", 140, RUST); im.save(f"{OUT}/thumb_B-nobody-came-back.jpg", quality=92)

# C: wide tent, "الجبل الميت" + question mark
im = cover(ImageOps.grayscale(tent).convert("RGB"), W, H, 0.6, 0.4)
im = ImageEnhance.Contrast(im).enhance(1.25); im = ImageEnhance.Brightness(im).enhance(0.7); im = vig(im, 0.75); d = ImageDraw.Draw(im)
d.rectangle([0, 0, W, 190], fill=(5, 7, 10))
txt(d, (W // 2, 100), "الجبل الميت", 130, BEIGE, stroke=0)
txt(d, (1120, 520), "؟", 260, AMBER); badge(d); im.save(f"{OUT}/thumb_C-dead-mountain.jpg", quality=92)
print("ok")
