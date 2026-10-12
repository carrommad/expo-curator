from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from tqdm import tqdm

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent.parent.parent
sys.path.insert(0, str(SCRIPT_DIR.parent.parent))

from expo.shared.color import extract_color_features
from expo.shared.paths import CATALOGS_DIR, THUMBNAILS_DIR
from expo.shared.shapes import extract_shape_features
from expo.importer.importer import classify_shape_sublabel, classify_scene_heuristics

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}


def classify_single_image_worker(task: dict[str, Any]) -> dict[str, Any] | None:
    """Worker function executed in parallel for catalog sub-classification."""
    item = task["item"]
    processed_dir_str = task["processed_dir"]
    thumbnails_dir_str = task["thumbnails_dir"]

    fname = item["file_name"]
    processed_dir = Path(processed_dir_str)
    thumbnails_dir = Path(thumbnails_dir_str)

    # Locate image file
    img_path = None
    if (processed_dir / fname).exists():
        img_path = processed_dir / fname
    elif (thumbnails_dir / fname).exists():
        img_path = thumbnails_dir / fname
    elif "full_path" in item and Path(item["full_path"]).exists():
        img_path = Path(item["full_path"])

    if not img_path:
        return None

    try:
        # Fast read with OpenCV
        data = np.fromfile(str(img_path), dtype=np.uint8)
        img_bgr = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if img_bgr is None:
            return None

        h, w = img_bgr.shape[:2]
        aspect_ratio = round(float(w) / float(h), 4)

        # 1. Shape sub-label
        shape_sublabel = classify_shape_sublabel(aspect_ratio)

        # 2. Color features
        c_feats = extract_color_features(img_bgr, n_clusters=5)

        # 3. Shape complexity features
        s_feats = extract_shape_features(img_bgr)

        # 4. Scene heuristics
        scene_tags = classify_scene_heuristics(
            img_bgr,
            mean_val=c_feats["mean_brightness"],
            mean_sat=c_feats["mean_saturation"],
            edge_density=s_feats["edge_density"],
            aspect_ratio=aspect_ratio,
        )

        # Build sub_labels structure
        sub_labels = {
            "shape": shape_sublabel,
            "color": c_feats["color_bucket"],
            "scenes": scene_tags,
        }

        # Combine all tags (preserve main labels like exhibition_guru, fidel, etc.)
        current_tags = set(item.get("tags", []))
        current_tags.add(shape_sublabel)
        current_tags.add(c_feats["color_bucket"])
        current_tags.update(scene_tags)
        all_tags = sorted(list(current_tags))

        # Copy item and update fields
        updated_item = dict(item)
        updated_item["orientation"] = shape_sublabel
        updated_item["shape_sublabel"] = shape_sublabel
        updated_item["color_bucket"] = c_feats["color_bucket"]
        updated_item["dominant_hue"] = c_feats["dominant_hue"]
        updated_item["dominant_saturation"] = round(c_feats["dominant_saturation"], 4)
        updated_item["dominant_value"] = round(c_feats["dominant_value"], 4)
        updated_item["mean_hue"] = round(c_feats["mean_hue"], 2)
        updated_item["mean_saturation"] = round(c_feats["mean_saturation"], 3)
        updated_item["mean_brightness"] = round(c_feats["mean_brightness"], 3)
        updated_item["dominant_rgb"] = [round(float(v), 1) for v in c_feats["dominant_rgb"]]
        updated_item["is_monochrome"] = c_feats["is_monochrome"]
        updated_item["color_sort_key"] = round(c_feats["color_sort_key"], 2)
        updated_item["edge_density"] = round(s_feats["edge_density"], 4)
        updated_item["num_contours"] = s_feats["num_contours"]
        updated_item["num_significant_contours"] = s_feats["num_significant_contours"]
        updated_item["circularity"] = round(s_feats["circularity"], 4)
        updated_item["solidity"] = round(s_feats["solidity"], 4)
        updated_item["shape_complexity"] = round(s_feats["shape_complexity"], 2)
        updated_item["shape_category"] = s_feats["shape_category"]
        updated_item["scene_tags"] = scene_tags
        updated_item["sub_labels"] = sub_labels
        updated_item["tags"] = all_tags
        return updated_item
    except Exception as e:
        print(f"Error classifying {fname}: {e}")
        return None


