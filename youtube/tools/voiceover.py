#!/usr/bin/env python3
"""Turn a script file into a voiceover WAV with Gemini TTS (Egyptian Arabic).

Usage:
    python3 youtube/tools/voiceover.py youtube/scripts/01-inflation.md
    python3 youtube/tools/voiceover.py SCRIPT.md --voice Puck --out my.wav
    python3 youtube/tools/voiceover.py SCRIPT.md --dry-run   # no API call

The API key is read from the GEMINI_API_KEY environment variable, or from a
`.env` file in the current folder or in `youtube/`. It is never printed.

Only the standard library is used, so there is nothing to install.

Script format: if the file has a heading named "## النص" (or "## Script"),
only the text under it is read; otherwise the whole file is. Lines starting
with "#" or ">" are notes and are skipped. Paragraphs are sent in chunks so
long scripts do not hit request limits, and the chunks are joined into one
WAV file (24 kHz, mono, 16-bit).
"""

import argparse
import base64
import io
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request
import wave

API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
DEFAULT_MODEL = "gemini-3.8-flash-tts"
DEFAULT_VOICE = "Charon"
DEFAULT_STYLE = (
    "Speak in natural colloquial Egyptian Arabic (Cairene dialect, masri), "
    "not Modern Standard Arabic. Sound like a friendly Egyptian YouTuber "
    "explaining money to a friend: warm, confident, conversational, medium "
    "pace, with natural pauses at '...' and a little drama on hook lines. "
    "Pronounce ج as hard g (gineih), ق as a glottal stop where Cairenes do."
)
SAMPLE_RATE = 24000
MAX_CHUNK_CHARS = 1200
SCRIPT_HEADINGS = ("## النص", "## script")


ENV_FILE = pathlib.Path(__file__).resolve().parent.parent / ".env"


def read_env_files():
    """Values from .env in the current folder and youtube/.env (first wins)."""
    values = {}
    for env_file in (pathlib.Path.cwd() / ".env", ENV_FILE):
        if env_file.is_file():
            for line in env_file.read_text(encoding="utf-8-sig").splitlines():
                line = line.strip()
                if "=" in line and not line.startswith("#"):
                    k, v = line.split("=", 1)
                    values.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return values


def setting(name, default=""):
    return os.environ.get(name, "").strip() or read_env_files().get(name) or default


def load_api_key():
    return setting("GEMINI_API_KEY")


def extract_script(text):
    lines = text.splitlines()
    start, has_heading = 0, False
    for i, line in enumerate(lines):
        if line.strip().lower() in SCRIPT_HEADINGS:
            start, has_heading = i + 1, True
            break
    body = []
    for line in lines[start:]:
        stripped = line.strip()
        if has_heading and stripped.startswith("#"):
            break  # next section ends the script
        if stripped.startswith(("#", ">")):
            continue
        body.append(stripped)
    paragraphs, current = [], []
    for line in body:
        if line:
            current.append(line)
        elif current:
            paragraphs.append(" ".join(current))
            current = []
    if current:
        paragraphs.append(" ".join(current))
    return paragraphs


def chunk_paragraphs(paragraphs, limit=MAX_CHUNK_CHARS):
    chunks, current = [], ""
    for p in paragraphs:
        if current and len(current) + len(p) + 2 > limit:
            chunks.append(current)
            current = p
        else:
            current = f"{current}\n\n{p}" if current else p
    if current:
        chunks.append(current)
    return chunks


def synthesize(text, key, model, voice, style, retries=4):
    body = {
        "model": model,
        "input": [{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": text,
                "annotations": [{"type": "speech_metadata", "style": style}],
            }],
        }],
        "response_format": {"type": "audio", "mime_type": "audio/wav",
                            "sample_rate": SAMPLE_RATE},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST",
    )
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=300) as resp:
                data = json.load(resp)
            break
        except urllib.error.HTTPError as err:
            detail = err.read().decode("utf-8", "replace")[:500]
            if err.code in (429, 500, 502, 503, 504) and attempt < retries:
                wait = 5 * 2 ** attempt
                print(f"  API busy ({err.code}), retrying in {wait}s...")
                time.sleep(wait)
                continue
            sys.exit(f"Gemini API error {err.code}: {detail}")
    audio = [c for step in data.get("steps", [])
             if step.get("type") == "model_output"
             for c in step.get("content", []) if c.get("type") == "audio"]
    if not audio:
        sys.exit("No audio in the API response: "
                 + json.dumps(data, ensure_ascii=False)[:500])
    return to_pcm(base64.b64decode(audio[-1]["data"]))


def to_pcm(raw):
    """Return raw 16-bit PCM whether the API sent WAV or headerless L16."""
    if raw[:4] == b"RIFF":
        with wave.open(io.BytesIO(raw)) as w:
            return w.readframes(w.getnframes())
    return raw


def write_wav(path, pcm_parts, pause_seconds=0.4):
    silence = b"\x00\x00" * int(SAMPLE_RATE * pause_seconds)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        for i, pcm in enumerate(pcm_parts):
            if i:
                w.writeframes(silence)
            w.writeframes(pcm)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script", type=pathlib.Path, help="script .md or .txt file")
    ap.add_argument("--out", type=pathlib.Path,
                    help="output WAV (default: youtube/output/<script name>.wav)")
    ap.add_argument("--voice", default=setting("GEMINI_TTS_VOICE", DEFAULT_VOICE))
    ap.add_argument("--model", default=setting("GEMINI_TTS_MODEL", DEFAULT_MODEL))
    ap.add_argument("--style", default=DEFAULT_STYLE,
                    help="how the voice should sound (English works best)")
    ap.add_argument("--dry-run", action="store_true",
                    help="show the chunks that would be sent, without calling the API")
    args = ap.parse_args()

    if not args.script.is_file():
        sys.exit(f"Script not found: {args.script}")
    chunks = chunk_paragraphs(extract_script(args.script.read_text(encoding="utf-8")))
    if not chunks:
        sys.exit("The script has no text to read.")
    total = sum(len(c) for c in chunks)
    print(f"{len(chunks)} chunk(s), {total} characters, voice {args.voice}, model {args.model}")

    if args.dry_run:
        for i, c in enumerate(chunks, 1):
            print(f"\n--- chunk {i} ({len(c)} chars) ---\n{c}")
        return

    key = load_api_key()
    if not key:
        sys.exit("GEMINI_API_KEY is not set. See youtube/README.md, step 2.")

    out = args.out or pathlib.Path(__file__).resolve().parent.parent / "output" / (
        args.script.stem + ".wav")
    parts = []
    for i, c in enumerate(chunks, 1):
        print(f"  chunk {i}/{len(chunks)}...")
        parts.append(synthesize(c, key, args.model, args.voice, args.style))
    write_wav(out, parts)
    seconds = sum(len(p) for p in parts) / 2 / SAMPLE_RATE
    print(f"Done: {out} ({seconds:.0f} seconds)")


if __name__ == "__main__":
    main()
