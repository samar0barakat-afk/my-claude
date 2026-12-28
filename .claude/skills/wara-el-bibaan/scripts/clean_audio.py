#!/usr/bin/env python3
"""Clean a copy of a voice recording: gentle noise reduction, -14 LUFS, true peak under -1 dBTP.

Usage: clean_audio.py INPUT OUTPUT.wav [--noise 8]
The input is only read. An existing output is never overwritten.
"""
import argparse
import array
import hashlib
import json
import math
import os
import re
import subprocess
import sys

TARGET_LUFS = -14.0
PEAK_LIMIT = -1.0
PEAK_TARGET = -1.5  # small margin so the finished file stays under PEAK_LIMIT


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg failed:\n" + r.stderr[-1500:])
    return r.stderr


def measure(path, before=""):
    chain = before + f"loudnorm=I={TARGET_LUFS}:TP={PEAK_TARGET}:LRA=11:print_format=json"
    log = ffmpeg("-i", path, "-map", "0:a:0", "-af", chain, "-f", "null", "-")
    return json.loads(re.findall(r"\{[^{}]*\}", log)[-1])


def levels(path):
    """(level of the quiet moments, level of the loud ones) in dB, from 50 ms slices."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", path, "-map", "0:a:0", "-af", "highpass=f=70",
                        "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True)
    pcm = array.array("h", r.stdout[:len(r.stdout) // 2 * 2])
    power = (sum(x * x for x in pcm[i:i + 800]) / 800 for i in range(0, len(pcm) - 799, 800))
    db = sorted(10 * math.log10(p) - 90.3 for p in power if p > 0)  # digital silence is not room noise
    return (db[len(db) // 10], db[len(db) * 9 // 10]) if db else (-90.0, -90.0)


def digest(path):
    with open(path, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("input")
    p.add_argument("output")
    p.add_argument("--noise", type=float, default=8, help="noise reduction in dB, 0 to 20 (0 = off)")
    a = p.parse_args()

    if not os.path.isfile(a.input):
        sys.exit(f"Not found: {a.input}")
    if not a.output.lower().endswith(".wav"):
        sys.exit("The output name must end in .wav")
    if os.path.exists(a.output):
        sys.exit(f"Already exists, nothing was changed: {a.output}")
    if not 0 <= a.noise <= 20:
        sys.exit("--noise must be between 0 and 20")
    os.makedirs(os.path.dirname(os.path.abspath(a.output)), exist_ok=True)

    original = digest(a.input)
    raw = measure(a.input)
    if not math.isfinite(float(raw["input_i"])):
        sys.exit("The recording is silent or too short to measure.")

    clean = "highpass=f=70,"
    if a.noise:
        quiet, loud = levels(a.input)
        if loud - quiet < 15:
            print("Noise reduction skipped: no clear pauses to measure the room noise from.")
        else:
            # ffmpeg's own noise tracking (tn=1) removed only 1 to 3 dB in tests, so the floor is measured.
            floor = min(max(quiet + 5, -80), -30)
            clean += f"afftdn=nr={a.noise:g}:nf={floor:.1f},"
            print(f"Room noise about {quiet:.0f} dB, reduced by up to {a.noise:g} dB.")
    m = measure(a.input, clean)
    chain = clean + (
        f"loudnorm=I={TARGET_LUFS}:TP={PEAK_TARGET}:LRA=11:linear=true"
        f":measured_I={m['input_i']}:measured_TP={m['input_tp']}"
        f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}"
    )
    part = a.output + ".part"
    try:
        ffmpeg("-i", a.input, "-map", "0:a:0", "-af", chain, "-ar", "48000",
               "-c:a", "pcm_s24le", "-f", "wav", "-y", part)
        os.rename(part, a.output)
    finally:
        if os.path.exists(part):
            os.remove(part)

    done = measure(a.output)
    lufs, peak = float(done["input_i"]), float(done["input_tp"])
    print(f"Before: {float(raw['input_i']):.1f} LUFS, peak {float(raw['input_tp']):.1f} dBTP")
    print(f"After:  {lufs:.1f} LUFS, peak {peak:.1f} dBTP")
    if digest(a.input) != original:
        sys.exit("WARNING: the original file changed while this ran.")
    print("Original unchanged.")
    if abs(lufs - TARGET_LUFS) > 1 or peak > PEAK_LIMIT:
        sys.exit("WARNING: the result missed the target; listen before using it.")


if __name__ == "__main__":
    main()
