#!/usr/bin/env bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$DIR"

if [ -f ".venv/bin/python" ]; then
    PYTHON_EXE=".venv/bin/python"
elif [ -f "venv/bin/python" ]; then
    PYTHON_EXE="venv/bin/python"
elif command -v python3 &>/dev/null; then
    PYTHON_EXE="python3"
else
    echo "Error: Python 3 not found. Please install Python 3 or create a virtualenv in .venv/"
    exit 1
fi

export PYTHONPATH="source"

# Check if server is already running on port 8095
if curl -s -m 1 http://localhost:8095/api/catalog >/dev/null 2>&1; then
    echo "Curator server already running. Opening browser..."
    if command -v xdg-open &>/dev/null; then
        xdg-open http://localhost:8095/
    fi
    exit 0
fi

echo "Starting Curator Studio on http://localhost:8095/ ..."
"$PYTHON_EXE" -m expo.curator_app --port 8095 &

sleep 1
if command -v xdg-open &>/dev/null; then
    xdg-open http://localhost:8095/
elif command -v sensible-browser &>/dev/null; then
    sensible-browser http://localhost:8095/
fi
