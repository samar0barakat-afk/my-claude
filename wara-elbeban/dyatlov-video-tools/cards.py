#!/usr/bin/env python3
# Brand cards for "ورا البيبان" — Dyatlov episode. Original artwork, no third-party assets.
import os, sys, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
BG = (14, 17, 22); DEEP = (5, 7, 10)
BEIGE = (217, 203, 163); AMBER = (224, 164, 88); RUST = (181, 82, 59)
STEEL = (127, 155, 184); MUTED = (169, 180, 194)
F = "/tmp/fonts"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/media/cards"
os.makedirs(OUT, exist_ok=True)

def font(name, size, wght=None):
    f = ImageFont.truetype(f"{F}/{name}", size, layout_engine=ImageFont.Layout.RAQM)
    if wght:
        try: f.set_variation_by_axes([wght] if name != "Cairo.ttf" else [0, wght])
        except Exception:
            try: f.set_variation_by_axes([wght])
            except Exception: pass
    return f

def kufi(s, w=700): return font("ReemKufi.ttf", s, w)
def cairo(s, w=600): return font("Cairo.ttf", s, w)

def base(seed=1, glow=None):
    rnd = random.Random(seed)
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    # soft radial light
    g = Image.new("L", (W, H), 0); gd = ImageDraw.Draw(g)
    cx, cy = (W // 2, H // 2) if glow is None else glow
    for r in range(900, 0, -30):
        gd.ellipse([cx - r * 1.4, cy - r, cx + r * 1.4, cy + r], fill=int(28 * (1 - r / 900)))
    g = g.filter(ImageFilter.GaussianBlur(60))
    im = Image.composite(Image.new("RGB", (W, H), (32, 38, 48)), im, g)
    # grain
    n = Image.effect_noise((W, H), 18).convert("RGB")
    im = Image.blend(im, n, 0.05)
    return im

def vignette(im, k=0.65):
    m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m)
    d.ellipse([-W * 0.15, -H * 0.25, W * 1.15, H * 1.25], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(220))
    dark = Image.new("RGB", (W, H), DEEP)
    return Image.composite(im, Image.blend(im, dark, k), m)

def text(d, xy, s, f, fill, anchor="mm", **kw):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, direction="rtl", language="ar", **kw)

def door(d, cx, cy, scale=1.0, glow=AMBER, lw=10):
    # same geometry as the channel logo (300x330 viewBox)
    s = scale; ox, oy = cx - 150 * s, cy - 165 * s
    P = lambda x, y: (ox + x * s, oy + y * s)
    d.arc([*P(30, 20), *P(270, 260)], 180, 360, fill=BEIGE, width=int(lw * s))
    d.line([P(30, 140), P(30, 330)], fill=BEIGE, width=int(lw * s))
    d.line([P(270, 140), P(270, 330)], fill=BEIGE, width=int(lw * s))
    d.pieslice([*P(62, 58), *P(238, 234)], 180, 360, fill=DEEP)
    d.rectangle([*P(62, 146), *P(238, 330)], fill=DEEP)
    d.rectangle([*P(132, 70), *P(168, 330)], fill=tuple(int(c * 0.25 + b * 0.75) for c, b in zip(glow, DEEP)))
    d.rectangle([*P(146, 70), *P(154, 330)], fill=glow)
    for y, x0, x1, a in [(250, 62, 238, .55), (282, 78, 222, .4), (312, 94, 206, .25)]:
        col = tuple(int(c * a + b * (1 - a)) for c, b in zip(BEIGE, BG))
        d.line([P(x0, y), P(x1, y)], fill=col, width=max(2, int(5 * s)))

def save(im, name):
    vignette(im).save(f"{OUT}/{name}.png"); print(name)

