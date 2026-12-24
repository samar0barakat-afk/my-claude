#!/usr/bin/env python3
"""Transcribe Egyptian Arabic speech locally with QwenCleo-ASR (local wrapper, not upstream).

    transcribe.py recording.m4a [-o OUTDIR] [--max-piece 12] [--language Arabic]

Splits the audio at pauses (about 10 s per piece), transcribes each piece and writes
<name>.txt, <name>.srt and <name>.json. Nothing is uploaded. The first run in a fresh
session installs packages (about 6 GB) and downloads the model (4 GB) into
~/.cache/qwencleo-asr; set QWENCLEO_HOME to move it.
"""
import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
HOME = Path(os.environ.get("QWENCLEO_HOME", Path.home() / ".cache" / "qwencleo-asr"))
MODEL = "mohammedaly22/QwenCleo-ASR"
REVISION = "50f6b901a3b882bdf28e71efd91f9f561510fc6f"
SR = 16000


def ensure_env():
    """Re-run this script inside its own Python environment, creating it if needed."""
    py = HOME / "venv" / "bin" / "python"
    ready = HOME / "venv" / ".ready"
    if not ready.exists():
        print("Installing packages (first run in this session)...", file=sys.stderr)
        HOME.mkdir(parents=True, exist_ok=True)
        subprocess.run(["uv", "venv", "-q", "--clear", "--python", "3.12", str(HOME / "venv")], check=True)
        subprocess.run(["uv", "pip", "install", "-q", "--python", str(py), "-r",
                        str(SKILL / "scripts" / "requirements.lock")], check=True)
        ready.touch()
    if Path(sys.prefix).resolve() != (HOME / "venv").resolve():
        env = dict(os.environ, PYTHONPATH=str(SKILL / "src"), PYTHONDONTWRITEBYTECODE="1")
        os.execve(str(py), [str(py), str(Path(__file__).resolve()), *sys.argv[1:]], env)


def split_points(wav, duration, target):
    """Cut in the middle of pauses, so that no word is cut. Pieces last about `target` seconds."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(wav), "-af",
                          "silencedetect=noise=-38dB:d=0.35", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    mids = [(s + e) / 2 for s, e in zip(starts, ends)]
    cuts = [0.0]
    for mid, following in zip(mids, mids[1:] + [duration]):
        if following - cuts[-1] > target and mid - cuts[-1] > 1:
            cuts.append(mid)
    if len(cuts) > 1 and duration - cuts[-1] < 1:
        cuts.pop()
    return cuts + [duration]


def stamp(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    ap = argparse.ArgumentParser(description="Local Egyptian Arabic speech to text")
    ap.add_argument("audio", type=Path)
    ap.add_argument("-o", "--out", type=Path, help="output folder (default: next to the audio)")
    ap.add_argument("--max-piece", type=float, default=12, help="target piece length in seconds")
    ap.add_argument("--language", default="Arabic", help="'None' detects the language")
    args = ap.parse_args()
    if not args.audio.is_file():
        sys.exit(f"File not found: {args.audio}")
    ensure_env()

    import tempfile

    import soundfile as sf
    import torch
    from huggingface_hub import snapshot_download
    from qwencleo_asr import QwenCleoASR

    out = args.out or args.audio.parent
    out.mkdir(parents=True, exist_ok=True)
    model_dir = HOME / "model"
    if not (model_dir / ".ready").exists():
        print("Downloading the model (4 GB)...", file=sys.stderr)
        snapshot_download(MODEL, revision=REVISION, local_dir=model_dir,
                          allow_patterns=["*.json", "*.safetensors", "*.txt"])
        (model_dir / ".ready").touch()

    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "a.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(args.audio), "-vn",
                        "-ac", "1", "-ar", str(SR), str(wav)], check=True)
        audio, _ = sf.read(wav, dtype="float32")
        cuts = split_points(wav, len(audio) / SR, args.max_piece)

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    model = QwenCleoASR(str(model_dir), device=device, max_new_tokens=1024)._ensure_model()
    language = None if args.language == "None" else args.language
    pieces = []
    for start, end in zip(cuts, cuts[1:]):
        clip = audio[int(start * SR):int(end * SR)]
        if abs(clip).max(initial=0) < 0.003:  # silence: the model could invent words here
            continue
        text = model.transcribe(audio=(clip, SR), language=language)[0].text.strip()
        if text:
            pieces.append({"start": round(start, 2), "end": round(end, 2), "text": text})
            print(f"[{start:7.1f}-{end:7.1f}] {text}", flush=True)

    base = out / args.audio.stem
    Path(f"{base}.txt").write_text("\n".join(p["text"] for p in pieces) + "\n", encoding="utf-8")
    Path(f"{base}.json").write_text(json.dumps(pieces, ensure_ascii=False, indent=1), encoding="utf-8")
    Path(f"{base}.srt").write_text("\n".join(
        f"{i}\n{stamp(p['start'])} --> {stamp(p['end'])}\n{p['text']}\n" for i, p in enumerate(pieces, 1)),
        encoding="utf-8")
    print(f"Saved {base}.txt, .srt, .json", file=sys.stderr)


if __name__ == "__main__":
    main()
