#!/usr/bin/env python3
"""Compare what was heard in a recording with the written script.

Usage: compare.py SCRIPT.md WORDS.json [-o review.md]
WORDS.json comes from transcribe.py. Each row means "listen to this part again", not "this is wrong".
"""
import argparse
import json
import re
import sys

MARKS = re.compile("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]")
LETTERS = str.maketrans("أإآٱىةؤئ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "ااااي" + "هوي" + "0123456789" * 2, "ء")
TOKEN = re.compile(r"\d+(?:\.\d+)?|[^\W\d_]+")
PREFIXES = "وبلفك"  # single letters that may be written apart from the next word


def norm(text):
    text = MARKS.sub("", text).translate(LETTERS)
    text = re.sub(r"(?<=\d)[,٬،](?=\d{3}(?!\d))", "", text)
    return text.replace("٫", ".").lower()


# --- numbers ---------------------------------------------------------------------------------

def _numbers():
    units = {1: "واحد واحده", 2: "اتنين اثنين اثنان", 3: "تلاته تلات ثلاثه ثلاث", 4: "اربعه اربع",
             5: "خمسه خمس", 6: "سته ست", 7: "سبعه سبع", 8: "تمانيه تمنيه تمن تمان ثمانيه ثماني",
             9: "تسعه تسع", 10: "عشره عشر",
             11: "حداشر احداشر", 12: "اتناشر اطناشر", 13: "تلتاشر تلاتاشر تلطاشر", 14: "اربعتاشر اربعطاشر",
             15: "خمستاشر خمسطاشر", 16: "ستاشر سطاشر", 17: "سبعتاشر سبعطاشر", 18: "تمنتاشر تمنطاشر",
             19: "تسعتاشر تسعطاشر",
             20: "عشرين عشرون", 30: "تلاتين ثلاثين ثلاثون", 40: "اربعين اربعون", 50: "خمسين خمسون",
             60: "ستين ستون", 70: "سبعين سبعون", 80: "تمانين ثمانين ثمانون", 90: "تسعين تسعون",
             100: "ميه مايه ميت", 200: "ميتين مايتين", 300: "تلتميه تلتمايه ثلاثمايه", 400: "ربعميه ربعمايه اربعمايه",
             500: "خمسميه خمسمايه", 600: "ستميه ستمايه", 700: "سبعميه سبعمايه", 800: "تمنميه تمنمايه ثمانمايه",
             900: "تسعميه تسعمايه"}
    return {w: n for n, ws in units.items() for w in ws.split()}


NUMBERS = _numbers()
SCALES = {"الف": 1000, "الاف": 1000, "تلاف": 1000, "مليون": 10**6, "ملايين": 10**6}
DOUBLES = {"الفين": 2000, "مليونين": 2 * 10**6}


def is_number_word(w):
    return w in NUMBERS or w in SCALES or w in DOUBLES


def split_prefix(w):
    """('و', 'خمسين') for 'وخمسين'; no prefix when the whole word is itself a number."""
    if is_number_word(w) or w[0].isdigit():
        return "", w
    if w[0] in "وبل" and len(w) > 1 and (is_number_word(w[1:]) or w[1].isdigit()):
        return w[0], w[1:]
    return "", w


def slot(n):
    """Which decimal places a value below 1000 fills."""
    return {p for p, d in (("h", n // 100), ("t", n % 100 // 10), ("u", n % 10)) if d}


def read_number(words, i):
    """Read a number starting at words[i]. Returns (prefix, value text, next index) or None."""
    prefix, w = split_prefix(words[i])
    if w[0].isdigit():
        if "." in w or i + 1 >= len(words) or words[i + 1] not in SCALES:
            return prefix, w, i + 1
        total, part, scale, i = int(w) * SCALES[words[i + 1]], 0, SCALES[words[i + 1]], i + 2
    elif w in NUMBERS:
        total, part, scale, i = 0, NUMBERS[w], None, i + 1
    elif w in SCALES or w in DOUBLES:
        total = SCALES.get(w) or DOUBLES[w]
        part, scale, i = 0, (1000 if total < 10**6 else 10**6), i + 1
    else:
        return None

    while i < len(words):
        joined, w = split_prefix(words[i])
        if joined not in ("", "و"):
            break
        if w in SCALES and part and not joined and (scale is None or SCALES[w] < scale):
            total, part, scale = total + part * SCALES[w], 0, SCALES[w]
        elif (w in SCALES or w in DOUBLES) and joined and not part and scale == 10**6 and \
                (SCALES.get(w) or DOUBLES[w]) < scale:
            total, scale = total + (SCALES.get(w) or DOUBLES[w]), 1000
        elif w in NUMBERS:
            n = NUMBERS[w]
            if not part:
                fits = scale is not None
            elif part % 100 == 0:
                fits = n < 100
            else:  # "تسعة وخمسين": the unit comes first and needs the و
                fits = joined and slot(part) <= {"h", "u"} and slot(n) == {"t"} and n >= 20
            if not fits:
                break
            part += n
        else:
            break
        i += 1
    return prefix, str(total + part), i


# --- words -----------------------------------------------------------------------------------

def tokenize(items):
    """items: (text, start, end). Returns dicts with key (compared), text (shown), start, end."""
    raw = []
    for text, start, end in items:
        shown = text.strip()
        found = TOKEN.findall(norm(text))
        for n, key in enumerate(found):
            raw.append({"key": key, "text": shown if n == 0 else "", "start": start, "end": end})

    words = []
    for t in raw:  # "و 1959" -> "و1959"
        if words and words[-1]["key"] in PREFIXES and len(words[-1]["key"]) == 1:
            words[-1] = merge([words[-1], t], words[-1]["key"] + t["key"])
        else:
            words.append(t)

    keys, out, i = [w["key"] for w in words], [], 0
    while i < len(words):
        number = read_number(keys, i)
        if number:
            prefix, value, j = number
            out.append(merge(words[i:j], prefix + value))
            i = j
        else:
            out.append(words[i])
            i += 1
    return out


def merge(parts, key):
    return {"key": key, "text": " ".join(p["text"] for p in parts if p["text"]),
            "start": parts[0]["start"], "end": parts[-1]["end"]}


def spoken_text(markdown):
    """Keep only what is meant to be said (see references/script.md)."""
    lines = []
    for line in re.sub(r"<!--.*?-->", "", markdown, flags=re.S).splitlines():
        s = line.strip()
        if s.startswith("#"):
            if "المصادر" in s:
                break
            continue
        if s.startswith((">", "|")):
            continue
        lines.append(re.sub(r"\[[^\]]*\]", " ", s))
    return "\n".join(lines)


# --- alignment -------------------------------------------------------------------------------

def align(a, b):
    """Cheapest word alignment. Returns (i or None, j or None) pairs in order."""
    def pairs(w):
        w = f"^{w}$"
        return {w[k:k + 2] for k in range(len(w) - 1)}

    pa, pb = [pairs(w["key"]) for w in a], [pairs(w["key"]) for w in b]
    prev = [float(j) for j in range(len(b) + 1)]
    steps = []
    for i, wa in enumerate(a):
        row, step = [i + 1.0], bytearray(len(b) + 1)
        step[0] = 1
        ka, sa = wa["key"], pa[i]
        for j, wb in enumerate(b):
            if ka == wb["key"]:
                sub = prev[j]
            else:  # similar words are cheaper to pair than unrelated ones
                sub = prev[j] + 1.6 - 2 * len(sa & pb[j]) / (len(sa) + len(pb[j]))
            best, move = sub, 0
            if prev[j + 1] + 1 < best:
                best, move = prev[j + 1] + 1, 1
            if row[j] + 1 < best:
                best, move = row[j] + 1, 2
            row.append(best)
            step[j + 1] = move
        steps.append(step)
        prev = row

    path, i, j = [], len(a), len(b)
    while i or j:
        move = 2 if not i else steps[i - 1][j]
        if move == 0:
            i, j = i - 1, j - 1
            path.append((i, j))
        elif move == 1:
            i -= 1
            path.append((i, None))
        else:
            j -= 1
            path.append((None, j))
    return path[::-1]


def compare(script_text, heard_words):
    """Returns (rows, number of script words, number of those matched)."""
    a = tokenize([(w, None, None) for w in script_text.split()])
    b = tokenize([(w["word"], w["start"], w["end"]) for w in heard_words])
    rows, group, matched, last = [], [], 0, None

    def close(following):
        nonlocal matched
        if not group:
            return
        wa = [a[i] for i, _ in group if i is not None]
        wb = [b[j] for _, j in group if j is not None]
        if "".join(w["key"] for w in wa) == "".join(w["key"] for w in wb):
            matched += len(wa)  # only the spacing differs: "ما شافش" / "ماشافش"
        else:
            first = group[0][0] if group[0][0] is not None else following
            rows.append({
                "time": wb[0]["start"] if wb else (last["end"] if last else 0.0),
                "written": " ".join(w["text"] for w in wa if w["text"]),
                "heard": " ".join(w["text"] for w in wb if w["text"]),
                "kind": "مختلف" if wa and wb else "ناقص" if wa else "زيادة",
                "after": " ".join(w["text"] for w in a[max(0, first - 3):first] if w["text"]),
            })
        group.clear()

    for i, j in align(a, b):
        if i is not None and j is not None and a[i]["key"] == b[j]["key"]:
            close(i)
            matched += 1
        else:
            group.append((i, j))
        if j is not None and not group:
            last = b[j]
    close(len(a))
    return rows, len(a), matched


# --- report ----------------------------------------------------------------------------------

def report(rows, total, matched):
    def cell(s):
        return s.replace("|", "/") or "—"

    out = ["# مراجعة التسجيل", "",
           "كل صف معناه «اسمعي الجزء ده تاني»، مش «النطق غلط». البرنامج ممكن يغلط في العامية والأسماء.", "",
           f"كلمات السيناريو: {total}. المطابق: {matched}. أماكن للسماع: {len(rows)}.", ""]
    if matched < total / 2:
        out += ["**تنبيه:** أقل من نص الكلام متطابق. اتأكدي إن ده التسجيل والسيناريو الصح.", ""]
    if rows:
        out += ["| الوقت | المكتوب | المسموع | نوع الاختلاف | بعد كلمة |", "|---|---|---|---|---|"]
        for r in rows:
            t = int(r["time"])
            out.append(f"| {t // 60:02d}:{t % 60:02d} | {cell(r['written'])} | {cell(r['heard'])} "
                       f"| {r['kind']} | {cell(r['after'])} |")
    else:
        out.append("مفيش اختلافات ظاهرة. برضه اسمعي التسجيل كامل مرة.")
    return "\n".join(out) + "\n"


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("script")
    p.add_argument("words")
    p.add_argument("-o", "--output")
    a = p.parse_args()

    with open(a.script, encoding="utf-8") as f:
        text = spoken_text(f.read())
    with open(a.words, encoding="utf-8") as f:
        heard = json.load(f)["words"]
    if not text.strip() or not heard:
        sys.exit("The script or the transcript has no words in it.")
    result = report(*compare(text, heard))
    if a.output:
        with open(a.output, "w", encoding="utf-8") as f:
            f.write(result)
    print(result)


if __name__ == "__main__":
    main()
