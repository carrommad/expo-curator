from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path
from typing import Any

import cv2
import numpy as np

# Adjust sys.path to import from expo package
SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent.parent.parent
sys.path.insert(0, str(SCRIPT_DIR.parent.parent))

from expo.shared.color import extract_color_features
from expo.shared.shapes import extract_shape_features

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}


def condensate_folder_name(name: str) -> str:
    """Condensate long folder names into clean, readable labels.
    
    Example: '2024-08-15_Tokyo_Summer_Vacation_RAW' -> 'tokyo_vacation'
    """
    clean = name.strip()
    # Strip leading/trailing date patterns (e.g., 2023-05-12, 20240815, 2022_11)
    clean = re.sub(r"^\d{4}[-_]?\d{2}[-_]?\d{2}[-_]?", "", clean, flags=re.IGNORECASE)
    clean = re.sub(r"^\d{4}[-_]?", "", clean, flags=re.IGNORECASE)
    clean = re.sub(r"[-_]?\d{4}$", "", clean, flags=re.IGNORECASE)

    # Strip noisy words
    noise = [
        "dcim", "raw", "jpg", "jpeg", "selection", "selected", "photos",
        "pictures", "batch", "camera", "sony", "nikon", "canon", "fuji",
        "trip", "album", "export", "final", "edit", "edits"
    ]
    tokens = re.split(r"[-_\s]+", clean)
    filtered = [t for t in tokens if t.lower() not in noise and not t.isdigit()]

    if not filtered:
        # Fall back to sanitized original name
        condensed = re.sub(r"[^\w]+", "_", name.lower()).strip("_")
    else:
        condensed = "_".join(filtered[:3]).lower()

    return condensed or "batch"


def classify_shape_sublabel(aspect_ratio: float) -> str:
    """Classify shape into: vertical, portrait, square, landscape, panoramic."""
    if aspect_ratio < 0.65:
        return "vertical"
    elif aspect_ratio < 0.88:
        return "portrait"
    elif aspect_ratio <= 1.15:
        return "square"
    elif aspect_ratio < 1.85:
        return "landscape"
    else:
        return "panoramic"


def classify_scene_heuristics(
    img_bgr: np.ndarray,
    mean_val: float,
    mean_sat: float,
    edge_density: float,
    aspect_ratio: float
) -> list[str]:
    """Lightweight visual scene tag extraction:
    Tags: people, urban, architecture, nature, lowlight, abstract.
    """
    tags: list[str] = []
    h, w = img_bgr.shape[:2]

    # Lowlight detection
    if mean_val < 0.22:
        tags.append("lowlight")

    # Abstract detection: very high edge density with low structural contour area or very minimal/smooth
    if edge_density > 0.08 or (edge_density < 0.005 and mean_sat > 0.3):
        tags.append("abstract")

    # Architecture / Urban vs Nature heuristics
    # Architecture has strong straight lines / orthogonal edges
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=80, minLineLength=40, maxLineGap=10)
    num_lines = len(lines) if lines is not None else 0

    if num_lines > 25 and edge_density > 0.025:
        tags.append("architecture")
        tags.append("urban")
    elif num_lines > 12:
        tags.append("urban")

    # Nature: dominant green/earth tones with organic texture
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    green_mask = cv2.inRange(hsv, (35, 30, 20), (85, 255, 255))
    green_ratio = float(np.count_nonzero(green_mask)) / float(img_bgr.shape[0] * img_bgr.shape[1])
    if green_ratio > 0.18:
        tags.append("nature")

    # Fast face / people detection (Haar Cascade bundled in OpenCV)
    try:
        cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        face_cascade = cv2.CascadeClassifier(cascade_path)
        faces = face_cascade.detectMultiScale(gray, scaleFactor=1.2, minNeighbors=4, minSize=(30, 30))
        if len(faces) > 0:
            tags.append("people")
    except Exception:
        pass

    return tags


