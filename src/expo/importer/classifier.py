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
from expo.shared.shapes import extract_shape_features
from expo.importer.importer import classify_shape_sublabel, classify_scene_heuristics

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}


def run_catalog_classification(target_label: str | None = None) -> None:
    print("=" * 65)
    print("        EXPO CURATOR - CATALOG SUB-LABEL CLASSIFIER         ")
    print("=" * 65)
    print("Extracting sub-labels across catalog:")
    print("  • Shape: vertical, portrait, square, landscape, panoramic")
    print("  • Color: hue sectors, monochrome, brightness")
    print("  • Scene: people, urban, architecture, nature, lowlight, abstract")
    print("-" * 65)

    catalog_json_path = BASE_DIR / "images" / "full_catalog.json"
    if not catalog_json_path.exists():
        catalog_json_path = BASE_DIR / "output" / "catalog.json"
    catalog_csv_path = BASE_DIR / "images" / "full_catalog.csv"
    catalogs_dir = BASE_DIR / "images" / "catalogs"
    catalogs_dir.mkdir(parents=True, exist_ok=True)
    processed_dir = BASE_DIR / "images" / "exhibition_guru"
    if not processed_dir.exists():
        processed_dir = BASE_DIR / "images" / "processed"
    thumbnails_dir = BASE_DIR / "images" / "thumbnails"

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

    processed_count = 0
    for item in tqdm(to_process, desc="Sub-classifying"):
        fname = item["file_name"]
        
        # Locate image file
        img_path = None
        if (processed_dir / fname).exists():
            img_path = processed_dir / fname
        elif (thumbnails_dir / fname).exists():
            img_path = thumbnails_dir / fname
        elif "full_path" in item and Path(item["full_path"]).exists():
            img_path = Path(item["full_path"])

        if not img_path:
            continue

        # Fast read with OpenCV
        data = np.fromfile(str(img_path), dtype=np.uint8)
        img_bgr = cv2.imdecode(data, cv2.IMREAD_COLOR)
        if img_bgr is None:
            continue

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

        # Update catalog record
        item["orientation"] = shape_sublabel
        item["shape_sublabel"] = shape_sublabel
        item["color_bucket"] = c_feats["color_bucket"]
        item["dominant_hue"] = c_feats["dominant_hue"]
        item["dominant_saturation"] = round(c_feats["dominant_saturation"], 4)
        item["dominant_value"] = round(c_feats["dominant_value"], 4)
        item["mean_hue"] = round(c_feats["mean_hue"], 2)
        item["mean_saturation"] = round(c_feats["mean_saturation"], 3)
        item["mean_brightness"] = round(c_feats["mean_brightness"], 3)
        item["dominant_rgb"] = [round(float(v), 1) for v in c_feats["dominant_rgb"]]
        item["is_monochrome"] = c_feats["is_monochrome"]
        item["color_sort_key"] = round(c_feats["color_sort_key"], 2)
        item["edge_density"] = round(s_feats["edge_density"], 4)
        item["num_contours"] = s_feats["num_contours"]
        item["num_significant_contours"] = s_feats["num_significant_contours"]
        item["circularity"] = round(s_feats["circularity"], 4)
        item["solidity"] = round(s_feats["solidity"], 4)
        item["shape_complexity"] = round(s_feats["shape_complexity"], 2)
        item["shape_category"] = s_feats["shape_category"]
        item["scene_tags"] = scene_tags
        item["sub_labels"] = sub_labels
        item["tags"] = all_tags

        processed_count += 1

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

    print("\n" + "=" * 65)
    print(f"SUCCESS: Sub-classification complete for {processed_count} photos!")
    print(f"Updated images/full_catalog.json, full_catalog.csv, and images/catalogs/exhibition_guru.json")
    print("=" * 65)


def main():
    parser = argparse.ArgumentParser(description="Sub-classify photos in the catalog")
    parser.add_argument("--label", type=str, default=None, help="Target specific main label (optional)")
    args = parser.parse_args()
    run_catalog_classification(args.label)


if __name__ == "__main__":
    main()
