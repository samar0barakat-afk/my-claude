# Production stack (tested 2026-12-08)

## Every tool below was tested by producing test-short-001
| Task | Tool | Status |
| :--- | :--- | :--- |
| Voice-over (Egyptian female) | edge-tts, voice ar-EG-SalmaNeural, rate +6% | Works. Needs `--proxy "$HTTPS_PROXY"`. Unofficial free service, may stop. |
| Voice-over (male) | ar-EG-ShakirNeural | Failed twice (service closed connection). |
| Voice-over (Egyptian, local) | VoiceTut-TTS (Apache-2.0), CPU venv in scratchpad | Works. About 25 s of compute per 6 s of speech. 4 female samples sent for review. User rejected Salma pronunciation. |
| Silence trim, loudness | FFmpeg (silenceremove, loudnorm to -14 LUFS) | Works |
| Animation and render | Remotion 4.0.549 + Chromium headless shell | Works. 50 s Short renders in about 90 s. |
| Arabic font | @fontsource/cairo (npm) | Works, RTL correct |
| Emoji visuals | Noto Color Emoji (system) | Works |
| Captions | Built into the video, timed by text length | Works, approximate timing |
| Upload, schedule, analytics | YouTube Data API | Not connected yet |
| AI images or video | None free here | Paid options to be listed for the user |

## Voice is the user's own recording (decided 2026-12-08)
- `python3 scripts/process_voice.py drafts/<id> <recording>` cleans the recording (high-pass, denoise, compressor, loudness) and splits it at the 2 s pauses into audio/<scene>.wav plus timing.json.
- Self-tested on a synthetic recording: 8 of 8 sentences split correctly.

## Pipeline commands
1. Write `drafts/<id>/script.json` (scenes with type and narration).
2. `python3 scripts/tts.py drafts/<id>` makes `audio/*.wav` and `timing.json`.
3. Build `props.json` from script + timing, then from `scripts/engine`:
   `npx remotion render src/index.ts Short <out>.mp4 --props=<props> --public-dir=drafts/<id> --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell --codec=h264 --audio-codec=aac --crf=18`
4. FFmpeg loudnorm to -14 LUFS.

## Scene types available
shrinkNote, bigWord, basket, priceCounter, barShrink, versus, cta.

## Known limits
- The cloud container is wiped after inactivity. Videos (mp4) are not in git. Long-term storage is still needed.
- Shorts safe zone: keep text above 420 px from the bottom.