def create_thumbnail(src_path: Path, dest_path: Path, max_dim: int = 500) -> bool:
    """Generate lightweight fast thumbnail (~50KB) locally."""
    try:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        img = cv2.imread(str(src_path))
        if img is None:
            return False
        h, w = img.shape[:2]
        if max(h, w) > max_dim:
            scale = max_dim / float(max(h, w))
            resized = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        else:
            resized = img
        cv2.imwrite(str(dest_path), resized, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
        return True
    except Exception as e:
        print(f"Warning: Failed to thumbnail {src_path.name}: {e}")
        return False


def pick_folder_gui_or_cli() -> Path | None:
    """Prompt user to select folder via Native Windows Dialogue or Console Navigator."""
    print("\nHow would you like to select your photo folder/drive?")
    print("  [1] Open Windows File Explorer Browse Dialog (Recommended)")
    print("  [2] Navigate drives/folders in console (C:\\, D:\\, E:\\...)")
    print("  [3] Type or paste path manually")
    method = input("\nSelect option [1]: ").strip()

    if method == "2":
        return navigate_folders_console()
    elif method == "3":
        manual = input("\nEnter full path: ").strip(' "\'')
        if manual and Path(manual).exists():
            return Path(manual)
        print("Invalid path.")
        return None
    else:
        # Default: Native Windows Browse Dialog
        try:
            import tkinter as tk
            from tkinter import filedialog
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            selected = filedialog.askdirectory(title="Expo Curator - Select Photo Folder or External Drive")
            root.destroy()
            if selected:
                p = Path(selected)
                if p.exists():
                    print(f"\nSelected via File Explorer: {p}")
                    return p
        except Exception as e:
            print(f"File dialog unavailable ({e}). Falling back to manual entry.")
        
        # Fallback if dialog cancelled or failed
        retry = input("No folder selected. Enter path manually or press Enter to cancel: ").strip(' "\'')
        if retry and Path(retry).exists():
            return Path(retry)
        return None


def get_available_windows_drives() -> list[Path]:
    """Discover active drive letters on Windows."""
    drives = []
    import string
    import os
    for letter in string.ascii_uppercase:
        p = Path(f"{letter}:\\")
        if p.exists():
            drives.append(p)
    return drives


def navigate_folders_console() -> Path | None:
    """Console-based file explorer to browse into directories."""
    drives = get_available_windows_drives()
    print("\nAvailable Drives:")
    for idx, d in enumerate(drives):
        print(f"  [{idx + 1}] {d}")
    
    drv_sel = input(f"Select drive [1-{len(drives)}]: ").strip()
    curr: Path = drives[0]
    if drv_sel.isdigit() and 1 <= int(drv_sel) <= len(drives):
        curr = drives[int(drv_sel) - 1]

    while True:
        try:
            entries = [d for d in curr.iterdir() if d.is_dir() and not d.name.startswith(("$", "."))]
        except PermissionError:
            print("Access denied. Going back up...")
            curr = curr.parent
            continue
        except Exception:
            entries = []

        print(f"\n📁 Current Location: {curr}")
        print("  [0] >> USE THIS FOLDER <<")
        print("  [..] Go up one level")
        for idx, e in enumerate(entries[:30]):
            img_c = sum(1 for f in e.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS) if not e.name.startswith("$") else 0
            cnt_info = f" ({img_c} photos)" if img_c > 0 else ""
            print(f"  [{idx + 1}] {e.name}{cnt_info}")
        if len(entries) > 30:
            print(f"  ... and {len(entries) - 30} more folders")

        choice = input("\nSelect number to enter, 0 to select current, '..' to go up, 'q' to quit: ").strip()
        if choice == "0":
            return curr
        elif choice == ".." or choice == "u":
            if curr.parent != curr:
                curr = curr.parent
        elif choice.lower() == "q":
            return None
        elif choice.isdigit() and 1 <= int(choice) <= min(len(entries), 30):
            curr = entries[int(choice) - 1]
        else:
            print("Invalid selection.")


def run_import_cli():
    print("=" * 65)
    print("      EXPO CURATOR - EXTERNAL DRIVE IN-PLACE IMPORTER      ")
    print("=" * 65)
    print("References photos in-place (no 200GB copy). Generates fast local")
    print("thumbnails and extracts sub-labels (shape, colors, scene/objects).")
    print("-" * 65)

    drive_path = pick_folder_gui_or_cli()
    if not drive_path or not drive_path.exists():
        print("No valid directory selected. Exiting.")
        return

    # Find subdirectories or direct images
    subdirs = [d for d in drive_path.iterdir() if d.is_dir() and not d.name.startswith(".")]
    
    batches_to_import: list[tuple[Path, str]] = []

    if subdirs:
        print(f"\nDiscovered {len(subdirs)} folders in {drive_path.name}:")
        for sd in subdirs:
            # Check if directory has images
            img_count = sum(1 for f in sd.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS)
            if img_count == 0:
                continue

            suggested = condensate_folder_name(sd.name)
            prompt_str = f"  Folder '{sd.name}' ({img_count} photos) -> Label [{suggested}] (Press Enter or type custom name, 's' to skip): "
            choice = input(prompt_str).strip()

            if choice.lower() == "s":
                continue
            chosen_label = choice if choice else suggested
            batches_to_import.append((sd, chosen_label))
    else:
        # Direct images in folder
        img_count = sum(1 for f in drive_path.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS)
        if img_count > 0:
            suggested = condensate_folder_name(drive_path.name)
            choice = input(f"Import {img_count} photos from '{drive_path.name}' -> Label [{suggested}]: ").strip()
            chosen_label = choice if choice else suggested
            batches_to_import.append((drive_path, chosen_label))

    if not batches_to_import:
        print("\nNo photo folders selected. Exiting.")
        return

    print("\n" + "=" * 65)
    print(f"Beginning batch processing for {len(batches_to_import)} label(s)...")
    print("=" * 65)

    # Output paths
    thumbnails_dir = BASE_DIR / "images" / "thumbnails"
    catalog_json_path = BASE_DIR / "images" / "full_catalog.json"
    catalog_csv_path = BASE_DIR / "images" / "full_catalog.csv"
    catalogs_dir = BASE_DIR / "images" / "catalogs"
    catalogs_dir.mkdir(parents=True, exist_ok=True)

    # Load existing catalog
    existing_catalog: list[dict] = []
    if catalog_json_path.exists():
        try:
            with open(catalog_json_path, "r", encoding="utf-8") as f:
                existing_catalog = json.load(f)
        except Exception:
            existing_catalog = []

    catalog_by_filename = {item["file_name"]: item for item in existing_catalog}

    total_added = 0

    for folder_path, main_label in batches_to_import:
        files = [f for f in folder_path.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS]
        print(f"\nProcessing [{main_label}]: {len(files)} photos from {folder_path.name}...")

        for idx, img_file in enumerate(files):
            fname = img_file.name

            # 1. Create lightweight local thumbnail
            thumb_path = thumbnails_dir / fname
            if not thumb_path.exists():
                ok = create_thumbnail(img_file, thumb_path)
                if not ok:
                    continue

            # Read thumbnail for fast sub-feature extraction
            thumb_bgr = cv2.imread(str(thumb_path))
            if thumb_bgr is None:
                continue

            h, w = thumb_bgr.shape[:2]
            aspect_ratio = round(float(w) / float(h), 4)

            # Sub-label categories:
            # 1. Shape
            shape_sublabel = classify_shape_sublabel(aspect_ratio)

            # 2. Color features
            c_feats = extract_color_features(thumb_bgr, n_clusters=5)

            # 3. Shape complexity
            s_feats = extract_shape_features(thumb_bgr)

            # 4. Scene heuristics
            scene_tags = classify_scene_heuristics(
                thumb_bgr,
                mean_val=c_feats["mean_brightness"],
                mean_sat=c_feats["mean_saturation"],
                edge_density=s_feats["edge_density"],
                aspect_ratio=aspect_ratio
            )

            # Assemble tag set
            tags_set = set([main_label, shape_sublabel, c_feats["color_bucket"]])
            tags_set.update(scene_tags)
            all_tags = sorted(list(tags_set))

            # Update / Create catalog record
            cat_entry = {
                "file_name": fname,
                "dominant_hue": c_feats["dominant_hue"],
                "dominant_saturation": round(c_feats["dominant_saturation"], 4),
                "dominant_value": round(c_feats["dominant_value"], 4),
                "mean_hue": round(c_feats["mean_hue"], 2),
                "mean_saturation": round(c_feats["mean_saturation"], 3),
                "mean_brightness": round(c_feats["mean_brightness"], 3),
                "dominant_rgb": [round(float(v), 1) for v in c_feats["dominant_rgb"]],
                "is_monochrome": c_feats["is_monochrome"],
                "color_bucket": c_feats["color_bucket"],
                "color_sort_key": round(c_feats["color_sort_key"], 2),
                "aspect_ratio": aspect_ratio,
                "orientation": shape_sublabel,
                "shape_sublabel": shape_sublabel,
                "edge_density": round(s_feats["edge_density"], 4),
                "num_contours": s_feats["num_contours"],
                "num_significant_contours": s_feats["num_significant_contours"],
                "circularity": round(s_feats["circularity"], 4),
                "solidity": round(s_feats["solidity"], 4),
                "shape_complexity": round(s_feats["shape_complexity"], 2),
                "shape_category": s_feats["shape_category"],
                "scene_tags": scene_tags,
                "full_path": str(img_file),
                "thumbnail_path": f"thumbnails/{fname}",
                "tags": all_tags,
                "book_sequence_index": len(catalog_by_filename) + 1
            }

            catalog_by_filename[fname] = cat_entry
            total_added += 1

            if (idx + 1) % 50 == 0 or (idx + 1) == len(files):
                print(f"  Processed {idx + 1}/{len(files)}...")

    # Save updated outputs
    final_catalog = list(catalog_by_filename.values())
    catalog_json_path.parent.mkdir(parents=True, exist_ok=True)

    with open(catalog_json_path, "w", encoding="utf-8") as f:
        json.dump(final_catalog, f, indent=2, ensure_ascii=False)

    # Sync exhibition_guru album catalog
    guru_catalog = [item for item in final_catalog if "exhibition_guru" in item.get("tags", [])]
    guru_cat_path = catalogs_dir / "exhibition_guru.json"
    with open(guru_cat_path, "w", encoding="utf-8") as f:
        json.dump(guru_catalog, f, indent=2, ensure_ascii=False)

    # Sync to full_catalog.csv
    if final_catalog:
        # Collect all unique fieldnames across all items preserving discovery order
        all_fieldnames = list(dict.fromkeys(k for row in final_catalog for k in row.keys()))
        with open(catalog_csv_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=all_fieldnames, extrasaction="ignore")
            writer.writeheader()
            for row in final_catalog:
                # Stringify complex fields for clean CSV export
                flat_row = {}
                for k, v in row.items():
                    if isinstance(v, (list, dict)):
                        flat_row[k] = json.dumps(v, ensure_ascii=False)
                    else:
                        flat_row[k] = v
                writer.writerow(flat_row)

    print("\n" + "=" * 65)
    print(f"SUCCESS: In-place import complete!")
    print(f"Total catalog images: {len(final_catalog)} ({total_added} processed)")
    print(f"Thumbnails stored locally in: images/thumbnails/")
    print(f"Catalogs updated: images/full_catalog.json, full_catalog.csv, and images/catalogs/exhibition_guru.json")
    print("=" * 65)


if __name__ == "__main__":
    run_import_cli()

