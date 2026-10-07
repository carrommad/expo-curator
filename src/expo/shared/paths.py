from __future__ import annotations

import sys
from pathlib import Path


def get_base_dir() -> Path:
    """
    Get the application workspace/root directory where images/ and output/ live.
    When running as a frozen .exe (PyInstaller), returns the directory containing the .exe.
    When running as Python source code, returns the repository root.
    """
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parents[3]


def get_viewer_dir() -> Path:
    """
    Locate static viewer UI assets (HTML, CSS, JS).
    In frozen mode, PyInstaller unpacks data to sys._MEIPASS.
    If not found in _MEIPASS, fall back to adjacent 'viewer' folder or repository root.
    """
    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            meipass_viewer = Path(meipass) / "viewer"
            if meipass_viewer.exists():
                return meipass_viewer
    base_dir = get_base_dir()
    adjacent_viewer = base_dir / "viewer"
    if adjacent_viewer.exists():
        return adjacent_viewer
    return Path(__file__).resolve().parents[3] / "viewer"


BASE_DIR = get_base_dir()
VIEWER_DIR = get_viewer_dir()

# Required application directories
IMAGES_DIR = BASE_DIR / "images"
CATALOGS_DIR = IMAGES_DIR / "catalogs"
THUMBNAILS_DIR = IMAGES_DIR / "thumbnails"
OUTPUT_DIR = BASE_DIR / "output"
BOOKLETS_DIR = OUTPUT_DIR / "booklets"
HIGH_RES_DIR = OUTPUT_DIR / "high_res"
CANVASES_DIR = OUTPUT_DIR / "canvases"
WALLS_DIR = OUTPUT_DIR / "walls"

# Output data file paths
SAVED_SETS_JSON_PATH = OUTPUT_DIR / "saved_sets.json"
SAVED_SETS_CSV_PATH = OUTPUT_DIR / "saved_sets.csv"
SAVED_CANVASES_JSON_PATH = OUTPUT_DIR / "saved_canvases.json"
SAVED_CANVASES_CSV_PATH = OUTPUT_DIR / "saved_canvases.csv"
SAVED_WALLS_JSON_PATH = OUTPUT_DIR / "saved_exhibition_walls.json"
SAVED_WALLS_CSV_PATH = OUTPUT_DIR / "saved_exhibition_walls.csv"
BOOKLET_METADATA_PATH = OUTPUT_DIR / "booklet_content.json"


def ensure_app_directories() -> None:
    """
    Automatically create required directories on startup (e.g. when run from a fresh USB drive).
    """
    for d in [
        IMAGES_DIR,
        CATALOGS_DIR,
        THUMBNAILS_DIR,
        OUTPUT_DIR,
        BOOKLETS_DIR,
        HIGH_RES_DIR,
        CANVASES_DIR,
        WALLS_DIR,
    ]:
        d.mkdir(parents=True, exist_ok=True)