# ---------- cards ----------
def title_card(name, big, small=None, seed=1, big_col=BEIGE, small_col=MUTED, big_size=120):
    im = base(seed); d = ImageDraw.Draw(im)
    y = H // 2 - (40 if small else 0)
    text(d, (W // 2, y), big, kufi(big_size), big_col)
    if small: text(d, (W // 2, y + big_size * 0.95), small, cairo(48, 600), small_col)
    save(im, name)

def date_card(name, date, sub, seed=2):
    im = base(seed); d = ImageDraw.Draw(im)
    d.line([(W // 2 - 260, H // 2 + 70), (W // 2 + 260, H // 2 + 70)], fill=AMBER, width=3)
    text(d, (W // 2, H // 2 - 30), date, kufi(150), BEIGE)
    text(d, (W // 2, H // 2 + 140), sub, cairo(46, 500), MUTED)
    save(im, name)

def logo_card(name):
    im = base(3); d = ImageDraw.Draw(im)
    door(d, W // 2, H // 2 - 110, 1.1)
    text(d, (W // 2, H // 2 + 150), "ورا", kufi(110), BEIGE)
    text(d, (W // 2, H // 2 + 245), "البيبان", font("ReemKufi.ttf", 64, 500), AMBER)
    save(im, name)

def person(d, cx, base_y, h, col, woman=False):
    r = h * 0.11
    d.ellipse([cx - r, base_y - h, cx + r, base_y - h + 2 * r], fill=col)
    bw = h * 0.17
    if woman:
        d.polygon([(cx - bw * 0.7, base_y - h + 2.3 * r), (cx + bw * 0.7, base_y - h + 2.3 * r), (cx + bw * 1.3, base_y - h * 0.32), (cx - bw * 1.3, base_y - h * 0.32)], fill=col)
    else:
        d.rounded_rectangle([cx - bw, base_y - h + 2.3 * r, cx + bw, base_y - h * 0.38], radius=int(bw * 0.6), fill=col)
    d.rectangle([cx - bw * 0.75, base_y - h * 0.38, cx - bw * 0.15, base_y], fill=col)
    d.rectangle([cx + bw * 0.15, base_y - h * 0.38, cx + bw * 0.75, base_y], fill=col)

def group_card(name, highlight=None, gone=(), caption="", seed=4):
    # 10 members: index 0 = Dyatlov (leader), women at 3 and 6, 8 = oldest, 9 = Yudin
    im = base(seed); d = ImageDraw.Draw(im)
    women = {3, 6}; xs = [W // 2 + (i - 4.5) * 150 for i in range(10)]
    for i, x in enumerate(reversed(xs)):
        col = (54, 62, 74)
        if highlight and i in highlight: col = AMBER
        if i in gone: col = (34, 39, 47)
        person(d, x, 700, 320, col, woman=i in women)
    if caption: text(d, (W // 2, 840), caption, cairo(54, 700), BEIGE)
    save(im, name)

def counter_card(name, n_found, n_left, line1, line2, seed=5):
    im = base(seed); d = ImageDraw.Draw(im)
    xs = [W // 2 + (i - 4) * 150 for i in range(9)]
    for i, x in enumerate(reversed(xs)):
        person(d, x, 640, 300, (40, 46, 56) if i < n_found else STEEL)
    text(d, (W // 2, 780), line1, kufi(80), BEIGE)
    text(d, (W // 2, 880), line2, cairo(52, 700), AMBER)
    save(im, name)

def telegram_card(name):
    im = base(6); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 460, 230, 1460, 830
    d.rectangle([x0, y0, x1, y1], fill=(206, 196, 168)); d.rectangle([x0 + 18, y0 + 18, x1 - 18, y1 - 18], outline=(120, 100, 70), width=3)
    text(d, ((x0 + x1) // 2, y0 + 90), "تلغراف", kufi(90), (60, 45, 30))
    for k, ln in enumerate(["أول ما نخلّص الرحلة… هنبعتلكم", "آخر ميعاد:"]):
        text(d, ((x0 + x1) // 2, y0 + 230 + k * 90), ln, cairo(48, 600), (60, 45, 30))
    text(d, ((x0 + x1) // 2, y0 + 440), "١٢ فبراير ١٩٥٩", kufi(96), RUST)
    save(im, name)

def no_telegram_card(name):
    im = base(7); d = ImageDraw.Draw(im)
    text(d, (W // 2, H // 2 - 40), "١٢ فبراير", kufi(150), BEIGE)
    text(d, (W // 2, H // 2 + 110), "… ومفيش تلغراف", cairo(60, 700), RUST)
    save(im, name)

def newspaper_card(name):
    im = base(8); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 520, 150, 1400, 950
    paper = Image.new("RGB", (x1 - x0, y1 - y0), (214, 206, 182))
    pd = ImageDraw.Draw(paper); pw = x1 - x0
    text(pd, (pw // 2, 90), "جرنال المعسكر", kufi(80), (40, 34, 28))
    pd.line([(40, 160), (pw - 40, 160)], fill=(40, 34, 28), width=4)
    for k in range(5):
        y = 230 + k * 46
        pd.line([(60, y), (pw - 60, y)], fill=(150, 140, 120), width=12)
    pd.rectangle([60, 480, pw - 60, 660], outline=RUST, width=6)
    text(pd, (pw // 2, 570), "«رجل التلج موجود»", kufi(70), RUST)
    text(pd, (pw // 2, 730), "(هزار مكتوب بإيديهم)", cairo(36, 600), (90, 80, 70))
    paper = paper.rotate(-2.5, expand=True, fillcolor=BG)
    im.paste(paper, (x0 - 20, y0 - 20))
    save(im, name)

def items_card(name):
    im = base(9); d = ImageDraw.Draw(im)
    text(d, (W // 2, 170), "كل حاجة في مكانها", kufi(84), BEIGE)
    items = ["الجزم", "الجواكت التقيلة", "الأكل", "الفلوس", "الكاميرات"]
    for k, it in enumerate(items):
        x = W - 330 - k * 315
        d.rounded_rectangle([x - 135, 420, x + 135, 640], radius=24, outline=STEEL, width=4)
        text(d, (x, 530), it, cairo(40, 700), BEIGE)
    text(d, (W // 2, 820), "تسع أشخاص سابوا كل حاجة ممكن تنقذهم… وخرجوا", cairo(50, 600), AMBER)
    save(im, name)

def route_card(name, stage):
    # schematic, not to scale: tent (right/up) -> cedar (left/down) 1.5 km; ravine 75 m from cedar
    im = base(10); d = ImageDraw.Draw(im)
    tent, cedar, ravine = (1500, 300), (520, 700), (380, 860)
    # slope hatch
    for k in range(-20, 30):
        d.line([(k * 90, 0), (k * 90 + 700, H)], fill=(22, 27, 34), width=2)
    def dash(a, b, col, n=34):
        for i in range(n):
            if i % 2: continue
            t0, t1 = i / n, (i + 1) / n
            d.line([(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0), (a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1)], fill=col, width=8)
    # tent
    d.polygon([(tent[0] - 70, tent[1] + 40), (tent[0] + 70, tent[1] + 40), (tent[0], tent[1] - 40)], outline=BEIGE, width=6)
    d.line([(tent[0] + 10, tent[1] - 25), (tent[0] + 40, tent[1] + 35)], fill=RUST, width=6)
    text(d, (tent[0], tent[1] + 100), "الخيمة", cairo(44, 700), BEIGE)
    if stage >= 1:
        dash(tent, cedar, AMBER)
        mid = ((tent[0] + cedar[0]) // 2 - 40, (tent[1] + cedar[1]) // 2 - 130)
        text(d, mid, "حوالي ١٫٥ كيلو — آثار رجلين ماشية", cairo(42, 700), AMBER)
    if stage >= 2:
        d.polygon([(cedar[0], cedar[1] - 120), (cedar[0] - 60, cedar[1]), (cedar[0] + 60, cedar[1])], fill=(60, 84, 70))
        d.rectangle([cedar[0] - 8, cedar[1], cedar[0] + 8, cedar[1] + 30], fill=(90, 70, 50))
        text(d, (cedar[0] + 210, cedar[1] - 40), "الشجرة", cairo(44, 700), BEIGE)
    if stage >= 3:
        for t in (0.28, 0.52, 0.76):
            p = (cedar[0] + (tent[0] - cedar[0]) * t, cedar[1] + (tent[1] - cedar[1]) * t + 40)
            d.ellipse([p[0] - 14, p[1] - 14, p[0] + 14, p[1] + 14], fill=STEEL)
        text(d, (1180, 720), "٣ راجعين ناحية الخيمة", cairo(42, 700), STEEL)
    if stage >= 4:
        d.line([ravine, (ravine[0] + 220, ravine[1] + 20)], fill=STEEL, width=10)
        d.line([cedar, ravine], fill=RUST, width=5)
        text(d, (ravine[0] + 300, ravine[1] + 70), "الوادي — ٧٥ متر بس", cairo(42, 700), RUST)
    text(d, (W - 60, H - 50), "رسم توضيحي — مش بمقياس رسم", cairo(26, 500), MUTED, anchor="rm")
    save(im, name)

def injury_card(name):
    im = base(11); d = ImageDraw.Draw(im)
    text(d, (W // 2, 330), "الأربعة الأخيرين", kufi(90), BEIGE)
    rows = [("اتنين:", "كسور شديدة في الضلوع"), ("واحد:", "إصابة قوية جدًا في الراس"), ("الطبيب الشرعي:", "قوة زي حادثة عربية… من غير جروح من برا")]
    for k, (a, b) in enumerate(rows):
        y = 500 + k * 110
        text(d, (W - 380, y), a, cairo(50, 800), AMBER, anchor="rm")
        text(d, (W - 400 - cairo(50, 800).getlength(a, direction="rtl"), y), b, cairo(50, 600), BEIGE, anchor="rm")
    save(im, name)

def radiation_card(name):
    im = base(12); d = ImageDraw.Draw(im)
    cx, cy, R = W // 2, 430, 190
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=AMBER)
    for a in (90, 210, 330):
        d.pieslice([cx - R + 30, cy - R + 30, cx + R - 30, cy + R - 30], a - 30, a + 30, fill=DEEP)
    d.ellipse([cx - 60, cy - 60, cx + 60, cy + 60], fill=AMBER); d.ellipse([cx - 38, cy - 38, cx + 38, cy + 38], fill=DEEP)
    text(d, (W // 2, 760), "آثار إشعاع… على هدوم واحد منهم على الأقل", cairo(56, 700), BEIGE)
    save(im, name)

def verdict_card(name):
    im = base(13); d = ImageDraw.Draw(im)
    text(d, (W // 2, 300), "مايو ١٩٥٩ — التحقيق اتقفل", cairo(52, 700), MUTED)
    d.rounded_rectangle([W // 2 - 520, 420, W // 2 + 520, 640], radius=16, outline=RUST, width=8)
    text(d, (W // 2, 530), "«قوة طبيعية قاهرة»", kufi(110), RUST)
    text(d, (W // 2, 780), "والملف راح الأرشيف السري", cairo(48, 600), BEIGE)
    save(im, name)

def doors_card(name, active=None, sub=None):
    im = base(14); d = ImageDraw.Draw(im)
    labels = ["تجربة عسكرية سرية", "ذبذبات الريح", "رجل التلج", "انهيار تلجي"]
    nums = ["١", "٢", "٣", "٤"]
    for k in range(4):
        x = W - 300 - k * 440
        on = active is None or active == k
        door(d, x, 470, 0.95, glow=AMBER if on else (70, 70, 70))
        text(d, (x, 740), f"الباب {nums[k]}", kufi(64), BEIGE if on else (80, 86, 96))
        text(d, (x, 830), labels[k], cairo(42, 700), AMBER if on else (80, 86, 96))
    if sub: text(d, (W // 2, 140), sub, kufi(80), BEIGE)
    save(im, name)

def timeline_card(name):
    im = base(15); d = ImageDraw.Draw(im)
    pts = [("١٩٥٩", "التحقيق اتقفل"), ("٢٠١٩", "روسيا فتحت القضية تاني"), ("يوليو ٢٠٢٠", "النتيجة: انهيار تلجي"), ("يناير ٢٠٢١", "دراسة سويسرية: ممكن يحصل")]
    y = 560; d.line([(220, y), (W - 220, y)], fill=STEEL, width=4)
    for k, (a, b) in enumerate(pts):
        x = W - 330 - k * 420
        d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=AMBER)
        text(d, (x, y - 90), a, kufi(60), BEIGE)
        text(d, (x, y + 90), b, cairo(36, 700), MUTED)
    save(im, name)

def questions_card(name, q, k):
    im = base(16 + k); d = ImageDraw.Draw(im)
    text(d, (W // 2, 330), "؟", kufi(260), (40, 46, 56))
    text(d, (W // 2, 560), q, cairo(62, 700), BEIGE)
    save(im, name)

def quote_card(name):
    im = base(20); d = ImageDraw.Draw(im)
    text(d, (W // 2, 380), "«لو ربنا سمحلي أسأل سؤال واحد…", kufi(78), BEIGE)
    text(d, (W // 2, 520), "هسأله: إيه اللي حصل لصحابي الليلة دي؟»", kufi(78), BEIGE)
    text(d, (W // 2, 700), "الشاب اللي رجع من أول الرحلة — عاش بعدهم ٥٤ سنة", cairo(44, 600), MUTED)
    save(im, name)

def cta_card(name):
    doors_card(name, sub="إنت مصدق أنهي باب؟ اكتب رقمه في الكومنتات")

def outro_card(name):
    im = base(21); d = ImageDraw.Draw(im)
    door(d, W // 2, H // 2 - 120, 0.9)
    text(d, (W // 2, H // 2 + 130), "ونتقابل… ورا باب تاني", kufi(90), BEIGE)
    save(im, name)

def map_card(name):
    # simple schematic: USSR silhouette is avoided; abstract latitude grid + marker
    im = base(22); d = ImageDraw.Draw(im)
    for x in range(160, W, 160): d.line([(x, 120), (x, H - 120)], fill=(24, 30, 38), width=2)
    for y in range(120, H, 120): d.line([(160, y), (W - 160, y)], fill=(24, 30, 38), width=2)
    # Ural ridge as a north-south line
    pts = [(1000, 140), (985, 260), (1010, 380), (990, 500), (1005, 620), (980, 760), (1000, 940)]
    d.line(pts, fill=STEEL, width=10, joint="curve")
    text(d, (1060, 700), "جبال الأورال", cairo(40, 700), STEEL, anchor="lm")
    mx, my = 990, 330
    for r in (60, 40): d.ellipse([mx - r, my - r, mx + r, my + r], outline=AMBER, width=4)
    d.ellipse([mx - 14, my - 14, mx + 14, my + 14], fill=AMBER)
    text(d, (mx - 90, my), "الجبل", kufi(64), AMBER, anchor="rm")
    text(d, (W - 200, 200), "روسيا — الاتحاد السوفيتي", kufi(64), BEIGE, anchor="rm")
    text(d, (W - 200, 290), "شمال جبال الأورال", cairo(44, 600), MUTED, anchor="rm")
    text(d, (W - 60, H - 50), "رسم توضيحي", cairo(26, 500), MUTED, anchor="rm")
    save(im, name)

if __name__ == "__main__":
    title_card("c01_hook", "تسع شباب… ومحدش رجع", "روسيا — فبراير ١٩٥٩", big_size=110)
    logo_card("c02_logo")
    date_card("c03_jan1959", "يناير ١٩٥٩", "روسيا — أيام الاتحاد السوفيتي")
    map_card("c04_map")
    group_card("c05_group10", caption="عشر شباب: تمن ولاد وبنتين")
    group_card("c06_leader", highlight={0}, caption="القائد: دياتلوف — ٢٣ سنة")
    group_card("c07_two", highlight={6, 8}, caption="أصغر بنت (٢٠ سنة)… وأكبرهم (حوالي ٣٧)")
    telegram_card("c08_telegram")
    group_card("c09_yudin", highlight={9}, caption="٢٨ يناير: واحد رجع لوحده")
    group_card("c10_nine", gone={9}, caption="كمّلوا التسعة")
    newspaper_card("c11_newspaper")
    date_card("c12_feb1", "١ فبراير", "الجو بيقلب… والخيمة على سفح مكشوف")
    title_card("c13_deadmtn", "«الجبل الميت»", "اسم الجبل عند السكان الأصليين — حسب الترجمة المتداولة", big_size=130)
    date_card("c14_night", "ليلة ١ لـ ٢ فبراير", "اللي حصل بعد كده… محدش يعرفه لحد النهارده")
    no_telegram_card("c15_notelegram")
    date_card("c16_search", "٢٠ فبراير", "أول فرق البحث تطلع")
    date_card("c17_found", "٢٦ فبراير", "لمحوا الخيمة على سفح الجبل")
    title_card("c18_cut", "القطع اتعمل من جوه", "يعني هم اللي قطعوا خيمتهم بإيديهم", big_col=RUST)
    items_card("c19_items")
    for s in range(1, 5): route_card(f"c20_route{s}", s)
    title_card("c21_walking", "ماشيين… مش بيجروا", "ورا بعض، بالترتيب، نازلين ناحية الغابة")
    counter_card("c22_five", 5, 4, "خمسة اتلقوا", "فاضل أربعة")
    date_card("c23_may4", "٤ مايو", "تحت حوالي ٤ متر تلج… في وادي صغير")
    injury_card("c24_injury")
    radiation_card("c25_radiation")
    verdict_card("c26_verdict")
    doors_card("c27_doors", sub="أربع تفسيرات مشهورة… أربع أبواب")
    for k in range(4): doors_card(f"c28_door{k+1}", active=k)
    timeline_card("c29_timeline")
    for k, q in enumerate(["ليه مشيوا كيلو ونص في الضلمة؟", "ليه الأربعة اتلقوا بعيد خالص عن الخيمة؟", "والإشعاع… جه منين؟"]):
        questions_card(f"c30_q{k+1}", q, k)
    quote_card("c31_quote")
    cta_card("c32_cta")
    outro_card("c33_outro")
