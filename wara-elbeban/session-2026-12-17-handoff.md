> **سجل قديم، مش للاستئناف.** ده الـ handoff بتاع محادثة 17 ديسمبر 2026. حاجات كتير اتغيرت بعده: القناة بقت عن حكايات الغموض والماورائيات ومش قناة فلوس، فالخطوة الجاية المكتوبة تحت (حلقة حماية الفلوس من التضخم) **ملغية**. المرجع الحالي هو [CHANNEL.md](../youtube/CHANNEL.md) و[STYLE.md](../youtube/STYLE.md).

# Handoff

## 1. Status
**Active**: 2026-12-17, 20:17 Cairo time (EET).
Branch: `claude/sweet-curie-j99i3k`.

## 2. Goal & Constraints
**Goal:** grow views on the YouTube channel **ورا البيبان** (@waraelbibaan). It is an Egyptian Arabic channel that explains money topics.

**Channel facts (from vidIQ on 2026-12-17):** 1 video, 5 views, 0 subscribers.

**Constraints:**
- The user is non-technical. Reply in the language they write in, usually Egyptian Arabic.
- Questions get analysis only. Act only on a clear command.
- Every paid vidIQ call needs a price quote and the user's yes first. Each call below costs 5 credits.
- Changes to a YouTube video need approval of the exact change first, as the `vidiq-video-metadata` skill requires.
- API keys go only in `youtube/.env`, never in chat.

## 3. Completed & Verified
- The vidIQ connection works and the channel is authorized (`vidiq_user_channels`, free).
- Advice given in chat: how to grow views (CTR, the first 30 seconds, topic choice, posting on a schedule), the best time to post (Thursday or Friday, 5 to 7 PM Cairo time), and a microphone recommendation (a dynamic USB mic such as the Fifine AM8, after first trying a quieter room).
- No paid vidIQ calls were made, and nothing on the channel was changed.

## 4. Dead Ends
- **Scheduling the current video to go public today at 6:00 PM Cairo time:** proposed, but the user never approved the 10 credits, and the time has now passed. If the video is already public or unlisted, scheduling would first make it private. Check its status before proposing a time again.
- **Suggesting the next video without context:** I asked the user what the channel covers and got no answer. The repo already answers this (see Anchors).
- **Audience-based posting times:** not available with 0 subscribers, so the time above is a general estimate.

## 5. Exact Anchors
- Channel ID: `UCyEv0tt7aHG5UZ3wnf_IOTw`
- Episode 1 script, a draft about inflation: `youtube/scripts/01-inflation.md` (33 lines). Its ending promises episode 2: how to protect your money from inflation, and the mistake many people make.
- Planned file for episode 2: `youtube/scripts/02-protect-money.md` (named in `youtube/README.md`, not created yet).
- Voiceover tools: `youtube/tools/voiceover.py`, `youtube/tools/clone_voice.py`. Setup steps are in `youtube/README.md`.
- `youtube/.env` does not exist yet, so the voiceover tool cannot run. `youtube/output/` does not exist either.

## 6. Next Action
Ask the user whether to draft episode 2, **"How to protect your money from inflation"**, as `youtube/scripts/02-protect-money.md`, in the same style as episode 1. This is free and uses no vidIQ credits.
