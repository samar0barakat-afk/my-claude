#!/usr/bin/env python3
# Original dark ambient score, synthesized from scratch (no samples, no third-party rights).
# usage: music.py words.json duration_seconds out.wav
import json, re, sys, numpy as np, wave
SR = 44100
words_json, DUR, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
d = json.load(open(words_json))
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
def norm(w):
    w = w.translate(AR); w = re.sub(r"[\u064B-\u0652\u0640]", "", w)
    w = re.sub(r"[إأآا]", "ا", w).replace("ة", "ه").replace("ى", "ي"); return re.sub(r"[^\w]", "", w)
NW = [norm(w) for w in d["words"]]
def t_of(snip, after=0):
    s = [norm(x) for x in snip.split()]
    for i in range(after, len(NW)):
        if NW[i:i + len(s)] == s: return d["start"][i], i
    raise SystemExit("missing anchor: " + snip)
rng = np.random.default_rng(3)
N = int(DUR * SR); t = np.arange(N) / SR

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); acc = 0.0
    # vectorized one-pole via scipy-free trick: process in python only for noise beds (short loops are slow) -> use FFT filter
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))

# --- harmonic drone: D minor colour, chords change slowly per section
def hz(m): return 440 * 2 ** ((m - 69) / 12)
SECTIONS = [  # (anchor, chord as midi notes)
    ("تخيل إنك", [38, 45, 50, 53]), ("إحنا في يناير", [38, 45, 50, 57]), ("الحاجة اللي بتوجع", [41, 48, 53, 57]),
    ("يوم ١ فبراير", [36, 43, 48, 51]), ("يوم ١٢ فبراير جه", [38, 44, 50, 53]), ("برا الخيمة، لقوا", [37, 44, 49, 52]),
    ("البحث فضل شهور", [38, 45, 50, 53]), ("في مايو ١٩٥٩، التحقيق", [34, 41, 46, 50]), ("بس الملف لما", [38, 45, 50, 55]),
    ("بعد ستين سنة", [41, 48, 53, 57]), ("فاكرين الشاب اللي", [38, 45, 50, 53]), ("ونتقابل", [38, 45, 50]),
]
starts, idx = [], 0
for a, ch in SECTIONS:
    s, idx = t_of(a, idx); starts.append((0.0 if not starts else s, ch))
drone = np.zeros(N); strings = np.zeros(N)
XF = 4.0
for k, (s, ch) in enumerate(starts):
    e = starts[k + 1][0] if k + 1 < len(starts) else DUR
    a0, a1 = max(0, int((s - XF) * SR)), min(N, int((e + XF) * SR))
    tt = t[a0:a1]; seg = np.zeros(a1 - a0)
    for j, m in enumerate(ch):
        f = hz(m); amp = 0.9 / (1 + j * 0.6)
        for det in (-0.12, 0.0, 0.11):  # chorus detune
            ph = rng.uniform(0, 2 * np.pi)
            seg += amp * np.sin(2 * np.pi * f * (1 + det / 100) * tt + ph) * (0.6 + 0.4 * np.sin(2 * np.pi * (0.03 + 0.01 * j) * tt + ph))
        seg += 0.15 * amp * np.sin(2 * np.pi * 2 * f * tt)  # a bit of overtone
    env = np.ones(a1 - a0); fx = int(XF * SR)
    if s > 0: env[:fx] = np.linspace(0, 1, fx) ** 2
    if e < DUR: env[-fx:] = np.linspace(1, 0, fx) ** 2
    drone[a0:a1] += seg * env
    # warm upper harmonics of the drone itself (no vibrato, no high pure tones) so phones can hear it
    hp = np.zeros(a1 - a0)
    for j, m in enumerate(ch[:3]):
        f = hz(m); ph = rng.uniform(0, 2 * np.pi)
        for h in range(2, 9):
            hp += (1.0 / h) * np.sin(2 * np.pi * f * h * tt + ph * h) / (1 + 0.5 * j)
    strings[a0:a1] += hp * env * (0.7 + 0.3 * np.sin(2 * np.pi * tt / 40.0) ** 2)
drone /= np.max(np.abs(drone)) + 1e-9
strings = lowpass(strings, 1600); strings /= np.max(np.abs(strings)) + 1e-9

# --- wind: filtered noise with slow swells
wind = lowpass(rng.standard_normal(N), 1100) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 23.0) ** 2) * (0.7 + 0.3 * np.sin(2 * np.pi * t / 7.3))
wind /= np.max(np.abs(wind)) + 1e-9

# --- sparse high "bell" pings (music-box-ish, cold), every ~9-14 s
bells = np.zeros(N); tp = 6.0
scale = [62, 65, 69, 70, 74, 77]
while tp < DUR - 3:
    f = hz(rng.choice(scale)); L = int(4 * SR); i0 = int(tp * SR); i1 = min(N, i0 + L); tt = np.arange(i1 - i0) / SR
    bells[i0:i1] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.01 * f * tt)) * np.exp(-tt * 1.4) * 0.5
    tp += rng.uniform(9, 14)

mix = 0.50 * drone + 0.30 * strings + 0.30 * wind + 0.16 * bells

# --- shock moments: music drops out just before, low boom on the line
SHOCKS = ["وتقطع الخيمة من جوه", "القطع اتعمل من جوه", "ودخلوا الخيمة", "تاني يوم، عند طرف", "لقوا الأربعة الباقيين",
          "وهنا الحكاية بقت", "زي قوة حادثة عربية", "آثار إشعاع", "«قوة طبيعية قاهرة»", "إنت بقى"]
gain = np.ones(N); booms = np.zeros(N); idx = 0
for sn in SHOCKS:
    try: s, idx = t_of(sn, idx)
    except SystemExit: continue
    a = int((s - 1.6) * SR); b = int(s * SR); c = int((s + 3.0) * SR); e2 = int((s + 6.0) * SR)
    a, b, c, e2 = [max(0, min(N, v)) for v in (a, b, c, e2)]
    gain[a:b] = np.minimum(gain[a:b], np.linspace(1, 0.05, b - a)); gain[b:c] = np.minimum(gain[b:c], 0.05)
    gain[c:e2] = np.minimum(gain[c:e2], np.linspace(0.05, 1, e2 - c))
    L = int(3.5 * SR); i1 = min(N, b + L); tt = np.arange(i1 - b) / SR
    f = 42 * np.exp(-tt * 0.6) + 30
    booms[b:i1] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.3) + 0.25 * lowpass(rng.standard_normal(i1 - b), 180) * np.exp(-tt * 2)
mix = mix * gain + 0.9 * booms
# fade in/out
fi = int(3 * SR); mix[:fi] *= np.linspace(0, 1, fi); mix[-int(5 * SR):] *= np.linspace(1, 0, int(5 * SR))
mix /= np.max(np.abs(mix)) + 1e-9; mix *= 0.8
st = np.stack([mix, np.roll(mix, int(0.012 * SR))], 1)  # cheap stereo width
w = wave.open(out, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close(); print("ok", out)
