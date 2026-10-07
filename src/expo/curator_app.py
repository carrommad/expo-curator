"""
Curator Studio Standalone Executable Entry Point
"""
from __future__ import annotations

import multiprocessing
import sys
from pathlib import Path

# Ensure src is on sys.path if running in unbundled mode
src_dir = Path(__file__).resolve().parent.parent
if str(src_dir) not in sys.path:
    sys.path.insert(0, str(src_dir))

from expo.curator.viewer import main
from expo.shared.paths import ensure_app_directories

if __name__ == "__main__":
    multiprocessing.freeze_support()
    # Set Windows Process AppUserModelID so taskbar groups under custom icon
    try:
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("expo.curator.studio.v1")
    except Exception:
        pass

    log_file = Path(sys.executable).parent / "curator_crash.log" if getattr(sys, "frozen", False) else Path("curator_crash.log")
    try:
        ensure_app_directories()
        main()
    except Exception as exc:
        import traceback
        with open(log_file, "a", encoding="utf-8") as f:
            f.write(traceback.format_exc() + "\n")


