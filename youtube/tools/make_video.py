#!/usr/bin/env python3
"""Turn a voiceover WAV and a scene file into a motion graphic MP4.

    python youtube/tools/make_video.py youtube/scenes/01-inflation.json

The scene file (JSON) names the audio, the output, and a list of scenes. Each
scene has a start time in seconds (it runs until the next scene starts) and a
list of elements: text, emoji, a banknote, bars, arrows, a line chart or a
card. Every element has an "at" time, in seconds from the start of its scene,
when it animates in. Arabic text is shaped and laid out right to left.

Needs Python 3, Pillow and ffmpeg. If ffmpeg is not installed, the
imageio-ffmpeg package is used for its bundled copy. The Cairo font (SIL Open
Font License) is downloaded once into youtube/assets/fonts/. Icons are Noto
Color Emoji (also OFL), saved as PNGs in youtube/assets/emoji/; a new icon is
drawn from a Noto Color Emoji font (CBDT version) found on the computer.

Use --preview SECONDS to save one still frame as a PNG instead of rendering
the whole video, and --until SECONDS to render only the beginning.
"""

import argparse
import json
import math
import shutil
import subprocess
import sys
import urllib.request
import wave
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, features

ROOT = Path(__file__).resolve().parent.parent  # youtube/
FONT_DIR = ROOT / "assets" / "fonts"
FONTS = {
    "Cairo.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/cairo/Cairo%5Bslnt,wght%5D.ttf",
}
W, H = 1920, 1080
FADE = 0.35  # seconds of fade between scenes

THEME = {
    "bg_top": (14, 27, 48),
    "bg_bottom": (6, 12, 24),
    "text": (245, 245, 240),
    "muted": (150, 165, 190),
    "gold": (245, 189, 66),
    "green": (72, 199, 142),
    "red": (239, 83, 80),
    "blue": (79, 160, 255),
    "card": (28, 45, 74),
}

RAQM = features.check("raqm")


# ---------------------------------------------------------------- setup

def ensure_fonts():
    FONT_DIR.mkdir(parents=True, exist_ok=True)
    for name, url in FONTS.items():
        path = FONT_DIR / name
        if not path.exists():
            print(f"downloading font {name}...")
            urllib.request.urlretrieve(url, path)


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("ffmpeg not found. Install it, or run: pip install imageio-ffmpeg")


def color(c):
    if isinstance(c, str) and c in THEME:
        return THEME[c]
    if isinstance(c, str) and c.startswith("#"):
        return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
    return tuple(c)


# ---------------------------------------------------------------- easing

def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(p):
    return 1 - (1 - p) ** 3


def ease_back(p):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2


def ease_in_out(p):
    return 3 * p * p - 2 * p * p * p


# ---------------------------------------------------------------- text

@lru_cache(maxsize=64)
def font(size, weight="Bold"):
    f = ImageFont.truetype(str(FONT_DIR / "Cairo.ttf"), size,
                           layout_engine=ImageFont.Layout.RAQM if RAQM else ImageFont.Layout.BASIC)
    f.set_variation_by_name(weight)
    return f


def shape(text):
    """Without libraqm, reshape and reorder Arabic so it still reads right to left."""
    if RAQM:
        return text
    try:
        import arabic_reshaper
        from bidi.algorithm import get_display
    except ImportError:
        sys.exit("Arabic text needs Pillow with libraqm, or: pip install arabic-reshaper python-bidi")
    return get_display(arabic_reshaper.reshape(text))


