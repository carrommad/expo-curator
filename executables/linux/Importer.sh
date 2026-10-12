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

echo "Starting Importer GUI..."
"$PYTHON_EXE" -m expo.importer
