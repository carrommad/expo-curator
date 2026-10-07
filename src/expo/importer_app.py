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
    # Set Windows Process AppUserModelID so taskbar groups under custom icon
    try:
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("expo.curator.importer.v1")
    except Exception:
        pass

    try:
        ensure_app_directories()
        run_import_cli()
    except Exception as exc:
        import traceback
        import tkinter as tk
        from tkinter import messagebox
        log_file = Path(sys.executable).parent / "importer_crash.log" if getattr(sys, "frozen", False) else Path("importer_crash.log")
        err_msg = traceback.format_exc()
        with open(log_file, "w", encoding="utf-8") as f:
            f.write(err_msg)
        try:
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            messagebox.showerror("Importer Error", f"An error occurred:\n{exc}\n\nDetails saved to {log_file.name}", parent=root)
            root.destroy()
        except Exception:
            pass


