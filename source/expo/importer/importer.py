from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import ExifTags, Image, ImageOps

from expo.shared.color import extract_color_features
from expo.shared.paths import (
    BASE_DIR,
    CATALOGS_DIR,
    IMAGES_DIR,
    OUTPUT_DIR,
    THUMBNAILS_DIR,
    VIEWER_DIR,
    ensure_app_directories,
)
from expo.shared.shapes import extract_shape_features

try:
    import rawpy
    HAS_RAW_ENGINE = True
except ImportError:
    HAS_RAW_ENGINE = False

STANDARD_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
RAW_EXTENSIONS = {".arw", ".cr2", ".cr3", ".nef", ".dng", ".raf", ".rw2", ".orf", ".pef", ".srw"}
SUPPORTED_EXTENSIONS = STANDARD_IMAGE_EXTENSIONS | (RAW_EXTENSIONS if HAS_RAW_ENGINE else set())
ensure_app_directories()


def is_raw_file(file_path: Path | str) -> bool:
    return Path(file_path).suffix.lower() in RAW_EXTENSIONS


def extract_raw_metadata_and_thumb(file_path: Path, max_dim: int = 500) -> tuple[dict[str, Any], Image.Image | None]:
    """Extract camera metadata and lightweight PIL Image thumbnail directly from RAW camera file."""
    info: dict[str, Any] = {
        "camera_make": None,
        "camera_model": None,
        "camera_tag": "digital",
        "f_number": None,
        "focal_length": None,
        "iso": None,
        "exposure_time": None,
        "date_taken": None,
        "time_taken": None,
        "hour_taken": None,
        "year_month": None,
    }
    thumb_img: Image.Image | None = None
    if not HAS_RAW_ENGINE:
        return info, thumb_img

    import io

    try:
        with rawpy.imread(str(file_path)) as raw:
            # 1. Lens and exposure metadata
            other = getattr(raw, "other", None)
            if other:
                if getattr(other, "aperture", None):
                    try:
                        info["f_number"] = round(float(other.aperture), 1)
                    except Exception:
                        pass
                if getattr(other, "focal_length", None):
                    try:
                        info["focal_length"] = round(float(other.focal_length), 1)
                    except Exception:
                        pass
                if getattr(other, "iso_speed", None):
                    try:
                        info["iso"] = int(round(float(other.iso_speed)))
                    except Exception:
                        pass
                if getattr(other, "shutter_speed", None):
                    try:
                        ss = float(other.shutter_speed)
                        info["exposure_time"] = f"1/{int(round(1 / ss))}" if (0 < ss < 0.5) else str(round(ss, 2))
                    except Exception:
                        pass
                if getattr(other, "timestamp", None):
                    try:
                        ts = other.timestamp
                        if hasattr(ts, "strftime"):
                            info["date_taken"] = ts.strftime("%Y-%m-%d")
                            info["time_taken"] = ts.strftime("%H:%M:%S")
                            info["hour_taken"] = ts.hour
                            info["year_month"] = ts.strftime("%Y-%m")
                    except Exception:
                        pass

            lens = getattr(raw, "lens", None)
            if lens and getattr(lens, "model", None):
                info["lens_model"] = str(lens.model).strip()

            # 2. Extract embedded thumbnail (sub-millisecond instant extraction)
            try:
                raw_thumb = raw.extract_thumb()
                if raw_thumb.format == rawpy.ThumbFormat.JPEG:
                    thumb_img = Image.open(io.BytesIO(raw_thumb.data))
                elif raw_thumb.format == rawpy.ThumbFormat.BITMAP:
                    thumb_img = Image.fromarray(raw_thumb.data)
            except Exception:
                # Fast fallback to half-size demosaic
                rgb = raw.postprocess(half_size=True, use_camera_wb=True)
                thumb_img = Image.fromarray(rgb)

            if thumb_img:
                thumb_img = ImageOps.exif_transpose(thumb_img)
                thumb_img = thumb_img.convert("RGB")
                exif = thumb_img.getexif() if hasattr(thumb_img, "getexif") else None
                if exif:
                    make_raw = str(exif.get(271) or "").strip()
                    model_raw = str(exif.get(272) or "").strip()
                    if make_raw or model_raw:
                        info["camera_make"] = make_raw or None
                        info["camera_model"] = model_raw or None
                        combined_cam = f"{make_raw} {model_raw}".lower()
                        for brand in ("sony", "canon", "nikon", "fujifilm", "panasonic", "leica", "olympus"):
                            if brand in combined_cam:
                                info["camera_tag"] = brand
                                break

                thumb_img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    except Exception as exc:
        print(f"Warning: RAW extraction failed for {file_path.name}: {exc}")

    return info, thumb_img




