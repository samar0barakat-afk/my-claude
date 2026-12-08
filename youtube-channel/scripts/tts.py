"""Generate one voice-over file per scene with edge-tts and write durations to timing.json."""
import json, os, subprocess, sys
d = sys.argv[1]
spec = json.load(open(os.path.join(d, "script.json"), encoding="utf-8"))
proxy = os.environ.get("HTTPS_PROXY", "")
out = []
for s in spec["scenes"]:
    mp3 = os.path.join(d, "audio", s["id"] + ".mp3")
    if not os.path.exists(mp3) or os.path.getsize(mp3) == 0:
        for attempt in range(3):
            cmd = ["edge-tts", "--voice", spec["voice"], f"--rate={spec['rate']}", "--text", s["text"], "--write-media", mp3]
            if proxy: cmd += ["--proxy", proxy]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode == 0 and os.path.getsize(mp3) > 0: break
        else:
            sys.exit(f"TTS failed for {s['id']}: {r.stderr[-300:]}")
    wav = mp3[:-4] + ".wav"
    trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.25"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-af", trim, "-ar", "48000", "-ac", "2", wav], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
    out.append({"id": s["id"], "duration": round(dur, 3)})
json.dump(out, open(os.path.join(d, "timing.json"), "w"), indent=1)
print(json.dumps(out), "total", round(sum(x["duration"] for x in out), 2))
