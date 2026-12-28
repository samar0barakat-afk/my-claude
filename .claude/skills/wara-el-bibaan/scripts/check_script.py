#!/usr/bin/env python3
"""Check an episode script before the owner sees it: length, formal Arabic, lines that need the picture, long sentences.

Usage: check_script.py 02-script.md [--wpm 130] [--max-minutes 12]
Exit code 1 when something must be looked at. It finds wording only: whether the story grips is judged by reading.
"""
import argparse
import re
import sys

from compare import norm, spoken_text

# Only words that spoken Egyptian does not use, so a hit is worth a look.
FORMAL = """لم لن سوف حيث إذ الذي التي الذين هذا هذه ذلك تلك هؤلاء ليس ليست لديه لديها لدى يتم سوى أيضا كذلك
بينما عندما ثمة آنذاك"""
PICTURE = ["زي ما انتوا شايفين", "زي ما إنتوا شايفين", "زي ما شايفين", "شايفين الصورة", "في الصورة دي", "الصورة اللي قدام",
           "اللي قدامكم", "على الشاشة قدام", "بصوا على", "بصوا هنا", "بص على الصورة", "الخريطة دي", "المشهد ده قدام", "شوفوا الصورة"]
NEXT = ["الحلقة الجاية", "الحلقه الجايه", "المرة الجاية", "الفيديو الجاي", "الحلقة القادمة"]
MAX_WORDS = 22


def problems(markdown, wpm=130, max_minutes=12):
    spoken = re.sub(r"[*_`]|/{2,}", " ", spoken_text(markdown))
    words = re.findall(r"[^\W_]+", norm(spoken))
    out, minutes = [], len(words) / wpm
    if minutes > max_minutes:
        out.append(("الطول", f"{minutes:.1f} دقيقة، والحد {max_minutes}"))
    formal = {norm(w) for w in FORMAL.split()}
    for line in filter(None, map(str.strip, spoken.splitlines())):
        flat = " ".join(re.findall(r"[^\W_]+", norm(line)))
        hits = [w for w in flat.split() if w in formal or (w[0] in "وف" and w[1:] in formal)]
        if hits:
            out.append(("فصحى", f"{', '.join(hits)}: {line[:90]}"))
        for name, phrases in (("محتاج الصورة", PICTURE), ("ذكر الحلقة الجاية", NEXT)):
            if any(norm(p) in flat for p in phrases):
                out.append((name, line[:90]))
        for s in re.split(r"[.!؟?…]+", line):
            n = len(re.findall(r"[^\W_]+", s))
            if n > MAX_WORDS:
                out.append(("جملة طويلة", f"{n} كلمة: {s.strip()[:90]}"))
    return len(words), minutes, out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("script")
    p.add_argument("--wpm", type=float, default=130)
    p.add_argument("--max-minutes", type=float, default=12)
    a = p.parse_args()
    with open(a.script, encoding="utf-8") as f:
        count, minutes, found = problems(f.read(), a.wpm, a.max_minutes)
    if not count:
        sys.exit("No spoken words found.")
    print(f"{count} كلمة، حوالي {minutes:.1f} دقيقة من غير الوقفات. ملاحظات: {len(found)}")
    for kind, text in found:
        print(f"- {kind} | {text}")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
