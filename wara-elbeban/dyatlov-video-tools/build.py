#!/usr/bin/env python3
# Build the draft video: scene timings from script anchors -> Ken Burns clips -> concat -> snow + subs + audio.
# usage: build.py words.json subs.ass audio.m4a out.mp4 [--preview SECONDS]
import json, re, sys, subprocess, os, random
from PIL import Image, ImageDraw, ImageFilter

words_json, ass, audio, out = sys.argv[1:5]
PREVIEW = float(sys.argv[sys.argv.index("--preview") + 1]) if "--preview" in sys.argv else None
FPS = 25
M = "/tmp/media"; WORK = "/tmp/build"; os.makedirs(WORK, exist_ok=True)
d = json.load(open(words_json))
AR_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
def norm(w):
    w = w.translate(AR_DIG); w = re.sub(r"[\u064B-\u0652\u0640]", "", w)
    w = re.sub(r"[إأآا]", "ا", w).replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"[^\w]", "", w)
NW = [norm(w) for w in d["words"]]
def find(snip, after):
    s = [norm(x) for x in snip.split()]
    for i in range(after, len(NW) - len(s) + 1):
        if NW[i:i + len(s)] == s: return i
    raise SystemExit(f"anchor not found after {after}: {snip}")

C = lambda n: f"{M}/cards/{n}.png"; G = lambda n: f"{M}/graded/{n}"
# (anchor, asset, motion)  motion: in / out / left / right / up / still
SCENES = [
 ("تخيل إنك نايم", G("woods2_night.jpg"), "in"),
 ("وفجأة", G("tent_dark.jpg"), "in"),
 ("ده حصل فعلًا", C("c01_hook"), "in"),
 ("والليلة هحكيلكم", G("tent.jpg"), "left"),
 ("أهلًا بيكم", C("c02_logo"), "in"),
 ("الحلقة دي أطول", G("woods1.jpg"), "in"),
 ("هنمشي مع الشباب", C("n02_steps"), "in"),
 ("وفي الآخر هنحط", C("c27_doors"), "in"),
 ("إحنا في يناير", C("c03_jan1959"), "in"),
 ("في روسيا أيام", C("c04_map"), "in"),
 ("عشر شباب", C("c05_group10"), "in"),
 ("ناس بتحب الجبال", G("hiker1958.jpg"), "in"),
 ("قائدهم كان", C("c06_leader"), "in"),
 ("وكان معاهم أصغر", C("c07_two"), "in"),
 ("الرحلة كانت مصنفة", G("woods1.jpg"), "right"),
 ("واتفقوا إن أول", C("c08_telegram"), "in"),
 ("في الأيام الأولى", C("c09_yudin"), "in"),
 ("حضن صحابه", G("woods2.jpg"), "out"),
 ("كملوا التسعة", C("c10_nine"), "in"),
 ("الحاجة اللي بتوجع", C("n01_diary"), "in"),
 ("وفي يوم، كتبوا", C("c11_newspaper"), "in"),
 ("يوم ١ فبراير", C("c12_feb1"), "in"),
 ("وبدل ما ينزلوا", G("model3d.png"), "in"),
 ("الجبل ده، السكان", C("c13_deadmtn"), "in"),
 ("حفروا في التلج", G("woods1_night.jpg"), "in"),
 ("دي آخر حاجة", C("c14_night"), "in"),
 ("يوم ١٢ فبراير جه", C("c15_notelegram"), "in"),
 ("في الأول محدش", G("woods2.jpg"), "right"),
 ("ويوم ٢٠ فبراير", C("c16_search"), "in"),
 ("يوم ٢٦ فبراير", C("c17_found"), "in"),
 ("كانت نص مدفونة", G("tent.jpg"), "in"),
 ("طلعوا بنتيجة", C("c18_cut"), "in"),
 ("ودخلوا الخيمة", C("c19_items"), "in"),
 ("برا الخيمة، لقوا", C("c20_route1"), "still"),
 ("وخلّي بالك من التفصيلة", C("c21_walking"), "in"),
 ("يعني إيه اللي يخليك", G("tent_dark.jpg"), "out"),
 ("تاني يوم، عند طرف", C("c20_route2"), "still"),
 ("الاتنين بالهدوم", C("n03_fire"), "in"),
 ("والشجرة نفسها", C("n04_cedar"), "up"),
 ("وبين الشجرة والخيمة", C("c20_route3"), "still"),
 ("الشاب التالت كان", C("n05_head"), "in"),
 ("الخمسة دول ماتوا", C("c22_five"), "in"),
 ("البحث فضل شهور", C("n06_months"), "in"),
 ("لحد يوم ٤ مايو", C("c23_may4"), "in"),
 ("على بعد حوالي ٧٥", C("c20_route4"), "still"),
 ("وهنا الحكاية بقت", C("c24_injury"), "in"),
 ("وأصغر بنت اتلقت", C("n07_ravine"), "in"),
 ("الأربعة دول كانوا", C("n08_clothes"), "in"),
 ("ولما فحصوا الهدوم", C("c25_radiation"), "in"),
 ("في مايو ١٩٥٩، التحقيق", G("casefile.jpg"), "in"),
 ("يعني إيه قوة", C("c26_verdict"), "in"),
 ("بس الملف لما", C("c27_doors"), "in"),
 ("الباب الأول", C("c28_door1"), "in"),
 ("الباب التاني", C("c28_door2"), "in"),
 ("الباب التالت", C("c28_door3"), "in"),
 ("الباب الرابع", C("c28_door4"), "in"),
 ("بعد ستين سنة", C("c29_timeline"), "in"),
 ("وفي يناير ٢٠٢١", G("model3d.png"), "left"),
 ("الحفرة اللي عملوها", C("n09_slab"), "in"),
 ("والطريف إنهم", C("n10_cartoon"), "in"),
 ("بس حتى العلماء", G("woods2_night.jpg"), "in"),
 ("ليه مشيوا كيلو", C("c30_q1"), "in"),
 ("ليه الأربعة اللي", C("c30_q2"), "in"),
 ("والإشعاع… جه منين", C("c30_q3"), "in"),
 ("فاكرين الشاب اللي", G("tomb.jpg"), "in"),
 ("وبيتقال إنه قال", C("c31_quote"), "in"),
 ("إنت بقى", C("c32_cta"), "in"),
 ("ونتقابل", C("c33_outro"), "in"),
]
dur_total = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]).decode())
idx, starts = 0, []
for a, _, _ in SCENES:
    idx = find(a, idx); starts.append(0.0 if not starts else max(d["start"][idx] - 0.15, starts[-1] + 1.0)); idx += 1
