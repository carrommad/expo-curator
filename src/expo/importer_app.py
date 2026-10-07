"""
Photo Importer Standalone Executable Entry Point
"""
from __future__ import annotations

import multiprocessing
import sys
from pathlib import Path

# Ensure src is on sys.path if running in unbundled mode
src_dir = Path(__file__).resolve().parent.parent
if str(src_dir) not in sys.path:
    sys.path.insert(0, str(src_dir))

from expo.importer.importer import run_import_cli
from expo.shared.paths import ensure_app_directories

if __name__ == "__main__":
    multiprocessing.freeze_support()
    ensure_app_directories()
    run_import_cli()

