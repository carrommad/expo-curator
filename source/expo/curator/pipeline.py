from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
from tqdm import tqdm

from expo.shared.color import extract_color_features
from expo.shared.shapes import extract_shape_features

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff"}


def analyze_image(file_path: Path) -> dict | None:
    """Read and extract color and shape attributes from an image."""
    try:
        data = np.fromfile(str(file_path), dtype=np.uint8)
        img = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if img is None:
            return None
    except Exception:
        return None

    color_meta = extract_color_features(img)
    shape_meta = extract_shape_features(img)

    return {
        "file_name": file_path.name,
        **color_meta,
        **shape_meta,
    }


def load_tags_manifest(manifest_path: Path) -> dict:
    if manifest_path.exists():
        try:
            with open(manifest_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}


def save_tags_manifest(manifest_path: Path, manifest: dict) -> None:
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)


def process_unprocessed_incoming(unprocessed_dir: Path, processed_dir: Path, tags_manifest_path: Path) -> list[Path]:
    """Move new files from unprocessed into processed, recording default tags."""
    unprocessed_dir.mkdir(parents=True, exist_ok=True)
    processed_dir.mkdir(parents=True, exist_ok=True)
    manifest = load_tags_manifest(tags_manifest_path)

    new_files = [p for p in unprocessed_dir.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS]
    moved = []
    for p in new_files:
        dest = processed_dir / p.name
        # Avoid clobbering: if exists, rename with timestamp/counter
        if dest.exists():
            stem = p.stem
            ext = p.suffix
            counter = 1
            while (processed_dir / f"{stem}_{counter}{ext}").exists():
                counter += 1
            dest = processed_dir / f"{stem}_{counter}{ext}"

        shutil.move(str(p), str(dest))
        moved.append(dest)

        if dest.name not in manifest:
            manifest[dest.name] = {
                "filename": dest.name,
                "tags": ["incoming"],
            }

    if moved:
        save_tags_manifest(tags_manifest_path, manifest)
        print(f"Moved {len(moved)} images from unprocessed to processed.")

    return moved


def run_pipeline(
    images_base: Path,
    output_dir: Path,
    export_images: bool = True,
    copy_mode: str = "copy",
) -> None:
    images_base = images_base.resolve()
    processed_dir = images_base / "processed"
    unprocessed_dir = images_base / "unprocessed"
    tags_manifest_path = images_base / "tags_manifest.json"
    output_dir = output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    # 1. Process any pending incoming images
    process_unprocessed_incoming(unprocessed_dir, processed_dir, tags_manifest_path)

    # 2. Load existing tags manifest
    tags_manifest = load_tags_manifest(tags_manifest_path)

    # 3. Load existing catalog to support incremental analysis
    catalog_json_path = images_base / "full_catalog.json"
    if not catalog_json_path.exists():
        catalog_json_path = output_dir / "catalog.json"
    existing_records = {}
    if catalog_json_path.exists():
        try:
            with open(catalog_json_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                for item in data:
                    existing_records[item["file_name"]] = item
        except Exception:
            existing_records = {}

    all_processed_files = [
        p for p in processed_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    print(f"Total images in processed directory: {len(all_processed_files)}")

    updated_records = []
    to_analyze = []
    for p in all_processed_files:
        if p.name in existing_records:
            record = existing_records[p.name]
            # Ensure path and tags are up to date
            record["full_path"] = str(p)
            tags_info = tags_manifest.get(p.name, {})
            record["tags"] = tags_info.get("tags", [])
            updated_records.append(record)
        else:
            to_analyze.append(p)

    if to_analyze:
        print(f"Analyzing {len(to_analyze)} new/unindexed images...")
        for p in tqdm(to_analyze, desc="Extracting features"):
            meta = analyze_image(p)
            if meta:
                meta["full_path"] = p.name
                tags_info = tags_manifest.get(p.name, {})
                meta["tags"] = tags_info.get("tags", [])
                updated_records.append(meta)
    else:
        print("All images are already analyzed. Re-indexing...")

    if not updated_records:
        print("No image records found.")
        return

    df = pd.DataFrame(updated_records)

    # Sort logic:
    # 1. Color gradient (Hue 0-360, followed by monochrome tones 1000+)
    # 2. Shape complexity
    # 3. Dominant brightness / value
    df.sort_values(
        by=["color_sort_key", "shape_complexity", "dominant_value"],
        ascending=[True, True, True],
        inplace=True,
    )
    df.reset_index(drop=True, inplace=True)
    df["book_sequence_index"] = df.index + 1

    # Save Catalog CSV and JSON
    csv_path = images_base / "full_catalog.csv"
    json_path = images_base / "full_catalog.json"
    df.to_csv(csv_path, index=False)

    records = df.to_dict(orient="records")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2, ensure_ascii=False)

    print(f"Updated catalog saved to {csv_path} and {json_path}")

    # Export sequenced book images
    if export_images:
        book_dir = output_dir / "book_sequence"
        book_dir.mkdir(parents=True, exist_ok=True)
        print(f"Exporting book sequence to: {book_dir}")

        # Clear existing sequence in book_dir to avoid orphaned indices
        for item in book_dir.glob("*"):
            if item.is_file():
                try:
                    item.unlink()
                except OSError:
                    pass

        total = len(df)
        pad = max(4, len(str(total)))

        for idx, row in tqdm(df.iterrows(), total=total, desc="Exporting ordered sequence"):
            seq_num = str(idx + 1).zfill(pad)
            bucket = row["color_bucket"]
            shape_cat = str(row["shape_category"]).replace(" / ", "_").replace(" ", "_")
            orig_name = Path(row["file_name"]).stem
            ext = Path(row["file_name"]).suffix.lower()

            target_filename = f"{seq_num}_{bucket}_{shape_cat}_{orig_name}{ext}"
            target_path = book_dir / target_filename
            src_path = Path(row["full_path"])

            if copy_mode == "symlink":
                try:
                    target_path.symlink_to(src_path)
                except OSError:
                    shutil.copy2(src_path, target_path)
            else:
                shutil.copy2(src_path, target_path)

        print(f"Completed exporting {total} ordered images in book sequence.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Image color & shape classifier for book sequencing")
    parser.add_argument("--images-base", type=str, default="images", help="Base directory containing processed/ and unprocessed/")
    parser.add_argument("--output-dir", type=str, default="gallery", help="Directory for catalog and exported book sequence")
    parser.add_argument("--no-export-images", action="store_true", help="Skip creating image copies in output folder")
    parser.add_argument("--copy-mode", choices=["copy", "symlink"], default="copy", help="Export copy or symlink")
    args = parser.parse_args()

    run_pipeline(
        images_base=Path(args.images_base),
        output_dir=Path(args.output_dir),
        export_images=not args.no_export_images,
        copy_mode=args.copy_mode,
    )