def extract_exif_metadata(file_path: Path) -> dict[str, Any]:
    """Extract camera EXIF shot configuration, hardware, and temporal metadata."""
    info: dict[str, Any] = {
        "camera_make": None,
        "camera_model": None,
        "camera_tag": "analog",
        "f_number": None,
        "focal_length": None,
        "iso": None,
        "exposure_time": None,
        "date_taken": None,
        "time_taken": None,
        "hour_taken": None,
        "year_month": None,
    }
    try:
        img = Image.open(file_path)
        exif = img.getexif()
        if not exif:
            return info

        # Camera Make (271) & Model (272)
        make_raw = str(exif.get(271) or "").strip()
        model_raw = str(exif.get(272) or "").strip()
        if make_raw or model_raw:
            info["camera_make"] = make_raw or None
            info["camera_model"] = model_raw or None
            combined_cam = f"{make_raw} {model_raw}".lower()
            if "sony" in combined_cam:
                info["camera_tag"] = "sony"
            elif "panasonic" in combined_cam:
                info["camera_tag"] = "panasonic"
            elif "canon" in combined_cam:
                info["camera_tag"] = "canon"
            elif "nikon" in combined_cam:
                info["camera_tag"] = "nikon"
            elif "fuji" in combined_cam:
                info["camera_tag"] = "fujifilm"
            elif "leica" in combined_cam:
                info["camera_tag"] = "leica"
            elif "olympus" in combined_cam:
                info["camera_tag"] = "olympus"
            elif "apple" in combined_cam or "iphone" in combined_cam:
                info["camera_tag"] = "apple"
            elif "google" in combined_cam or "pixel" in combined_cam:
                info["camera_tag"] = "pixel"
            else:
                info["camera_tag"] = re.sub(r"[^\w]+", "_", make_raw.lower()).strip("_") or "digital"

        ifd = exif.get_ifd(ExifTags.IFD.Exif)

        # Aperture / FNumber (33437)
        fn = ifd.get(33437) or exif.get(33437)
        if fn is not None:
            try:
                info["f_number"] = round(float(fn), 1)
            except Exception:
                pass

        # Focal Length (37386)
        fl = ifd.get(37386) or exif.get(37386)
        if fl is not None:
            try:
                info["focal_length"] = round(float(fl), 1)
            except Exception:
                pass

        # ISO (34855)
        iso = ifd.get(34855) or exif.get(34855)
        if iso is not None:
            try:
                info["iso"] = int(iso)
            except Exception:
                pass

        # Shutter / Exposure Time (33434)
        et = ifd.get(33434) or exif.get(33434)
        if et is not None:
            try:
                et_val = float(et)
                info["exposure_time"] = f"1/{int(round(1 / et_val))}" if (0 < et_val < 0.5) else str(round(et_val, 2))
            except Exception:
                pass

        # Date & Time (36867 / 306)
        dt = ifd.get(36867) or exif.get(306)
        if dt:
            dt_str = str(dt).strip()
            parts = dt_str.split(" ")
            if len(parts) == 2:
                d_part = parts[0].replace(":", "-")
                t_part = parts[1]
                info["date_taken"] = d_part
                info["time_taken"] = t_part
                try:
                    info["hour_taken"] = int(t_part.split(":")[0])
                except Exception:
                    pass
                ym_parts = d_part.split("-")
                if len(ym_parts) >= 2:
                    info["year_month"] = f"{ym_parts[0]}-{ym_parts[1]}"
    except Exception:
        pass
    return info


# Connectors / stop words in Spanish & English that must not be word1 or word2
CONNECTORS = {
    "y", "e", "o", "u", "de", "del", "la", "las", "el", "los", "un", "una", "unos", "unas",
    "en", "a", "al", "con", "por", "para", "sin", "sobre", "tras",
    "and", "or", "of", "in", "at", "on", "to", "for", "with", "by", "the", "an",
}

