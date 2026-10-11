"""
Build Standalone Windows Executables for Expo Curator & Importer.
Supports both:
  1. Single-File Standalone Executables (--onefile)
  2. Portable USB Directory Bundle (--onedir)
"""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT_DIR / "src"
VIEWER_DIR = ROOT_DIR / "viewer"
EXECUTABLES_DIR = ROOT_DIR / "executables"
DIST_DIR = EXECUTABLES_DIR / "bin"
SPECS_DIR = EXECUTABLES_DIR / "specs"
BUILD_DIR = EXECUTABLES_DIR / "build"


def build_app(app_name: str, entry_script: Path, mode: str = "onefile") -> None:
    print(f"\n=======================================================")
    print(f"Building {app_name} in [{mode.upper()}] mode...")
    print(f"=======================================================")

    dist_path = DIST_DIR / mode
    dist_path.mkdir(parents=True, exist_ok=True)
    SPECS_DIR.mkdir(parents=True, exist_ok=True)

    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--name",
        app_name,
        f"--{mode}",
        "--specpath",
        str(SPECS_DIR),
    ]

    # Suppress black terminal CMD window (pure GUI / dialog / browser app)
    cmd.append("--noconsole")

    # Set native Windows Application Icon (.ico)
    icon_file = VIEWER_DIR / f"{app_name.lower()}.ico"
    if icon_file.exists():
        cmd.extend(["--icon", str(icon_file)])

    cmd.extend([
        "--distpath",
        str(dist_path),
        "--workpath",
        str(BUILD_DIR / mode / app_name),
        "--paths",
        str(SRC_DIR),
    ])

    if app_name == "Curator-RAW":
        # Curator-RAW: Web UI server, PDF generation, Pillow, and Native 14-bit RAW Engine
        cmd.extend([
            "--add-data",
            f"{VIEWER_DIR};viewer",
            "--collect-all",
            "PIL",
            "--collect-all",
            "reportlab",
            "--collect-all",
            "rawpy",
            "--hidden-import",
            "expo",
            "--hidden-import",
            "expo.shared",
            "--hidden-import",
            "expo.shared.paths",
            "--hidden-import",
            "expo.curator",
            "--hidden-import",
            "expo.curator.viewer",
            "--exclude-module",
            "cv2",
            "--exclude-module",
            "sklearn",
            "--exclude-module",
            "scipy",
            "--exclude-module",
            "pandas",
            "--exclude-module",
            "matplotlib",
        ])
    elif app_name == "Curator":
        # Curator: Ultra-lightweight standard edition (~28MB, without heavy rawpy)
        cmd.extend([
            "--add-data",
            f"{VIEWER_DIR};viewer",
            "--collect-all",
            "PIL",
            "--collect-all",
            "reportlab",
            "--hidden-import",
            "expo",
            "--hidden-import",
            "expo.shared",
            "--hidden-import",
            "expo.shared.paths",
            "--hidden-import",
            "expo.curator",
            "--hidden-import",
            "expo.curator.viewer",
            "--exclude-module",
            "rawpy",
            "--exclude-module",
            "cv2",
            "--exclude-module",
            "sklearn",
            "--exclude-module",
            "scipy",
            "--exclude-module",
            "pandas",
            "--exclude-module",
            "matplotlib",
        ])
    else:
        # Importer: Image analysis, OpenCV, Pillow (zero sklearn/scipy)
        cmd.extend([
            "--add-data",
            f"{VIEWER_DIR};viewer",
            "--collect-all",
            "PIL",
            "--collect-all",
            "cv2",
            "--hidden-import",
            "expo",
            "--hidden-import",
            "expo.shared",
            "--hidden-import",
            "expo.shared.paths",
            "--hidden-import",
            "expo.shared.color",
            "--hidden-import",
            "expo.shared.shapes",
            "--hidden-import",
            "expo.importer",
            "--hidden-import",
            "expo.importer.importer",
            "--exclude-module",
            "rawpy",
            "--exclude-module",
            "sklearn",
            "--exclude-module",
            "scipy",
            "--exclude-module",
            "reportlab",
            "--exclude-module",
            "pandas",
            "--exclude-module",
            "matplotlib",
        ])

    cmd.append(str(entry_script))


    print(f"Running: {' '.join(cmd)}")
    subprocess.run(cmd, check=True)
    print(f"[SUCCESS] Built {app_name} -> {dist_path}")


def main():
    parser = argparse.ArgumentParser(description="Build Expo Standalone Executables")
    parser.add_argument(
        "--mode",
        choices=["onefile", "onedir", "both"],
        default="both",
        help="Build mode: 'onefile' (monolithic single .exe), 'onedir' (portable folder), or 'both'",
    )
    parser.add_argument(
        "--app",
        choices=["all", "curator", "curator-raw", "importer", "both"],
        default="all",
        help="Which app to build: 'curator' (standard), 'curator-raw' (with rawpy), 'importer', or 'all'",
    )
    args = parser.parse_args()

    curator_entry = SRC_DIR / "expo" / "curator_app.py"
    importer_entry = SRC_DIR / "expo" / "importer_app.py"

    modes = ["onefile", "onedir"] if args.mode == "both" else [args.mode]

    for mode in modes:
        if args.app in ("all", "both", "curator"):
            build_app("Curator", curator_entry, mode=mode)
        if args.app in ("all", "curator-raw"):
            build_app("Curator-RAW", curator_entry, mode=mode)
        if args.app in ("all", "both", "importer"):
            build_app("Importer", importer_entry, mode=mode)

    print("\n" + "=" * 65)
    print("ALL BUILDS COMPLETED SUCCESSFULLY!")
    print(f"Output binaries located in: {DIST_DIR.resolve()}")
    print("=" * 65)


if __name__ == "__main__":
    main()
