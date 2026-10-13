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
    If not found in _MEIPASS, fall back to source/viewer or adjacent viewer folder.
    """
    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            meipass_viewer = Path(meipass) / "viewer"
            if meipass_viewer.exists():
                return meipass_viewer
    base_dir = get_base_dir()
    for cand in [
        base_dir / "source" / "viewer",
        base_dir / "viewer",
        Path(__file__).resolve().parents[2] / "viewer",
    ]:
        if cand.exists():
            return cand
    return base_dir / "source" / "viewer"


BASE_DIR = get_base_dir()
VIEWER_DIR = get_viewer_dir()

# Gallery application directories (with fallback for legacy images/ folder)
LEGACY_IMAGES_DIR = BASE_DIR / "images"
GALLERY_DIR = BASE_DIR / "gallery" if (BASE_DIR / "gallery").exists() or not LEGACY_IMAGES_DIR.exists() else LEGACY_IMAGES_DIR
IMAGES_DIR = GALLERY_DIR  # Alias for backward compatibility
_ALBUMS_DIR = GALLERY_DIR / "albums"
_LEGACY_CATALOGS_DIR = GALLERY_DIR / "catalogs"
ALBUMS_DIR = _ALBUMS_DIR if _ALBUMS_DIR.exists() or not _LEGACY_CATALOGS_DIR.exists() else _LEGACY_CATALOGS_DIR
CATALOGS_DIR = ALBUMS_DIR  # Alias for backward compatibility

# Hidden derived web thumbnails directory (with fallback to legacy thumbnails/)
_DOT_THUMBS = GALLERY_DIR / ".thumbnails"
_LEGACY_THUMBS = GALLERY_DIR / "thumbnails"
THUMBNAILS_DIR = _DOT_THUMBS if _DOT_THUMBS.exists() or not _LEGACY_THUMBS.exists() else _LEGACY_THUMBS

COLOR_PRESETS_PATH = GALLERY_DIR / "color_presets.json"

# Studio subdirectories inside gallery/
SETS_DIR = GALLERY_DIR / "sets"
CANVASES_DIR = GALLERY_DIR / "canvases"
WALLS_DIR = GALLERY_DIR / "walls"
BOOKLET_DIR = GALLERY_DIR / "booklet"
BOOKLET_PDF_DIR = GALLERY_DIR / "exports" / "booklet"
EXPORTS_DIR = GALLERY_DIR / "exports"
EXPORTS_SETS_DIR = EXPORTS_DIR / "sets"
EXPORTS_CANVASES_DIR = EXPORTS_DIR / "canvases"
EXPORTS_BOOKLET_DIR = EXPORTS_DIR / "booklet"
HISTORY_DIR = GALLERY_DIR / "history"
HISTORY_SETS_DIR = HISTORY_DIR / "sets"
HISTORY_CANVASES_DIR = HISTORY_DIR / "canvases"

# Backward compatibility aliases
BOOKLETS_DIR = BOOKLET_PDF_DIR
HIGH_RES_DIR = EXPORTS_DIR / "high_res"
LEGACY_OUTPUT_DIR = BASE_DIR / "output"
OUTPUT_DIR = GALLERY_DIR

def _resolve_data_path(subdir: Path, filename: str) -> Path:
    # 1. Target subfolder (e.g., gallery/sets/saved_sets.json)
    target = subdir / filename
    if target.exists():
        return target
    # 2. gallery root (e.g., gallery/saved_sets.json)
    gal_root = GALLERY_DIR / filename
    if gal_root.exists():
        return gal_root
    # 3. legacy output folder (output/saved_sets.json)
    legacy = LEGACY_OUTPUT_DIR / filename
    if legacy.exists():
        return legacy
    return target

# Active session data file paths (resolved with automatic fallback)
SAVED_SETS_JSON_PATH = _resolve_data_path(SETS_DIR, "saved_sets.json")
SAVED_SETS_CSV_PATH = _resolve_data_path(SETS_DIR, "saved_sets.csv")
SAVED_CANVASES_JSON_PATH = _resolve_data_path(CANVASES_DIR, "saved_canvases.json")
SAVED_CANVASES_CSV_PATH = _resolve_data_path(CANVASES_DIR, "saved_canvases.csv")
SAVED_WALLS_JSON_PATH = _resolve_data_path(WALLS_DIR, "saved_exhibition_walls.json")
SAVED_WALLS_CSV_PATH = _resolve_data_path(WALLS_DIR, "saved_exhibition_walls.csv")
BOOKLET_METADATA_PATH = _resolve_data_path(BOOKLET_DIR, "booklet_content.json")


def ensure_app_directories() -> None:
    """
    Automatically create required directories on startup (e.g. when run from a fresh USB drive).
    """
    for d in [
        GALLERY_DIR,
        ALBUMS_DIR,
        THUMBNAILS_DIR,
        SETS_DIR,
        CANVASES_DIR,
        WALLS_DIR,
        BOOKLET_DIR,
        BOOKLET_PDF_DIR,
        EXPORTS_DIR,
        EXPORTS_SETS_DIR,
        EXPORTS_CANVASES_DIR,
        EXPORTS_BOOKLET_DIR,
        HISTORY_DIR,
        HISTORY_SETS_DIR,
        HISTORY_CANVASES_DIR,
    ]:
        d.mkdir(parents=True, exist_ok=True)


def open_in_file_manager(target_path: Path | str) -> bool:
    """
    Open the given directory or file in the native file explorer across OS platforms.
    Windows: explorer.exe
    macOS: open
    Linux/BSD: xdg-open
    """
    import os
    import subprocess

    path_obj = Path(target_path).resolve()
    target_str = str(path_obj)
    
    try:
        if sys.platform == "win32":
            subprocess.Popen(["explorer.exe", target_str])
            return True
        elif sys.platform == "darwin":
            subprocess.Popen(["open", target_str])
            return True
        else:
            # Linux and BSD desktop environments
            subprocess.Popen(["xdg-open", target_str])
            return True
    except Exception:
        try:
            if hasattr(os, "startfile"):
                os.startfile(target_str)
                return True
        except Exception:
            pass
    return False