def run_catalog_classification(target_label: str | None = None) -> None:
    import concurrent.futures
    import os
    import time

    num_cores = os.cpu_count() or 4
    print("=" * 65)
    print("        EXPO CURATOR - CATALOG SUB-LABEL CLASSIFIER         ")
    print("=" * 65)
    print(f"Parallel Multi-Core Engine ({num_cores} CPU Cores Active)")
    print("Extracting sub-labels across catalog:")
    print("  • Shape: vertical, portrait, square, landscape, panoramic")
    print("  • Color: hue sectors, monochrome, brightness")
    print("  • Scene: people, urban, architecture, nature, lowlight, abstract")
    print("-" * 65)

    catalog_json_path = BASE_DIR / "images" / "full_catalog.json"
    if not catalog_json_path.exists():
        catalog_json_path = BASE_DIR / "output" / "catalog.json"
    catalog_csv_path = BASE_DIR / "images" / "full_catalog.csv"
    catalogs_dir = CATALOGS_DIR
    catalogs_dir.mkdir(parents=True, exist_ok=True)
    processed_dir = BASE_DIR / "gallery" / "exhibition_guru"
    if not processed_dir.exists():
        processed_dir = BASE_DIR / "images" / "exhibition_guru"
    thumbnails_dir = THUMBNAILS_DIR

    if not catalog_json_path.exists():
        print(f"Error: Catalog not found at {catalog_json_path}")
        return

    with open(catalog_json_path, "r", encoding="utf-8") as f:
        catalog: list[dict] = json.load(f)

    # Collect known main labels from catalog
    all_labels = set()
    for item in catalog:
        for t in item.get("tags", []):
            if t not in {"vertical", "portrait", "square", "landscape", "panoramic",
                         "red", "orange", "yellow", "green", "blue", "purple", "monochrome",
                         "people", "urban", "architecture", "nature", "lowlight", "abstract"}:
                all_labels.add(t)

    # Interactive prompt if target_label not specified via CLI
    if target_label is None:
        print("\nChoose classification scope:")
        print("  [1] Only unclassified / new photos (Incremental - fast)")
        print("  [2] Specific label / collection")
        print("  [3] Re-classify entire catalog (Force re-scan)")
        choice = input("\nSelect option [1]: ").strip()

        if choice == "2":
            label_list = sorted(list(all_labels))
            print("\nAvailable labels:")
            for idx, lb in enumerate(label_list):
                count = sum(1 for item in catalog if lb in item.get("tags", []))
                print(f"  [{idx + 1}] {lb} ({count} photos)")
            sel = input("\nEnter label name or number: ").strip()
            if sel.isdigit() and 1 <= int(sel) <= len(label_list):
                target_label = label_list[int(sel) - 1]
            elif sel:
                target_label = sel
        elif choice == "3":
            target_label = "ALL_FORCE"
        else:
            target_label = "INCREMENTAL"

    if target_label == "INCREMENTAL":
        to_process = [item for item in catalog if "sub_labels" not in item]
        print(f"\nProcessing {len(to_process)} unclassified photo(s)...")
    elif target_label == "ALL_FORCE":
        to_process = catalog
        print(f"\nForce re-classifying all {len(to_process)} photo(s)...")
    else:
        to_process = [item for item in catalog if target_label in item.get("tags", [])]
        print(f"\nFiltering to label [{target_label}]: {len(to_process)} photo(s)...")

    if not to_process:
        print("All photos are already classified! Nothing to do.")
        return

    tasks = [
        {
            "item": it,
            "processed_dir": str(processed_dir),
            "thumbnails_dir": str(thumbnails_dir),
        }
        for it in to_process
    ]

    t0 = time.perf_counter()
    processed_map: dict[str, dict] = {}
    completed = 0
    chunk_size = max(1, len(tasks) // (num_cores * 4))

    with concurrent.futures.ProcessPoolExecutor(max_workers=num_cores) as executor:
        for res in executor.map(classify_single_image_worker, tasks, chunksize=chunk_size):
            completed += 1
            if res:
                processed_map[res["file_name"]] = res

            if completed % 25 == 0 or completed == len(tasks):
                elapsed = time.perf_counter() - t0
                rate = completed / elapsed if elapsed > 0 else 0
                remaining = (len(tasks) - completed) / rate if rate > 0 else 0
                print(f"  [{completed}/{len(tasks)}] {rate:.1f} photos/sec | ETA: {remaining:.1f}s", end="\r")

    print()

    # Merge updated records back into full catalog
    for i, it in enumerate(catalog):
        fn = it["file_name"]
        if fn in processed_map:
            catalog[i] = processed_map[fn]

    # Save full catalog
    with open(catalog_json_path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=2, ensure_ascii=False)

    # Sync exhibition_guru album catalog
    guru_catalog = [item for item in catalog if "exhibition_guru" in item.get("tags", [])]
    guru_cat_path = catalogs_dir / "exhibition_guru.json"
    with open(guru_cat_path, "w", encoding="utf-8") as f:
        json.dump(guru_catalog, f, indent=2, ensure_ascii=False)

    # Sync to CSV
    if catalog:
        with open(catalog_csv_path, "w", newline="", encoding="utf-8") as f:
            fieldnames = [k for k in catalog[0].keys()]
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            for row in catalog:
                writer.writerow(row)

    total_time = time.perf_counter() - t0
    avg_rate = completed / total_time if total_time > 0 else 0
    print("\n" + "=" * 65)
    print(f"SUCCESS: Parallel sub-classification complete for {completed} photos in {total_time:.1f}s ({avg_rate:.1f} img/s)!")
    print(f"Updated images/full_catalog.json, full_catalog.csv, and images/catalogs/exhibition_guru.json")
    print("=" * 65)


def main():
    parser = argparse.ArgumentParser(description="Sub-classify photos in the catalog")
    parser.add_argument("--label", type=str, default=None, help="Target specific main label (optional)")
    args = parser.parse_args()
    run_catalog_classification(args.label)


if __name__ == "__main__":
    main()
