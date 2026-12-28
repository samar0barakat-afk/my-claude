---
name: claude-ears
description: Listen to an audio or video file on this machine and report how it sounds - tone, energy, pace, pauses, stressed words, background noise, music under the voice, clicks and loudness - or check a voiceover against its script before publishing. Use for "how does my recording sound", "is this voiceover ready", "study how this speaker delivers". Nothing is uploaded and no key is needed.
---

# Claude Ears: how a recording sounds

This file and `scripts/` are local additions around https://github.com/Fahad-Sajeem/claude-ears (commit 5ba7f51, MIT).
Upstream is an MCP server; here it runs as a command, because the packages and models are too heavy to load at the start
of every cloud session. `README.md` explains the reports in detail.

```bash
E=.claude/skills/claude-ears/scripts/ears.sh
$E info FILE                                        # length, format, level
$E validate FILE --script SCRIPT.txt --language ar  # check a voiceover against its script
$E understand FILE --language ar                    # transcript with tone per sentence
$E study FILE --language ar                         # delivery: pace, pauses, energy, key moments
$E sounds FILE                                      # music, noise, sound events, music too loud
```

Run these in the background: a 30 s clip takes about 1 minute, plus the first install (about 6 GB) and model downloads
(several GB) in each new cloud session. Reports are saved in `output/` inside this skill (ignored by git).

What to know before trusting a report:

- **Script check in Arabic:** it caught both mistakes planted in a test clip, but also flagged several words that were said
  correctly. Treat each difference as "listen here", never as a certain mistake. For the transcript itself, use the
  `qwencleo-asr` skill.
- Whisper often leaves out punctuation in Arabic, so a long stretch can count as one "sentence" and tone per sentence
  becomes coarse.
- **English only:** pronunciation, and how numbers and acronyms are read.
- **Naturalness rating:** skipped without an NVIDIA graphics card.
- `SCRIPT.txt` must hold only the spoken words: remove headings and notes first.
- Fix loudness and noise with `audio-production` or `ffmpeg-skill`; this tool only reports.
- For the channel, `youtube/CHANNEL.md` rules win over this file.

Local changes to the upstream code: the sound model loads in PyTorch's safe mode (`sounds.py`), and the naturalness rating is
skipped without a graphics card (`naturalness.py`).
