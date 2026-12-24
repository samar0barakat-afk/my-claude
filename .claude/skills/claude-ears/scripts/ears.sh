#!/usr/bin/env bash
# Runs claude-ears in its own Python environment (local wrapper, not upstream).
# PyTorch comes from PyPI, because the lock file upstream points at download.pytorch.org.
set -euo pipefail
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOME_DIR="${CLAUDE_EARS_HOME:-$HOME/.cache/claude-ears}"
PY="$HOME_DIR/venv/bin/python"
if [ ! -e "$HOME_DIR/venv/.ready" ]; then
  echo "Installing packages (first run in this session)..." >&2
  mkdir -p "$HOME_DIR"
  uv venv -q --clear --python 3.11 "$HOME_DIR/venv"
  uv pip install -q --python "$PY" -r "$SKILL/scripts/requirements.lock"
  touch "$HOME_DIR/venv/.ready"
fi
export PYTHONPATH="$SKILL/src" PYTHONDONTWRITEBYTECODE=1
# Load model files in PyTorch's safe mode, so a tampered file cannot run code.
export TORCH_FORCE_WEIGHTS_ONLY_LOAD=1
export AUDIO_EARS_CACHE="${AUDIO_EARS_CACHE:-$HOME_DIR/cache}"
export AUDIO_EARS_WHISPER_MODEL="${AUDIO_EARS_WHISPER_MODEL:-large-v3-turbo}"
exec "$PY" -m audio_ears.cli "$@"