starts[0] = 0.0
ends = starts[1:] + [dur_total]
if PREVIEW: dur_total = PREVIEW
plan = []
for (a, asset, mo), s, e in zip(SCENES, starts, ends):
    if s >= dur_total: break
    plan.append((s, min(e, dur_total), asset, mo, a))
json.dump(plan, open(f"{WORK}/plan.json", "w"), ensure_ascii=False, indent=1)

def zoom_expr(mo, n):
    p = f"(on/{max(n-1,1)})"
    z, x, y = "1.0+0.08*" + p, "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    if mo == "out": z = "1.08-0.08*" + p
    if mo == "left": z = "1.08"; x = f"(iw-iw/zoom)*(1-{p})"
    if mo == "right": z = "1.08"; x = f"(iw-iw/zoom)*{p}"
    if mo == "up": z = "1.08"; y = f"(ih-ih/zoom)*(1-{p})"
    if mo == "still": z = "1.0"
    return z, x, y

clips = []
for k, (s, e, asset, mo, a) in enumerate(plan):
    n = max(2, round((e - s) * FPS)); f = f"{WORK}/clip_{k:03d}.mp4"
    z, x, y = zoom_expr(mo, n)
    vf = (f"scale=2304:1296,zoompan=z='{z}':x='{x}':y='{y}':d={n}:s=1920x1080:fps={FPS},"
          f"fade=t=in:st=0:d=0.3,fade=t=out:st={max(0,n/FPS-0.3):.2f}:d=0.3,format=yuv420p")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", asset, "-vf", vf, "-frames:v", str(n),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", f], check=True)
    clips.append(f); print(f"{k:02d} {s:7.1f}-{e:7.1f} {os.path.basename(asset)} {mo}", flush=True)
open(f"{WORK}/list.txt", "w").write("".join(f"file '{c}'\n" for c in clips))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{WORK}/list.txt", "-c", "copy", f"{WORK}/base.mp4"], check=True)

# snow layer: two stacked copies so it can scroll seamlessly
rnd = random.Random(7); sn = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0)); sd = ImageDraw.Draw(sn)
for _ in range(500):
    x, y, r = rnd.randint(0, 1919), rnd.randint(0, 1079), rnd.choice([1, 1, 1.5, 2, 2.5, 3])
    sd.ellipse([x - r, y - r, x + r, y + r], fill=(235, 240, 248, rnd.randint(60, 170)))
sn = sn.filter(ImageFilter.GaussianBlur(0.8)); tall = Image.new("RGBA", (1920, 2160)); tall.paste(sn, (0, 0)); tall.paste(sn, (0, 1080))
tall.save(f"{WORK}/snow.png")
fontsdir = "/tmp/fonts"
fc = (f"[1:v]format=rgba,colorchannelmixer=aa=0.55[s];[0:v][s]overlay=x=0:y='-1080+mod(t*45\\,1080)':shortest=1,"
      f"ass={ass}:fontsdir={fontsdir}[v]")
cmd = ["ffmpeg", "-v", "error", "-y", "-i", f"{WORK}/base.mp4", "-loop", "1", "-i", f"{WORK}/snow.png", "-i", audio,
       "-filter_complex", fc, "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "fast", "-crf", "21",
       "-c:a", "aac", "-b:a", "192k", "-t", f"{dur_total:.2f}", "-movflags", "+faststart", out]
subprocess.run(cmd, check=True); print("DONE", out)
