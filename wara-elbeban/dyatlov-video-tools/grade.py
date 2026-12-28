#!/usr/bin/env python3
# Grade photos to the channel look and add a small source credit. usage: grade.py in out "credit" [mode]
import sys
from PIL import Image, ImageEnhance, ImageOps, ImageFilter, ImageDraw, ImageFont
W, H = 2304, 1296
src, dst, credit = sys.argv[1], sys.argv[2], sys.argv[3]
mode = sys.argv[4] if len(sys.argv) > 4 else "cold"
im = Image.open(src).convert("RGB")
def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * r + 1), int(im.height * r + 1)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))
if im.width / im.height < 1.2:  # portrait/document: blurred backdrop + centered page
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(40))
    bg = ImageEnhance.Brightness(bg).enhance(0.35)
    r = (H * 0.86) / im.height
    fg = im.resize((int(im.width * r), int(im.height * r)), Image.LANCZOS)
    bg.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2)); im = bg
else:
    im = cover(im, W, H)
if mode in ("cold", "night"):
    g = ImageOps.grayscale(im).convert("RGB")
    im = Image.blend(im, g, 0.55)
    tint = Image.new("RGB", im.size, (40, 58, 82))
    im = Image.blend(im, tint, 0.16 if mode == "cold" else 0.3)
    im = ImageEnhance.Contrast(im).enhance(1.12)
    im = ImageEnhance.Brightness(im).enhance(0.8 if mode == "cold" else 0.5)
elif mode == "bw":
    im = ImageOps.grayscale(im).convert("RGB")
    im = ImageEnhance.Contrast(im).enhance(1.15); im = ImageEnhance.Brightness(im).enhance(0.85)
# vignette
m = Image.new("L", im.size, 0); d = ImageDraw.Draw(m)
d.ellipse([-W * 0.12, -H * 0.2, W * 1.12, H * 1.2], fill=255)
m = m.filter(ImageFilter.GaussianBlur(240))
im = Image.composite(im, Image.blend(im, Image.new("RGB", im.size, (5, 7, 10)), 0.7), m)
n = Image.effect_noise(im.size, 22).convert("RGB"); im = Image.blend(im, n, 0.05)
if credit:
    f = ImageFont.truetype("/tmp/fonts/Cairo.ttf", 30, layout_engine=ImageFont.Layout.RAQM)
    d = ImageDraw.Draw(im)
    # keep the credit inside the area that stays visible after a ~10% zoom (inner 1920x1080 safe area)
    ar, _, la = credit.partition(" — ")
    kw = dict(font=f, fill=(200, 205, 212), anchor="rs", stroke_width=2, stroke_fill=(0, 0, 0))
    d.text((W - 230, 200), ar, direction="rtl", language="ar", **kw)
    if la:
        x = W - 230 - f.getlength(ar, direction="rtl") - 24
        d.text((x, 200), la + "  |", direction="ltr", **kw)
im.save(dst, quality=92)