# Generic photo noise words
NOISE_WORDS = {
    "dcim", "raw", "jpg", "jpeg", "png", "webp", "selection", "selected", "photos", "pictures",
    "batch", "camera", "camara", "trip", "album", "export", "final", "edit", "edits",
    "fotos", "videos", "video",
}


def strip_accents(s: str) -> str:
    """Normalize and strip accent marks from string."""
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def condensate_folder_name(name: str) -> str:
    """Condensate folder name into strict 'year_word1_word2' format.
    
    word2 is optional and neither word1 nor word2 can be a connector or noise word.
    Example:
      '2017-07 y 08 Interrail' -> '2017_interrail'
      '2017-10 Colonia-Münster' -> '2017_colonia_munster'
      '2014-03 Alcazaba de Sevilla' -> '2014_alcazaba_sevilla'
      '2024-01 Backup Fotos Móvil' -> '2024_01_backup_movil'
    """
    clean = name.strip()

    # 1. Extract 4-digit year
    year_match = re.search(r"\b(19\d\d|20\d\d)\b", clean)
    year = year_match.group(1) if year_match else None

    # Check for month prefix right after or before year (e.g. '2024-01' or '2024_12')
    month_match = re.search(r"\b(?:19\d\d|20\d\d)[-_](0[1-9]|1[0-2])\b", clean)
    month = month_match.group(1) if month_match else None

    # 2. Normalize and strip accents
    norm = strip_accents(clean.lower())

    # 3. Strip leading date prefixes (e.g., '2017-07 y 08', '2017-10', '2015-2016', '2024-01', '2017')
    stripped = re.sub(r"^\d{4}(?:[-_]\d{2,4})?(?:\s+[yeo]\s+\d{2,4})?[-_\s]*", " ", norm)
    stripped = re.sub(r"\b\d{4}\b", " ", stripped)

    # 4. Extract alphanumeric tokens
    tokens = re.findall(r"[a-z0-9]+", stripped)

    # 5. Filter out connectors, noise words, and pure numbers
    meaningful = [
        t for t in tokens
        if t not in CONNECTORS and t not in NOISE_WORDS and not t.isdigit()
    ]

    selected_words = meaningful[:2]

    parts: list[str] = []
    if year:
        parts.append(year)
        # If words include generic 'backup' with a known month, include month for disambiguation
        if month and any(w in ("backup", "movil") for w in selected_words):
            parts.append(month)

    parts.extend(selected_words)

    return "_".join(parts) if parts else (year or "album")


def classify_shape_sublabel(aspect_ratio: float) -> str:
    """Classify shape into: vertical, square, horizontal, panoramic."""
    if aspect_ratio < 0.88:
        return "vertical"
    elif aspect_ratio <= 1.15:
        return "square"
    elif aspect_ratio < 1.85:
        return "horizontal"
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
    # Architecture has strong structural straight orthogonal lines (facades, buildings, windows)
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 60, 160)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=85, minLineLength=50, maxLineGap=8)
    
    num_lines = len(lines) if lines is not None else 0
    ortho_lines = 0
    if lines is not None:
        for l in lines:
            x1, y1, x2, y2 = l.flatten()
            angle = float(np.abs(np.arctan2(y2 - y1, x2 - x1) * 180.0 / np.pi))
            if angle < 12 or angle > 168 or (78 < angle < 102):
                ortho_lines += 1

    # Strict Architecture: high orthogonal line count with substantial edge structure
    if ortho_lines >= 30 and edge_density > 0.03:
        tags.append("architecture")
        tags.append("urban")
    elif ortho_lines >= 18 and num_lines >= 28:
        tags.append("urban")
    elif num_lines >= 40 and edge_density > 0.04:
        tags.append("urban")

    # Nature: dominant green/earth tones with organic texture
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    green_mask = cv2.inRange(hsv, (30, 25, 20), (90, 255, 255))
    green_ratio = float(np.count_nonzero(green_mask)) / float(img_bgr.shape[0] * img_bgr.shape[1])
    if green_ratio > 0.15:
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
    """Generate lightweight fast thumbnail (~50KB) locally with proper EXIF auto-orientation (supporting RAW and standard images)."""
    try:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        if is_raw_file(src_path):
            _, img = extract_raw_metadata_and_thumb(src_path, max_dim=max_dim)
            if img is None:
                return False
            # Save RAW thumbnail as JPEG/WebP
            ext = dest_path.suffix.lower()
            if ext in (".jpg", ".jpeg"):
                img.save(dest_path, "JPEG", quality=85, optimize=True)
            elif ext == ".png":
                img.save(dest_path, "PNG", optimize=True)
            elif ext == ".webp":
                img.save(dest_path, "WEBP", quality=85)
            else:
                img.save(dest_path, "JPEG", quality=85, optimize=True)
            return True
        else:
            with Image.open(src_path) as img:
                img = ImageOps.exif_transpose(img)
                img = img.convert("RGB")
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                ext = dest_path.suffix.lower()
                if ext in (".jpg", ".jpeg"):
                    img.save(dest_path, "JPEG", quality=85, optimize=True)
                elif ext == ".png":
                    img.save(dest_path, "PNG", optimize=True)
                elif ext == ".webp":
                    img.save(dest_path, "WEBP", quality=85)
                else:
                    img.save(dest_path)
            return True
    except Exception as e:
        print(f"Warning: Failed to thumbnail {src_path.name}: {e}")
        return False


