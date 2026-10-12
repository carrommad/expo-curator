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

# Verify python-tk is installed for the GUI file picker
if ! "$PYTHON_EXE" -c "import tkinter" &>/dev/null; then
    echo "Warning: Python Tkinter module is not installed."
    echo "On Ubuntu/Debian, please install it with:"
    echo "    sudo apt install python3-tk"
    echo ""
fi

echo "Starting Importer GUI..."
"$PYTHON_EXE" -m expo.importer
