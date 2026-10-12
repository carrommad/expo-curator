"""
Build Standalone Windows Executables for Expo Curator & Importer.
Produces monolithic single-file executables (.exe) ready for USB drives and distribution.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT_DIR / "source"
VIEWER_DIR = SRC_DIR / "viewer"
EXECUTABLES_DIR = ROOT_DIR / "executables"
WINDOWS_DIR = EXECUTABLES_DIR / "windows"
STANDALONE_DIR = WINDOWS_DIR / "standalone"
TEMP_BUILD_DIR = ROOT_DIR / ".build_tmp"


def build_app(app_name: str, entry_script: Path) -> None:
    print(f"\n=======================================================")
    print(f"Building standalone {app_name}.exe ...")
    print(f"=======================================================")

    STANDALONE_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_BUILD_DIR.mkdir(parents=True, exist_ok=True)

    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--name",
        app_name,
        "--onefile",
        "--specpath",
        str(TEMP_BUILD_DIR),
        "--noconsole",
    ]

    # Set native Windows Application Icon (.ico)
    icon_file = VIEWER_DIR / f"{app_name.lower()}.ico"
    if icon_file.exists():
        cmd.extend(["--icon", str(icon_file)])

    cmd.extend([
        "--distpath",
        str(STANDALONE_DIR),
        "--workpath",
        str(TEMP_BUILD_DIR / "work" / app_name),
        "--paths",
        str(SRC_DIR),
    ])

    if app_name == "Curator":
        # Curator: Web UI server, PDF generation, Pillow, and Native 14-bit RAW Engine (rawpy)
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
    else:
        # Importer: Image analysis, OpenCV, Pillow, rawpy RAW engine
        cmd.extend([
            "--add-data",
            f"{VIEWER_DIR};viewer",
            "--collect-all",
            "PIL",
            "--collect-all",
            "cv2",
            "--collect-all",
            "rawpy",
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

    # Sync fresh executable to root convenience copy
    built_exe = STANDALONE_DIR / f"{app_name}.exe"
    if built_exe.exists():
        shutil.copy2(built_exe, ROOT_DIR / f"{app_name}.exe")
        print(f"[SUCCESS] Distributed {app_name}.exe -> {STANDALONE_DIR} & root")

    # Clean up temporary compile cache and spec leftovers
    if TEMP_BUILD_DIR.exists():
        shutil.rmtree(TEMP_BUILD_DIR, ignore_errors=True)


def main():
    parser = argparse.ArgumentParser(description="Build Expo Standalone Executables")
    parser.add_argument(
        "--app",
        choices=["all", "curator", "importer", "both"],
        default="all",
        help="Which app to build: 'curator', 'importer', or 'all' (default: all)",
    )
    args = parser.parse_args()

    curator_entry = SRC_DIR / "expo" / "curator_app.py"
    importer_entry = SRC_DIR / "expo" / "importer_app.py"

    if args.app in ("all", "both", "curator"):
        build_app("Curator", curator_entry)
    if args.app in ("all", "both", "importer"):
        build_app("Importer", importer_entry)

    print("\n" + "=" * 65)
    print("ALL STANDALONE EXECUTABLES BUILT SUCCESSFULLY!")
    print(f"USB-ready folder: {STANDALONE_DIR.resolve()}")
    print("=" * 65)


if __name__ == "__main__":
    main()