def pick_folder_gui() -> Path | None:
    """Prompt user with an info dialog and open Native Windows Folder Browser."""
    try:
        import tkinter as tk
        from tkinter import filedialog, messagebox

        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        root.update_idletasks()
        root.update()

        icon_p = VIEWER_DIR / "importer.ico"
        if icon_p.exists():
            try:
                root.iconbitmap(str(icon_p))
            except Exception:
                pass

        # Inform user before file dialog
        messagebox.showinfo(
            "Expo Curator - Photo Importer",
            "Please choose the folder or external drive containing your photos to import.",
            parent=root,
        )

        root.update_idletasks()
        root.update()
        selected = filedialog.askdirectory(
            title="Expo Curator - Select Photo Folder or External Drive",
            parent=root,
            mustexist=True,
        )
        root.update_idletasks()
        root.destroy()

        if selected:
            p = Path(selected)
            if p.exists():
                return p
    except Exception as e:
        print(f"File dialog error: {e}")
    return None





def process_single_image_worker(task: dict[str, Any]) -> dict[str, Any] | None:
    """Worker function executed in parallel across ProcessPoolExecutor workers."""
    img_file_str = task["file_path"]
    main_label = task["main_label"]
    label_key = task["label_key"]
    thumbnails_dir_str = task["thumbnails_dir"]

    img_file = Path(img_file_str)
    thumbnails_dir = Path(thumbnails_dir_str)
    fname = img_file.name

    try:
        # 1. Create lightweight local thumbnail
        thumb_path = thumbnails_dir / fname
        if not thumb_path.exists():
            ok = create_thumbnail(img_file, thumb_path)
            if not ok:
                return None

        # Read thumbnail for fast sub-feature extraction
        thumb_bgr = cv2.imread(str(thumb_path))
        if thumb_bgr is None:
            return None

        h, w = thumb_bgr.shape[:2]
        aspect_ratio = round(float(w) / float(h), 4)

        # 1. Shape sub-label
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
            aspect_ratio=aspect_ratio,
        )

        # 5. Camera & temporal EXIF metadata
        raw_companion_name = task.get("raw_companion")
        if is_raw_file(img_file):
            exif_meta, _ = extract_raw_metadata_and_thumb(img_file)
            cam_tag = exif_meta.get("camera_tag") or "digital"
            is_raw_asset = True
        else:
            exif_meta = extract_exif_metadata(img_file)
            cam_tag = exif_meta.get("camera_tag") or "analog"
            is_raw_asset = False

        # Assemble tag set
        tags_set = set([main_label, label_key, shape_sublabel, c_feats["color_bucket"], cam_tag])
        if is_raw_asset or raw_companion_name:
            tags_set.add("raw")
        tags_set.update(scene_tags)
        all_tags = sorted(list(tags_set))

        # Output catalog entry
        return {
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
            "camera_make": exif_meta.get("camera_make"),
            "camera_model": exif_meta.get("camera_model"),
            "camera_tag": cam_tag,
            "f_number": exif_meta.get("f_number"),
            "focal_length": exif_meta.get("focal_length"),
            "iso": exif_meta.get("iso"),
            "exposure_time": exif_meta.get("exposure_time"),
            "date_taken": exif_meta.get("date_taken"),
            "time_taken": exif_meta.get("time_taken"),
            "hour_taken": exif_meta.get("hour_taken"),
            "year_month": exif_meta.get("year_month"),
            "full_path": str(img_file),
            "thumbnail_path": f"thumbnails/{fname}",
            "tags": all_tags,
            "is_raw": is_raw_asset,
            "raw_companion": raw_companion_name or (fname if is_raw_asset else None),
        }
    except Exception as err:
        print(f"Error processing {fname}: {err}")
        return None


