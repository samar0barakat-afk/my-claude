---
name: qwencleo-asr
description: Turn Egyptian Arabic speech (also mixed with English) into text for free on this machine, with rough timings and an SRT file. Use for "transcribe this", "write what I said", "تفريغ", captions, or comparing a recording with its script. Nothing is uploaded and no key is needed.
---

# QwenCleo-ASR: Egyptian Arabic speech to text

This file and `scripts/` are local additions. The rest comes unmodified from
https://github.com/MohammedAly22/QwenCleo-ASR (commit a3d37e4, Apache-2.0); see `README.md` for the Python API.

```bash
python3 .claude/skills/qwencleo-asr/scripts/transcribe.py recording.m4a -o <folder>
```

It writes `.txt`, `.srt` and `.json`. Run it in the background for anything over a minute.

- **First run in a cloud session** installs about 6 GB of packages and a 4 GB model into `~/.cache/qwencleo-asr`.
  They are lost when the session's machine is replaced.
- **Speed** without a graphics card: roughly as long as the recording itself.
- **Accuracy:** in one test (90 s of an Egyptian computer voice, 142 words) 21 words were wrong, against 24 for
  Whisper large-v3-turbo and 33 for this model without splitting at pauses. Always proofread. When a script exists, use the
  script's wording for captions and take only the timings from here.
- **Timings are per piece** (about 10 s), not per word. For shorter captions or word timings, use another tool or split by hand.
- It leaves out punctuation, and spelling varies (ه/ة, أ/ا).
- Do not use `qwencleo install-vllm` or `qwencleo serve`: they need a large graphics card.
- For the channel, `youtube/CHANNEL.md` rules win over this file.
