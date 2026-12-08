---
name: handoff
description: Write or resume a session handoff. Use when the user says "prepare handoff" (write HANDOFF.md) or "resume" (read it and report status in a new session).
---

# handoff

## prepare handoff
Rewrite `HANDOFF.md` in the project root (never append). Include, in order:
1. **Status** (`Active`) with date and time.
2. **Goal & Constraints**: current objective and the user's active constraints.
3. **Completed & Verified**: working, tested items only.
4. **Dead Ends**: failed attempts and rejected solutions, with reasons.
5. **Exact Anchors**: file paths, line numbers, plan links.
6. **Next Action**: one concrete step.

Take facts from files, not memory. Compute counts and status with a script. Then tell the user: "Handoff saved. Open a new session in this folder and say 'resume'."

## resume
Read `HANDOFF.md` (if it is missing, say so and stop). Report briefly:
- Last status and date
- Goal, completed items, dead ends
- Next action

Ask: "Resume from this checkpoint or start something new?" Change nothing until the user answers. If Status is not `Active`, say so and still ask.