def run_import_cli():
    import concurrent.futures
    import os
    import time

    print("=" * 65)
    print("      EXPO CURATOR - EXTERNAL DRIVE IN-PLACE IMPORTER      ")
    print("=" * 65)
    num_cores = os.cpu_count() or 4
    print(f"Parallel Multi-Core Ingestion Engine ({num_cores} CPU Cores Active)")
    print("References photos in-place (no 200GB copy). Generates fast local")
    print("thumbnails and extracts sub-labels (shape, colors, scene/objects).")
    print("-" * 65)

    drive_path = pick_folder_gui()
    if not drive_path or not drive_path.exists():
        return

    # Find subdirectories or direct images
    subdirs = [d for d in drive_path.iterdir() if d.is_dir() and not d.name.startswith(("$", "."))]
    
    batches_to_import: list[tuple[Path, str]] = []

    if subdirs:
        for sd in subdirs:
            # Check if directory has images
            img_count = sum(1 for f in sd.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS)
            if img_count == 0:
                continue

            suggested = condensate_folder_name(sd.name)
            batches_to_import.append((sd, suggested))
    else:
        # Direct images in folder
        img_count = sum(1 for f in drive_path.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS)
        if img_count > 0:
            suggested = condensate_folder_name(drive_path.name)
            batches_to_import.append((drive_path, suggested))

    if not batches_to_import:
        try:
            import tkinter as tk
            from tkinter import messagebox
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            messagebox.showwarning(
                "Expo Curator - Photo Importer",
                f"No supported images (.jpg, .png, .webp, .tiff) were found in:\n{drive_path}",
                parent=root,
            )
            root.destroy()
        except Exception:
            pass
        return

    thumbnails_dir = THUMBNAILS_DIR
    catalogs_dir = CATALOGS_DIR

    total_added = 0
    t_start_all = time.perf_counter()

    # Native Visual Progress Window
    import tkinter as tk
    from tkinter import ttk, messagebox

    class ImportProgressDialog:
        def __init__(self, total_images: int):
            self.root = tk.Tk()
            self.root.title("Expo Curator - Ingesting Photos")
            self.root.geometry("460x220")
            self.root.resizable(False, False)
            self.root.attributes("-topmost", True)
            self.root.configure(bg="#0F172A")

            icon_p = VIEWER_DIR / "importer.ico"
            if icon_p.exists():
                try:
                    self.root.iconbitmap(str(icon_p))
                except Exception:
                    pass

            # Center window on screen
            self.root.update_idletasks()
            w, h = 460, 220
            sw = self.root.winfo_screenwidth()
            sh = self.root.winfo_screenheight()
            self.root.geometry(f"{w}x{h}+{(sw-w)//2}+{(sh-h)//2}")

            # Title label
            self.lbl_title = tk.Label(
                self.root,
                text="Ingesting External Photos",
                font=("Segoe UI", 13, "bold"),
                bg="#0F172A",
                fg="#F8FAFC",
            )
            self.lbl_title.pack(anchor="w", padx=24, pady=(18, 4))

            # Current Album / Status label
            self.lbl_status = tk.Label(
                self.root,
                text="Starting ingestion engine...",
                font=("Segoe UI", 9),
                bg="#0F172A",
                fg="#38BDF8",
            )
            self.lbl_status.pack(anchor="w", padx=24, pady=(0, 10))

            # Progress Bar
            style = ttk.Style(self.root)
            style.theme_use("clam")
            style.configure(
                "Custom.Horizontal.TProgressbar",
                troughcolor="#1E293B",
                background="#0284C7",
                bordercolor="#334155",
                lightcolor="#38BDF8",
                darkcolor="#0284C7",
            )
            self.progress = ttk.Progressbar(
                self.root,
                style="Custom.Horizontal.TProgressbar",
                orient="horizontal",
                mode="determinate",
                maximum=max(1, total_images),
            )
            self.progress.pack(fill="x", padx=24, pady=(0, 10))

            # Detail file name label
            self.lbl_file = tk.Label(
                self.root,
                text="",
                font=("Consolas", 8),
                bg="#0F172A",
                fg="#94A3B8",
                anchor="w",
            )
            self.lbl_file.pack(fill="x", padx=24, pady=(0, 2))

            # Stats / Speed label
            self.lbl_stats = tk.Label(
                self.root,
                text="0% • 0 / 0 photos",
                font=("Segoe UI", 9, "bold"),
                bg="#0F172A",
                fg="#E2E8F0",
            )
            self.lbl_stats.pack(anchor="w", padx=24, pady=(0, 12))

            self.root.update()

        def update_progress(self, current: int, total: int, album: str, fname: str, rate: float):
            pct = int((current / max(1, total)) * 100)
            self.lbl_status.config(text=f"Album: {album}")
            self.lbl_file.config(text=f"File: {fname}")
            self.lbl_stats.config(text=f"{pct}% • {current} / {total} photos ({rate:.1f} photos/sec)")
            self.progress["value"] = current
            self.root.update()

        def close(self):
            try:
                self.root.destroy()
            except Exception:
                pass

    # Load existing album catalogs to allow resume and metadata preservation
    catalogs_by_label: dict[str, dict[str, dict]] = {}
    for folder_path, main_label in batches_to_import:
        label_key = re.sub(r"[^\w]+", "_", main_label.lower()).strip("_") or "imported_album"
        label_cat_path = catalogs_dir / f"{label_key}.json"
        if label_cat_path.exists():
            try:
                with open(label_cat_path, "r", encoding="utf-8") as f:
                    catalogs_by_label[label_key] = {item["file_name"]: item for item in json.load(f)}
            except Exception:
                catalogs_by_label[label_key] = {}
        else:
            catalogs_by_label[label_key] = {}

    # Count total images and separate already-processed vs pending tasks
    all_tasks = []
    skipped_count = 0
    for folder_path, main_label in batches_to_import:
        label_key = re.sub(r"[^\w]+", "_", main_label.lower()).strip("_") or "imported_album"
        existing_album_dict = catalogs_by_label.get(label_key, {})
        
        # Group files in directory by lower-case stem to pair RAW + JPEG
        stem_groups: dict[str, list[Path]] = {}
        for f in folder_path.iterdir():
            if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS:
                stem_groups.setdefault(f.stem.lower(), []).append(f)

        for stem_key, file_list in stem_groups.items():
            # Check if there is a standard image (e.g. JPG, PNG, WEBP)
            std_images = [f for f in file_list if f.suffix.lower() in STANDARD_IMAGE_EXTENSIONS]
            raw_images = [f for f in file_list if f.suffix.lower() in RAW_EXTENSIONS]

            if std_images:
                # Prioritize standard image (JPG/PNG) for fast EXIF extraction & thumbnails
                chosen_file = std_images[0]
                companion_raw = raw_images[0].name if raw_images else None
            elif raw_images:
                # RAW-only file (no companion JPEG): ingest RAW directly
                chosen_file = raw_images[0]
                companion_raw = chosen_file.name
            else:
                continue

            fname = chosen_file.name
            thumb_path = thumbnails_dir / fname
            # Resume check: already present in catalog with existing thumbnail
            if fname in existing_album_dict and thumb_path.exists():
                skipped_count += 1
                continue

            all_tasks.append({
                "file_path": str(chosen_file),
                "main_label": main_label,
                "label_key": label_key,
                "thumbnails_dir": str(thumbnails_dir),
                "folder_path": folder_path,
                "raw_companion": companion_raw,
            })


    total_images_in_batches = skipped_count + len(all_tasks)
    if total_images_in_batches == 0:
        try:
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            messagebox.showwarning(
                "Expo Curator - Photo Importer",
                f"No supported images (.jpg, .png, .webp, .tiff) were found in:\n{drive_path}",
                parent=root,
            )
            root.destroy()
        except Exception:
            pass
        return

    def _flush_catalogs_to_disk():
        """Helper to periodically serialize and atomically flush catalogs to disk."""
        def _json_serialize_fallback(obj):
            if isinstance(obj, np.bool_):
                return bool(obj)
            if isinstance(obj, (np.floating, np.integer)):
                return obj.item()
            if isinstance(obj, np.ndarray):
                return obj.tolist()
            return str(obj)

        for l_key, l_dict in catalogs_by_label.items():
            l_cat_path = catalogs_dir / f"{l_key}.json"
            final_list = list(l_dict.values())
            for idx, item in enumerate(final_list):
                item["book_sequence_index"] = idx + 1
            
            # Atomic write via temp file
            temp_path = catalogs_dir / f"{l_key}.json.tmp"
            try:
                with open(temp_path, "w", encoding="utf-8") as f:
                    json.dump(final_list, f, indent=2, ensure_ascii=False, default=_json_serialize_fallback)
                temp_path.replace(l_cat_path)
            except Exception as e:
                print(f"Warning: Failed to flush catalog {l_key}: {e}")

    # If all items already ingested, notify and exit cleanly
    if not all_tasks:
        _flush_catalogs_to_disk()
        try:
            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            messagebox.showinfo(
                "Expo Curator - Photo Importer",
                f"All {skipped_count} photos across {len(batches_to_import)} album(s) are already fully imported and up to date!\n\nYou can launch Curator.exe.",
                parent=root,
            )
            root.destroy()
        except Exception:
            pass
        return

    progress_dialog = ImportProgressDialog(len(all_tasks))
    total_added = 0
    t_start_all = time.perf_counter()
    completed_count = 0
    last_checkpoint_count = 0

    # Optimal concurrency for external drives: balanced between CPU thumbnailing & USB I/O bus
    cpu_n = os.cpu_count() or 4
    worker_count = min(8, max(2, cpu_n))

    with concurrent.futures.ThreadPoolExecutor(max_workers=worker_count) as executor:
        future_to_task = {executor.submit(process_single_image_worker, task): task for task in all_tasks}
        for future in concurrent.futures.as_completed(future_to_task):
            task = future_to_task[future]
            completed_count += 1
            try:
                result = future.result()
                if result:
                    l_key = task["label_key"]
                    # Preserve existing rating if re-processed
                    old_item = catalogs_by_label[l_key].get(result["file_name"])
                    if old_item and "star_rating" in old_item:
                        result["star_rating"] = old_item["star_rating"]
                    catalogs_by_label[l_key][result["file_name"]] = result
                    total_added += 1
            except Exception as e:
                print("Worker error:", e)

            # Periodic checkpoint flushing every 250 processed images
            if completed_count - last_checkpoint_count >= 250:
                _flush_catalogs_to_disk()
                last_checkpoint_count = completed_count

            elapsed = time.perf_counter() - t_start_all
            curr_rate = completed_count / elapsed if elapsed > 0 else 0
            fname = Path(task["file_path"]).name
            progress_dialog.update_progress(completed_count, len(all_tasks), task["main_label"], fname, curr_rate)

    # Final checkpoint save of all updated catalogs
    _flush_catalogs_to_disk()

    progress_dialog.close()
    total_time = time.perf_counter() - t_start_all

    try:
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        summary_msg = (
            f"Successfully imported {total_added} new photo(s) across {len(batches_to_import)} album(s) in {total_time:.1f}s!\n"
        )
        if skipped_count > 0:
            summary_msg += f"({skipped_count} existing photos were verified and skipped).\n\n"
        else:
            summary_msg += "\n"
        summary_msg += "Thumbnails and metadata catalogs have been safely saved.\nYou can now launch Curator.exe."

        messagebox.showinfo(
            "Expo Curator - Import Complete",
            summary_msg,
            parent=root,
        )
        root.destroy()
    except Exception:
        pass



if __name__ == "__main__":
    run_import_cli()

