"""Clean a human voice recording and split it into one clip per scene.

Usage: python3 scripts/process_voice.py drafts/<id> <recording file>
The speaker leaves a pause of about 2 seconds between sentences.
Writes audio/<scene>.wav and timing.json, same as tts.py.
"""
import json, os, re, subprocess, sys

d, src = sys.argv[1], sys.argv[2]
spec = json.load(open(os.path.join(d, "script.json"), encoding="utf-8"))
n = len(spec["scenes"])
os.makedirs(os.path.join(d, "audio"), exist_ok=True)
clean = os.path.join(d, "audio", "full_clean.wav")
# Remove rumble and steady background noise, then even out the level.
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af",
                "highpass=f=80,afftdn=nf=-25,acompressor=threshold=-20dB:ratio=3:attack=5:release=100,loudnorm=I=-16:TP=-1.5",
                "-ar", "48000", "-ac", "2", clean], check=True)
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clean]))

def silences(min_len):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", clean, "-af", f"silencedetect=noise=-38dB:d={min_len}", "-f", "null", "-"],
                       capture_output=True, text=True)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(st, en))

# Find the pause length that gives exactly one gap between each pair of sentences.
gaps = None
for min_len in [1.6, 1.4, 1.2, 1.0, 0.9, 0.8, 0.7]:
    s = [(a, b) for a, b in silences(min_len) if a > 0.3 and b < dur - 0.3]
    if len(s) == n - 1:
        gaps = s; break
    if len(s) > n - 1:
        # Keep the n-1 longest pauses, in time order.
        gaps = sorted(sorted(s, key=lambda x: x[1] - x[0], reverse=True)[:n - 1]); break
if gaps is None:
    sys.exit(f"Found fewer pauses than needed for {n} sentences. Ask for a 2 second pause between sentences.")

bounds = [0.0] + [(a + b) / 2 for a, b in gaps] + [dur]
out = []
trim = "silenceremove=start_periods=1:start_threshold=-40dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-40dB:detection=peak,areverse,apad=pad_dur=0.25"
for i, sc in enumerate(spec["scenes"]):
    wav = os.path.join(d, "audio", sc["id"] + ".wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", clean, "-af", f"atrim=start={bounds[i]}:end={bounds[i + 1]},asetpts=PTS-STARTPTS," + trim, wav], check=True)
    sd = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
    out.append({"id": sc["id"], "duration": round(sd, 3)})
json.dump(out, open(os.path.join(d, "timing.json"), "w"), indent=1)
print(json.dumps(out), "total", round(sum(x["duration"] for x in out), 2))
