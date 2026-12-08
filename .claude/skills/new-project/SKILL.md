---
name: new-project
description: Set up a project folder (media or code) with a router CLAUDE.md, HANDOFF.md, CATALOG.md, DECISIONS.md, docs/ and a clean layout. Use when starting a new project, or when a project folder lacks CLAUDE.md or has messy files.
---

# new-project

## Steps
1. Ask only what is missing: project name, media or code (default media), one-line goal, names of any API keys needed (names only, never values).
2. Show the folders and files you will create, and wait for approval.
3. Create them. Never overwrite or move existing files without approval.
4. Report created and skipped paths as clickable links.

## Folders
- Media: `assets/ drafts/ approved_output/ scripts/ notes/ docs/`
- Code: `src/ tests/ scripts/ notes/ docs/`
- Put an empty `.gitkeep` in each empty folder.
- No raw files in the project root.

## Files

### CLAUDE.md (router)
```markdown
# <project name>
Goal: <goal>

## Rules
- Global rules apply (~/.claude/CLAUDE.md).
- No raw files in project root. Media projects: inputs go to assets/, work in progress to drafts/, finals to approved_output/.
- Update CATALOG.md when items change. Append to DECISIONS.md, never edit old entries.

## Topic map (question -> file)
- Current state / resume -> HANDOFF.md
- What exists -> CATALOG.md
- Why decided -> DECISIONS.md
- (add one line per docs/<topic>.md)
```

### HANDOFF.md
```markdown
# SESSION HANDOFF
- **Status**: Idle
- **Updated**: <date and time>

## 1. Goal & Constraints
- Goal: <goal>

## 2. Completed & Verified
- Project set up.

## 3. Dead Ends
- None yet.

## 4. Exact Anchors
- None yet.

## 5. Next Action
- Define first task.
```

### CATALOG.md
```markdown
# CATALOG
Rewritten on change. One row per item.

| Item | Path | Status |
| :--- | :--- | :--- |
```

### DECISIONS.md
```markdown
# DECISIONS
Append only. Newest at bottom. Supersede, never edit.

- <date>: Project created, type=<media or code>.
```

### .gitignore
```text
.env
__pycache__/
.venv/
node_modules/
```

### .env.example (only if API keys are needed)
One line per key, `KEY_NAME=` with no value.

### .claude/settings.json (stops Claude reading heavy files)
```json
{
  "permissions": {
    "deny": [
      "Read(**/*.mp4)",
      "Read(**/*.mov)",
      "Read(**/*.wav)",
      "Read(**/*.mp3)",
      "Read(**/*.zip)",
      "Read(**/*.parquet)",
      "Read(**/*.safetensors)",
      "Read(**/*.ckpt)",
      "Read(**/node_modules/**)",
      "Read(**/.venv/**)",
      "Read(**/__pycache__/**)"
    ]
  }
}
```

## Indexing and docs rules
- The router `CLAUDE.md` is the index: 25 lines or fewer.
- When a `docs/<topic>.md` is added, add one line for it to the router's topic map.
- The router links straight to each doc. No intermediate index files.
- Each doc is self-contained and under 100 lines.
- Rewritten files (current state): `CLAUDE.md`, `HANDOFF.md`, `CATALOG.md`, `docs/*.md`.
- Appended files (history): `DECISIONS.md`, `CHANGELOG.md`. Add at the end, never edit above.
- Never mix current state and history in one file.
- Headings state the fact (`## Metadata must be ASCII`, not `## Metadata`).
- Banned headings: Notes, Details, Misc, Other, Updates.
- One fact per section, answered in its first line. Sections are 60 lines or fewer.
- A file over 100 lines gets a 5-line quick-link list at the top (not for code or config files).
- To find something: use the topic map to open one doc. For large searches, search headings or use the Explore subagent.