@lru_cache(maxsize=512)
def text_sprite(text, size, rgb, weight="Bold", max_width=1600):
    f = font(size, weight)
    kw = {"direction": "rtl", "language": "ar"} if RAQM else {}
    lines = []
    for para in text.split("\n"):
        words, cur = para.split(" "), ""
        for w in words:
            trial = (cur + " " + w).strip()
            if cur and f.getlength(shape(trial), **kw) > max_width:
                lines.append(cur)
                cur = w
            else:
                cur = trial
        lines.append(cur)
    line_h = int(size * 1.55)
    widths = [int(f.getlength(shape(l), **kw)) + 4 for l in lines]
    img = Image.new("RGBA", (max(widths) + 20, line_h * len(lines) + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, (l, lw) in enumerate(zip(lines, widths)):
        x = (img.width - lw) // 2
        d.text((x, 10 + i * line_h + line_h // 2), shape(l), font=f, fill=rgb + (255,), anchor="lm", **kw)
    return img


EMOJI_DIR = ROOT / "assets" / "emoji"
EMOJI_FONTS = [FONT_DIR / "NotoColorEmoji.ttf", Path("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf")]


@lru_cache(maxsize=128)
def emoji_sprite(char, size):
    png = EMOJI_DIR / ("-".join(f"{ord(c):x}" for c in char if ord(c) != 0xFE0F) + ".png")
    if png.exists():
        img = Image.open(png).convert("RGBA")
    else:
        path = next((p for p in EMOJI_FONTS if p.exists()), None)
        if not path:
            sys.exit(f"no icon for {char}: add {png.name} or put NotoColorEmoji.ttf in {FONT_DIR}")
        f = ImageFont.truetype(str(path), 109)
        img = Image.new("RGBA", (180, 180), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((90, 90), char, font=f, embedded_color=True, anchor="mm")
        img = img.crop(img.getbbox() or (0, 0, 180, 180))
        EMOJI_DIR.mkdir(parents=True, exist_ok=True)
        img.save(png)
    s = size / max(img.size)
    return img.resize((max(1, int(img.width * s)), max(1, int(img.height * s))), Image.LANCZOS)


# ---------------------------------------------------------------- sprites

@lru_cache(maxsize=8)
def bill_sprite(value, label, w=640):
    h = int(w * 0.48)
    img = Image.new("RGBA", (w + 20, h + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((10, 10, w + 10, h + 10), radius=28, fill=(196, 140, 92), outline=(120, 78, 44), width=6)
    d.rounded_rectangle((34, 34, w - 14, h - 14), radius=18, outline=(232, 190, 140), width=4)
    d.ellipse((w * 0.08, h * 0.25, w * 0.08 + h * 0.6, h * 0.85), outline=(232, 190, 140), width=5)
    big = font(int(h * 0.42), "Black")
    d.text((w * 0.66, h * 0.45), value, font=big, fill=(90, 52, 24), anchor="mm")
    small = text_sprite(label, int(h * 0.15), (90, 52, 24))
    img.alpha_composite(small, (int(w * 0.66 - small.width / 2), int(h * 0.68)))
    return img


@lru_cache(maxsize=64)
def card_sprite(text, w, h, rgb, size, icon=""):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=30, fill=THEME["card"] + (255,))
    d.rounded_rectangle((w - 16, 0, w - 1, h - 1), radius=8, fill=rgb + (255,))
    t = text_sprite(text, size, THEME["text"], max_width=w - 80 - (h if icon else 0))
    if icon:
        e = emoji_sprite(icon, int(h * 0.55))
        img.alpha_composite(e, (int(h * 0.22), (h - e.height) // 2))
        img.alpha_composite(t, (w - 40 - t.width, (h - t.height) // 2))
    else:
        img.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2))
    return img


def draw_arrow(d, x1, y1, x2, y2, rgb, width=10):
    d.line((x1, y1, x2, y2), fill=rgb, width=width)
    ang = math.atan2(y2 - y1, x2 - x1)
    L = width * 3.2
    pts = [(x2, y2),
           (x2 - L * math.cos(ang - 0.45), y2 - L * math.sin(ang - 0.45)),
           (x2 - L * math.cos(ang + 0.45), y2 - L * math.sin(ang + 0.45))]
    d.polygon(pts, fill=rgb)


# ---------------------------------------------------------------- frame

def make_background():
    top, bot = THEME["bg_top"], THEME["bg_bottom"]
    grad = Image.new("RGB", (1, H))
    for y in range(H):
        p = y / (H - 1)
        grad.putpixel((0, y), tuple(int(top[i] + (bot[i] - top[i]) * p) for i in range(3)))
    return grad.resize((W, H)).convert("RGBA")


def place(frame, sprite, x, y, scale=1.0, alpha=1.0):
    if alpha <= 0.01 or scale <= 0.01:
        return
    if scale != 1.0:
        sprite = sprite.resize((max(1, int(sprite.width * scale)), max(1, int(sprite.height * scale))), Image.BILINEAR)
    if alpha < 0.999:
        a = sprite.getchannel("A").point(lambda v: int(v * alpha))
        sprite = sprite.copy()
        sprite.putalpha(a)
    frame.alpha_composite(sprite, (int(x - sprite.width / 2), int(y - sprite.height / 2)))


def entrance(el, t):
    """Return (progress 0..1, scale, alpha, dx, dy) for an element's entrance."""
    p = clamp((t - el.get("at", 0)) / el.get("in", 0.5))
    if p <= 0:
        return 0, 0, 0, 0, 0
    anim = el.get("anim", "pop")
    if anim == "pop":
        return p, ease_back(p), clamp(p * 2), 0, 0
    if anim == "slide":
        return p, 1, p, 0, (1 - ease_out(p)) * 60
    if anim == "slide_right":
        return p, 1, p, (1 - ease_out(p)) * 120, 0
    if anim == "slide_left":
        return p, 1, p, -(1 - ease_out(p)) * 120, 0
    return p, 1, ease_out(p), 0, 0  # fade


def render_element(frame, el, t):
    kind = el["type"]
    p, scale, alpha, dx, dy = entrance(el, t)
    if p <= 0:
        return
    if "out" in el:  # fade away at a time within the scene
        alpha *= 1 - clamp((t - el["out"]) / 0.4)
    x, y = el.get("x", W / 2) + dx, el.get("y", H / 2) + dy
    rgb = color(el.get("color", "text"))

    if kind == "text":
        sp = text_sprite(el["text"], el.get("size", 72), rgb, el.get("weight", "Bold"), el.get("max_width", 1600))
        place(frame, sp, x, y, scale, alpha)

    elif kind == "emoji":
        sp = emoji_sprite(el["char"], el.get("size", 160))
        bob = math.sin(t * 2.2 + x) * el.get("bob", 0)
        place(frame, sp, x, y + bob, scale, alpha)

    elif kind == "bill":
        sp = bill_sprite(el.get("value", "100"), el.get("label", "جنيه مصري"), el.get("w", 640))
        s = scale
        if "shrink" in el:  # {"from": s, "to": s, "start": t, "end": t}
            sh = el["shrink"]
            q = ease_in_out(clamp((t - sh["start"]) / (sh["end"] - sh["start"])))
            s *= 1 + (sh["to"] - 1) * q
        place(frame, sp, x, y, s, alpha)

    elif kind == "card":
        sp = card_sprite(el["text"], el.get("w", 900), el.get("h", 150), rgb, el.get("size", 52), el.get("icon", ""))
        place(frame, sp, x, y, scale, alpha)

    elif kind == "bar":
        # Vertical bar growing (or shrinking) from its bottom edge; y is the baseline.
        bw, full = el.get("w", 180), el.get("h", 500)
        grow = ease_in_out(clamp((t - el.get("at", 0)) / el.get("dur", 1.0)))
        v = el.get("from", 0) + (el.get("to", 1) - el.get("from", 0)) * grow
        bh = max(4, int(full * v))
        layer = Image.new("RGBA", (bw, bh), rgb + (255,))
        a = layer.getchannel("A").point(lambda q: int(q * alpha))
        layer.putalpha(a)
        frame.alpha_composite(layer, (int(x - bw / 2), int(y - bh)))
        if el.get("label"):
            place(frame, text_sprite(el["label"], el.get("size", 44), THEME["text"]), x, y + 50, 1, alpha)

    elif kind == "arrow":
        grow = ease_out(clamp((t - el.get("at", 0)) / el.get("dur", 0.6)))
        x1, y1, x2, y2 = el["x1"], el["y1"], el["x2"], el["y2"]
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_arrow(ImageDraw.Draw(layer), x1, y1, x1 + (x2 - x1) * grow, y1 + (y2 - y1) * grow,
                   rgb + (int(255 * alpha),), el.get("width", 12))
        frame.alpha_composite(layer)

    elif kind == "chart":
        # Line drawn left to right through points (0..1 in both axes, y up).
        bx, by, bw, bh = el["x"], el["y"], el["w"], el["h"]
        grow = clamp((t - el.get("at", 0)) / el.get("dur", 2.0))
        pts = [(bx + px * bw, by + bh - py * bh) for px, py in el["points"]]
        n = (len(pts) - 1) * grow
        shown = pts[:int(n) + 1]
        if int(n) < len(pts) - 1:
            a, b = pts[int(n)], pts[int(n) + 1]
            f = n - int(n)
            shown.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.line((bx, by + bh, bx + bw, by + bh), fill=THEME["muted"] + (int(200 * alpha),), width=4)
        d.line((bx, by, bx, by + bh), fill=THEME["muted"] + (int(200 * alpha),), width=4)
        if len(shown) > 1:
            d.line(shown, fill=rgb + (int(255 * alpha),), width=12, joint="curve")
            ex, ey = shown[-1]
            d.ellipse((ex - 14, ey - 14, ex + 14, ey + 14), fill=rgb + (int(255 * alpha),))
        frame.alpha_composite(layer)


def render_frame(bg, scenes, t, total):
    frame = bg.copy()
    for i, sc in enumerate(scenes):
        start = sc["start"]
        end = scenes[i + 1]["start"] if i + 1 < len(scenes) else total
        if not (start - 0.01 <= t < end + FADE):
            continue
        local = t - start
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for el in sc["elements"]:
            render_element(layer, el, local)
        fade = 1 - clamp((t - end) / FADE) if t > end else 1
        if fade < 1:
            layer.putalpha(layer.getchannel("A").point(lambda v: int(v * fade)))
        frame.alpha_composite(layer)
    # thin progress bar along the bottom, filling right to left
    pw = int(W * t / total)
    ImageDraw.Draw(frame).rectangle((W - pw, H - 10, W, H), fill=THEME["gold"] + (255,))
    return frame.convert("RGB")


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scenes", type=Path)
    ap.add_argument("--preview", type=float, help="save one frame at this second as a PNG and stop")
    ap.add_argument("--until", type=float, help="render only up to this second")
    ap.add_argument("--fps", type=int, default=30)
    args = ap.parse_args()

    ensure_fonts()
    spec = json.loads(args.scenes.read_text(encoding="utf-8"))
    base = args.scenes.parent
    audio = (base / spec["audio"]).resolve()
    out = (base / spec["output"]).resolve()
    scenes = sorted(spec["scenes"], key=lambda s: s["start"])
    with wave.open(str(audio)) as w:
        total = w.getnframes() / w.getframerate()
    total += spec.get("tail", 1.0)  # hold the last scene a moment after the voice ends

    bg = make_background()
    if args.preview is not None:
        png = out.with_name(f"{out.stem}-preview-{args.preview:g}s.png")
        png.parent.mkdir(parents=True, exist_ok=True)
        render_frame(bg, scenes, args.preview, total).save(png)
        print(f"preview saved: {png}")
        return

    length = min(total, args.until) if args.until else total
    frames = int(length * args.fps)
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [find_ffmpeg(), "-y", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(args.fps), "-i", "-",
           "-i", str(audio), "-af", "apad", "-t", f"{length:.3f}",
           "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    print(f"rendering {frames} frames ({length:.1f} s) to {out}")
    for n in range(frames):
        proc.stdin.write(render_frame(bg, scenes, n / args.fps, total).tobytes())
        if n % (args.fps * 10) == 0:
            print(f"  {n / args.fps:5.0f} s")
    proc.stdin.close()
    if proc.wait() != 0:
        sys.exit("ffmpeg failed")
    print(f"done: {out}")


if __name__ == "__main__":
    main()
