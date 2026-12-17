#!/usr/bin/env python3
"""Create a custom Gemini TTS voice from your own recordings.

Usage:
    python3 youtube/tools/clone_voice.py SAMPLE CONSENT [--name "My voice"]

SAMPLE  : 10 to 30 seconds of you talking naturally (Egyptian dialect),
          one speaker, quiet room.
CONSENT : the same voice, same microphone, reading this sentence:
          أنا مالك هذا الصوت وأوافق على أن تستخدم Google هذا الصوت لإنشاء نموذج صوتي اصطناعي.

Recordings can be WAV, or any format ffmpeg reads (m4a, mp3, ogg...) if
ffmpeg is installed. They are converted to 24 kHz mono 16-bit WAV first.

On success the new voice id (voice_...) is saved as GEMINI_TTS_VOICE in
youtube/.env, so voiceover.py uses your voice from then on. The key is read
like in voiceover.py and is never printed.
"""

import argparse
import base64
import io
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from voiceover import DEFAULT_MODEL, ENV_FILE, SAMPLE_RATE, load_api_key  # noqa: E402

API_URL = "https://generativelanguage.googleapis.com/v1beta/voices"


def to_wav_24k(path):
    """Return WAV bytes (24 kHz, mono, 16-bit) for the given recording."""
    if path.suffix.lower() == ".wav":
        with wave.open(str(path)) as w:
            ok = (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SAMPLE_RATE, 1, 2)
            seconds = w.getnframes() / w.getframerate()
        if ok:
            return path.read_bytes(), seconds
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        sys.exit(f"{path.name} needs converting, but ffmpeg is not installed. "
                 "Install it (winget install ffmpeg) or record as 24 kHz mono WAV.")
    with tempfile.TemporaryDirectory() as tmp:
        out = pathlib.Path(tmp) / "out.wav"
        subprocess.run([ffmpeg, "-loglevel", "error", "-y", "-i", str(path),
                        "-ac", "1", "-ar", str(SAMPLE_RATE), "-sample_fmt", "s16", str(out)],
                       check=True)
        data = out.read_bytes()
    with wave.open(io.BytesIO(data)) as w:
        seconds = w.getnframes() / w.getframerate()
    return data, seconds


def find_voice_id(obj):
    if isinstance(obj, str):
        return obj if obj.startswith("voice_") else (
            obj.rsplit("/", 1)[-1] if "/voice_" in obj else None)
    items = obj.values() if isinstance(obj, dict) else obj if isinstance(obj, list) else []
    for v in items:
        found = find_voice_id(v)
        if found:
            return found
    return None


def save_to_env(voice_id):
    lines = ENV_FILE.read_text(encoding="utf-8").splitlines() if ENV_FILE.is_file() else []
    lines = [l for l in lines if not l.strip().lstrip("# ").startswith("GEMINI_TTS_VOICE=")]
    lines.append(f"GEMINI_TTS_VOICE={voice_id}")
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sample", type=pathlib.Path)
    ap.add_argument("consent", type=pathlib.Path)
    ap.add_argument("--name", default="My voice")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--no-save", action="store_true", help="do not write the id to .env")
    args = ap.parse_args()

    for p in (args.sample, args.consent):
        if not p.is_file():
            sys.exit(f"File not found: {p}")
    sample, s_sec = to_wav_24k(args.sample)
    consent, c_sec = to_wav_24k(args.consent)
    print(f"Sample: {s_sec:.0f} s, consent: {c_sec:.0f} s")
    if not 10 <= s_sec <= 30:
        print("Warning: Google asks for a 10 to 30 second sample. Trying anyway.")

    key = load_api_key()
    if not key:
        sys.exit("GEMINI_API_KEY is not set. See youtube/README.md, step 2.")

    body = {
        "store": True,
        "voice": {
            "model": args.model,
            "type": "replicated",
            "display_name": args.name,
            "replicated": {
                "source_audio": {"mime_type": "audio/wav",
                                 "data": base64.b64encode(sample).decode()},
                "consent_audio": {"mime_type": "audio/wav",
                                  "data": base64.b64encode(consent).decode()},
            },
        },
    }
    req = urllib.request.Request(
        API_URL, data=json.dumps(body).encode("utf-8"), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            data = json.load(resp)
    except urllib.error.HTTPError as err:
        sys.exit(f"Gemini API error {err.code}: {err.read().decode('utf-8', 'replace')[:800]}")

    voice_id = find_voice_id(data)
    if not voice_id:
        sys.exit("Voice created but no voice_ id found in the response: "
                 + json.dumps(data, ensure_ascii=False)[:800])
    print(f"Your voice id: {voice_id}")
    if not args.no_save:
        save_to_env(voice_id)
        print(f"Saved as GEMINI_TTS_VOICE in {ENV_FILE}. voiceover.py will use it now.")


if __name__ == "__main__":
    main()
