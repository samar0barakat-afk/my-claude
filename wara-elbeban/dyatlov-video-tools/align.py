#!/usr/bin/env python3
# Align the read-aloud script to Whisper word timestamps -> clean Arabic SRT/ASS + word time map.
# usage: align.py script.md tx.json out_prefix
import json, re, sys, difflib

AR_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
def norm(w):
    w = w.translate(AR_DIG)
    w = re.sub(r"[\u064B-\u0652\u0640]", "", w)
    w = re.sub(r"[إأآا]", "ا", w).replace("ة", "ه").replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي")
    w = re.sub(r"[^\w]", "", w)
    return w

script = open(sys.argv[1], encoding="utf-8").read()
paras = [p.strip() for p in script.split("\n") if p.strip()]
swords, spara = [], []
for pi, p in enumerate(paras):
    for w in p.split():
        swords.append(w); spara.append(pi)
tx = json.load(open(sys.argv[2]))
twords = [(x["s"], x["e"], x["w"].strip()) for seg in tx for x in seg["words"]]

a = [norm(w) for w in swords]
b = [norm(w[2]) for w in twords]
# fuzzy token equality via difflib on tokens: map near-equal tokens to same symbol
def close(x, y):
    if not x or not y: return False
    return x == y or (len(x) > 2 and difflib.SequenceMatcher(None, x, y).ratio() >= 0.75)

# DP alignment (Needleman-Wunsch-lite with banding) — monotonic, skips retakes
n, m = len(a), len(b)
import array
INF = 10**9
# use difflib on exact normalized first for anchors, then fill
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
t_start = [None] * n; t_end = [None] * n
for blk in sm.get_matching_blocks():
    for k in range(blk.size):
        t_start[blk.a + k] = twords[blk.b + k][0]; t_end[blk.a + k] = twords[blk.b + k][1]
# fuzzy fill inside gaps between anchors
anchors = [i for i in range(n) if t_start[i] is not None]
bi = {}
for blk in sm.get_matching_blocks():
    for k in range(blk.size): bi[blk.a + k] = blk.b + k
prev_a, prev_b = -1, -1
for i in anchors + [n]:
    nb = bi.get(i, m)
    j = prev_b + 1
    for ii in range(prev_a + 1, i):
        for jj in range(j, min(nb, j + 6)):
            if close(a[ii], b[jj]):
                t_start[ii], t_end[ii] = twords[jj][0], twords[jj][1]; j = jj + 1; break
    prev_a, prev_b = i, nb
matched = sum(1 for x in t_start if x is not None)
# interpolate unmatched
known = [i for i in range(n) if t_start[i] is not None]
for i in range(n):
    if t_start[i] is None:
        L = max([k for k in known if k < i], default=None); R = min([k for k in known if k > i], default=None)
        if L is None: t_start[i] = t_start[R] - 0.3 * (R - i); t_end[i] = t_start[i] + 0.3
        elif R is None: t_start[i] = t_end[L] + 0.3 * (i - L - 1); t_end[i] = t_start[i] + 0.3
        else:
            span = (t_start[R] - t_end[L]) / (R - L)
            t_start[i] = t_end[L] + span * (i - L - 1); t_end[i] = t_start[i] + span
print(f"matched {matched}/{n} script words", file=sys.stderr)

# subtitle chunks: break at punctuation or ~6 words, never across paragraphs, max 3.2 s gaps
chunks = []; cur = []
for i, w in enumerate(swords):
    if cur and (spara[i] != spara[cur[-1]] or t_start[i] - t_end[cur[-1]] > 1.2):
        chunks.append(cur); cur = []
    cur.append(i)
    if len(cur) >= 7 or re.search(r"[.،,؟?!…:]$", w) and len(cur) >= 3:
        chunks.append(cur); cur = []
if cur: chunks.append(cur)

def ts(t, ass=False):
    t = max(0, t); h = int(t // 3600); mi = int(t % 3600 // 60); s = t % 60
    return f"{h}:{mi:02d}:{s:05.2f}" if ass else f"{h:02d}:{mi:02d}:{int(s):02d},{int((s % 1) * 1000):03d}"

srt, ass_lines = [], []
for k, c in enumerate(chunks):
    st = t_start[c[0]]; en = max(t_end[c[-1]], st + 0.8)
    if k + 1 < len(chunks): en = min(en + 0.25, t_start[chunks[k + 1][0]] - 0.02)
    txt = " ".join(swords[i] for i in c).strip("«»")
    txt = re.sub(r"[.،,:؛]$", "", txt)
    srt.append(f"{k+1}\n{ts(st)} --> {ts(en)}\n{txt}\n")
    ass_lines.append(f"Dialogue: 0,{ts(st,True)},{ts(en,True)},Sub,,0,0,0,,{txt}")
open(sys.argv[3] + ".srt", "w", encoding="utf-8").write("\n".join(srt))
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Cairo,58,&H00F2F2F2,&H00FFFFFF,&H00100C0A,&H96000000,-1,0,0,0,100,100,0,0,1,3.2,1.5,2,120,120,70,178

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open(sys.argv[3] + ".ass", "w", encoding="utf-8").write(hdr + "\n".join(ass_lines) + "\n")
json.dump({"words": swords, "para": spara, "start": t_start, "end": t_end, "paras": paras}, open(sys.argv[3] + "_words.json", "w"), ensure_ascii=False)
print(f"{len(chunks)} subtitle lines", file=sys.stderr)
