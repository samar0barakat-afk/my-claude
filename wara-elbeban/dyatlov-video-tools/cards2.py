#!/usr/bin/env python3
# Extra brand cards (v5) to replace repeated stock photos. Original artwork.
import sys, math, random
sys.argv = sys.argv[:2]
from cards import *  # noqa

def diary_card(name):
    im = base(21); d = ImageDraw.Draw(im)
    # notebook page, slightly tilted
    pg = Image.new("RGBA", (760, 560), (0, 0, 0, 0)); pd = ImageDraw.Draw(pg)
    pd.rounded_rectangle([0, 0, 759, 559], 14, fill=(214, 202, 168))
    for k in range(9): pd.line([(50, 110 + k * 48), (710, 110 + k * 48)], fill=(150, 140, 115), width=2)
    pd.line([(660, 0), (660, 559)], fill=(181, 82, 59), width=3)
    rnd = random.Random(4)
    for k in range(8):  # scribble "handwriting"
        x = 640; y = 100 + k * 48
        while x > 80 + rnd.randint(0, 200):
            w = rnd.randint(30, 90); pd.line([(x - w, y), (x, y - 6)], fill=(60, 55, 50), width=3); x -= w + 14
    text(pd, (380, 52), "يوميات الرحلة", kufi(52), (60, 50, 40))
    pg = pg.rotate(4, expand=True, resample=Image.BICUBIC)
    im.paste(pg, (W // 2 - pg.width // 2 + 160, 170), pg)
    # simple camera
    cx, cy = 560, 640
    d.rounded_rectangle([cx - 170, cy - 100, cx + 170, cy + 110], 22, fill=(40, 46, 56), outline=BEIGE, width=5)
    d.rectangle([cx - 60, cy - 135, cx + 30, cy - 100], fill=(40, 46, 56), outline=BEIGE, width=5)
    d.ellipse([cx - 75, cy - 70, cx + 75, cy + 80], outline=AMBER, width=8)
    d.ellipse([cx - 35, cy - 30, cx + 35, cy + 40], fill=(20, 24, 30))
    text(d, (W // 2, 850), "كتبوا كل يوم… وصوّروا كل حاجة", cairo(54, 700), BEIGE)
    save(im, name)

def steps_card(name):
    im = base(22); d = ImageDraw.Draw(im)
    rnd = random.Random(7)
    for k in range(14):  # footprints climbing right-to-left
        x = 1650 - k * 105; y = 930 - k * 26 + (25 if k % 2 else -25)
        a = -0.35
        for (dx, dy, r) in ((0, 0, 22), (0, -38, 16)):
            d.ellipse([x + dx - r * 0.7, y + dy - r, x + dx + r * 0.7, y + dy + r], fill=(60, 70, 84))
    text(d, (W // 2, 300), "خطوة بخطوة", kufi(130), BEIGE)
    text(d, (W // 2, 420), "من أول يوم في الرحلة", cairo(50, 600), MUTED)
    save(im, name)

def fire_card(name):
    im = base(23, glow=(W // 2, 640)); d = ImageDraw.Draw(im)
    cx, cy = W // 2, 700
    for k in range(5):  # logs
        a = k * math.pi / 5; dx, dy = 160 * math.cos(a), 40 * math.sin(a)
        d.line([(cx - dx, cy + 30 - dy), (cx + dx, cy + 30 + dy)], fill=(70, 55, 45), width=26)
    rnd = random.Random(3)
    for k in range(40):  # dying embers
        x = cx + rnd.gauss(0, 70); y = cy + rnd.gauss(0, 18); r = rnd.uniform(3, 9)
        d.ellipse([x - r, y - r, x + r, y + r], fill=rnd.choice([RUST, AMBER, (120, 60, 40)]))
    for k in range(6):  # thin smoke
        x0 = cx + rnd.uniform(-40, 40)
        pts = [(x0 + 30 * math.sin(i / 3 + k), cy - 40 - i * 22) for i in range(14)]
        d.line(pts, fill=(70, 78, 90), width=3)
    text(d, (W // 2, 230), "هدوم داخلية بس", kufi(110), BEIGE)
    text(d, (W // 2, 350), "وجنبهم نار صغيرة… اتطفت", cairo(52, 600), AMBER)
    save(im, name)

def cedar_card(name):
    im = base(24); d = ImageDraw.Draw(im)
    cx, gy = 820, 960
    d.rectangle([cx - 28, gy - 700, cx + 28, gy], fill=(80, 64, 50))
    rnd = random.Random(5)
    for k in range(14):
        y = gy - 120 - k * 50; L = 260 - k * 12
        if y > gy - 120 - 5 * 50 - 1 and k < 6:  # lower branches broken
            for s in (-1, 1):
                d.line([(cx, y), (cx + s * 70, y - 12)], fill=(80, 64, 50), width=12)
                d.line([(cx + s * 70, y - 12), (cx + s * 90, y + 30)], fill=(80, 64, 50), width=7)
        else:
            for s in (-1, 1):
                d.line([(cx, y), (cx + s * L, y + 40)], fill=(54, 76, 64), width=16)
    # height marker
    mx = 1180; top = gy - 120 - 5 * 50
    d.line([(mx, gy), (mx, top)], fill=AMBER, width=5)
    for y in (gy, top): d.line([(mx - 25, y), (mx + 25, y)], fill=AMBER, width=5)
    text(d, (mx + 50, (gy + top) // 2), "حوالي ٥ متر", cairo(56, 800), AMBER, anchor="lm")
    text(d, (mx + 50, (gy + top) // 2 + 80), "فروع مكسورة", cairo(46, 600), BEIGE, anchor="lm")
    text(d, (W // 2, 120), "الشجرة", kufi(90), BEIGE)
    save(im, name)

def months_card(name):
    im = base(25); d = ImageDraw.Draw(im)
    ms = ["فبراير", "مارس", "أبريل", "مايو"]
    xs = [W // 2 + (1.5 - k) * 360 for k in range(4)]
    d.line([(xs[-1] - 120, 560), (xs[0] + 120, 560)], fill=(60, 68, 80), width=4)
    for k, (x, m) in enumerate(zip(xs, ms)):
        col = AMBER if k == 3 else STEEL
        d.ellipse([x - 16, 544, x + 16, 576], fill=col)
        text(d, (x, 480), m, kufi(70), BEIGE if k < 3 else AMBER)
    rnd = random.Random(9)
    for _ in range(260):
        x = rnd.uniform(0, W); y = rnd.uniform(790, H); r = rnd.uniform(1, 3)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(200, 210, 225))
    text(d, (W // 2, 720), "شهور من البحث… والتلج مغطي كل حاجة", cairo(54, 700), BEIGE)
    save(im, name)

def ravine_card(name):
    im = base(26); d = ImageDraw.Draw(im)
    # cross-section: two banks, a creek bed, 4 m of snow on top
    left = [(0, 380), (560, 420), (820, 760), (1100, 760), (1360, 420), (W, 380), (W, H), (0, H)]
    d.polygon(left, fill=(44, 50, 60))
    d.polygon([(560, 420), (820, 760), (1100, 760), (1360, 420)], fill=(200, 210, 222))
    d.line([(820, 760), (1100, 760)], fill=(90, 120, 150), width=10)
    d.line([(1440, 420), (1440, 760)], fill=AMBER, width=5)
    for y in (420, 760): d.line([(1415, y), (1465, y)], fill=AMBER, width=5)
    text(d, (1490, 590), "حوالي ٤ متر تلج", cairo(52, 800), AMBER, anchor="lm")
    text(d, (W // 2, 170), "الوادي", kufi(100), BEIGE)
    text(d, (W // 2, 280), "هنا اتلقى الأربعة الأخيرين", cairo(50, 600), MUTED)
    save(im, name)

def slab_card(name):
    im = base(27); d = ImageDraw.Draw(im)
    # slope with tent cut, wind-loaded snow, slab releasing
    d.polygon([(0, 260), (W, 860), (W, H), (0, H)], fill=(44, 50, 60))
    d.polygon([(0, 200), (900, 480), (900, 540), (0, 260)], fill=(200, 210, 222))  # wind-loaded snow
    tx = 1000; ty = 260 + (860 - 260) * tx / W
    d.polygon([(tx - 90, ty + 10), (tx + 90, ty + 70), (tx + 20, ty - 60)], outline=BEIGE, width=6)
    d.line([(860, 470), (960, 560)], fill=RUST, width=8)  # cut into slope
    for k in range(6):  # wind arrows
        y = 120 + k * 40; x = 120 + k * 60
        d.line([(x, y), (x + 220, y + 60)], fill=STEEL, width=4)
        d.polygon([(x + 220, y + 60), (x + 196, y + 38), (x + 192, y + 70)], fill=STEEL)
    text(d, (420, 600), "ريح بتكوّم تلج ساعة ورا ساعة", cairo(42, 700), STEEL)
    text(d, (1250, 350), "الحفرة اللي عملوها للخيمة", cairo(42, 700), RUST)
    text(d, (1330, 140), "لوح تلج ممكن ينزل بعد ساعات… ومن غير آثار كتير", cairo(50, 700), BEIGE)
    text(d, (W - 60, H - 40), "رسم توضيحي — مش بمقياس رسم", cairo(26, 500), MUTED, anchor="rm")
    save(im, name)

if __name__ == "__main__":
    diary_card("n01_diary")
    steps_card("n02_steps")
    fire_card("n03_fire")
    cedar_card("n04_cedar")
    title_card("n05_head", "شرخ صغير في الراس", "بس الدكاترة قالوا إنه مش هو اللي موّته", seed=28)
    months_card("n06_months")
    ravine_card("n07_ravine")
    title_card("n08_clothes", "لابسين هدوم مش بتاعتهم", "مقطوعة من صحابهم… عشان اللي فاضل يدفى", seed=29, big_size=105)
    slab_card("n09_slab")
    title_card("n10_cartoon", "برنامج تلج… من فيلم كرتون", "عشان يشوفوا التلج ده يعمل إيه في جسم الإنسان", seed=30, big_size=105)
