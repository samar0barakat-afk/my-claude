#!/usr/bin/env python3
"""Turn a recording into Arabic text with a time for each word, on this machine (faster-whisper).

Usage: transcribe.py AUDIO -o words.json [--model large-v3] [--allow-download]
Nothing is installed here, and a model is downloaded only with --allow-download.
"""
import argparse
import json
import os
import sys


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("audio")
    p.add_argument("-o", "--output", required=True)
    p.add_argument("--model", default="large-v3")
    p.add_argument("--allow-download", action="store_true")
    a = p.parse_args()

    if not os.path.isfile(a.audio):
        sys.exit(f"Not found: {a.audio}")
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("faster-whisper is not installed. Ask the user before installing it.")
    try:
        model = WhisperModel(a.model, device="auto", compute_type="int8",
                             local_files_only=not a.allow_download)
    except Exception as e:
        sys.exit(f"Could not load the model ({e}).\n"
                 "If it is not downloaded yet, ask the user, then add --allow-download.")

    # The script is deliberately not given as a prompt: the model could then "hear" what is
    # written and hide a real difference.
    segments, info = model.transcribe(a.audio, language="ar", word_timestamps=True,
                                      vad_filter=True, condition_on_previous_text=False)
    words = []
    for s in segments:
        for w in s.words or []:
            words.append({"word": w.word.strip(), "start": round(w.start, 2),
                          "end": round(w.end, 2), "probability": round(w.probability, 3)})
        print(f"\r{s.end:.0f} / {info.duration:.0f} s", end="", file=sys.stderr, flush=True)
    print(file=sys.stderr)

    os.makedirs(os.path.dirname(os.path.abspath(a.output)), exist_ok=True)
    with open(a.output, "w", encoding="utf-8") as f:
        json.dump({"model": a.model, "duration": info.duration, "words": words}, f, ensure_ascii=False, indent=1)
    print(f"{len(words)} words -> {a.output}")


if __name__ == "__main__":
    main()
