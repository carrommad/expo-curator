from __future__ import annotations

import base64
import csv
import io
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import threading
import time
import urllib.parse
import webbrowser
from pathlib import Path

from expo.shared.paths import (
    BASE_DIR,
    BOOKLET_METADATA_PATH,
    BOOKLET_PDF_DIR,
    BOOKLETS_DIR,
    CANVASES_DIR,
    CATALOGS_DIR,
    COLOR_PRESETS_PATH,
    GALLERY_DIR,
    HIGH_RES_DIR,
    HISTORY_DIR,
    HISTORY_SETS_DIR,
    HISTORY_CANVASES_DIR,
    IMAGES_DIR,
    OUTPUT_DIR,
    SAVED_CANVASES_CSV_PATH,
    SAVED_CANVASES_JSON_PATH,
    SAVED_SETS_CSV_PATH,
    SAVED_SETS_JSON_PATH,
    SAVED_WALLS_CSV_PATH,
    SAVED_WALLS_JSON_PATH,
    SETS_DIR,
    THUMBNAILS_DIR,
    VIEWER_DIR,
    WALLS_DIR,
    ensure_app_directories,
    open_in_file_manager,
)

PORT = 8095
ensure_app_directories()

# Watchdog heartbeat timestamp (grace period 25s for initial browser startup)
_LAST_HEARTBEAT_TIME: float = time.time()
_HEARTBEAT_ACTIVE: bool = False


# In-memory cache for aggregated catalog to eliminate repetitive JSON disk reads
_CATALOG_CACHE: list[dict] | None = None
_CATALOG_MTIMES: dict[str, float] = {}


def load_aggregated_catalog(force_reload: bool = False) -> list[dict]:
    """Dynamically scan all JSON files in images/catalogs/ with mtime-aware in-memory caching."""
    global _CATALOG_CACHE, _CATALOG_MTIMES
    if not CATALOGS_DIR.exists():
        CATALOGS_DIR.mkdir(parents=True, exist_ok=True)

    catalog_files = sorted(list(CATALOGS_DIR.glob("*.json")))
    current_mtimes = {str(f): f.stat().st_mtime for f in catalog_files}

    if not force_reload and _CATALOG_CACHE is not None and current_mtimes == _CATALOG_MTIMES:
        return _CATALOG_CACHE

    merged: dict[str, dict] = {}
    for cat_file in catalog_files:
        try:
            with open(cat_file, "r", encoding="utf-8") as f:
                items = json.load(f)
                if isinstance(items, list):
                    for item in items:
                        fn = item.get("file_name")
                        if not fn:
                            continue
                        if fn in merged:
                            # Merge tags
                            existing_tags = set(merged[fn].get("tags", []))
                            new_tags = set(item.get("tags", []))
                            merged[fn]["tags"] = sorted(list(existing_tags.union(new_tags)))
                        else:
                            merged[fn] = item
        except Exception as e:
            print(f"Error loading catalog {cat_file.name}: {e}")

    final_list = list(merged.values())
    for idx, item in enumerate(final_list):
        item["book_sequence_index"] = idx + 1

    _CATALOG_CACHE = final_list
    _CATALOG_MTIMES = current_mtimes
    return final_list


THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)


_PATH_INDEX: dict[str, Path] = {}


def get_or_create_thumbnail(filename: str, rot: int = 0) -> Path | None:
    """Get existing fast web thumbnail or generate 600px optimized WebP/JPEG thumbnail on demand, optionally rotated."""
    rot = (int(rot) % 360) if rot else 0
    rot_suffix = f"_rot{rot}" if rot else ""
    thumb_path = THUMBNAILS_DIR / f"{Path(filename).stem}_thumb{rot_suffix}.jpg"
    if thumb_path.exists() and thumb_path.is_file() and thumb_path.stat().st_size > 0:
        return thumb_path

    # If rot != 0, first generate the base thumbnail and rotate it
    if rot != 0:
        base_thumb = get_or_create_thumbnail(filename, rot=0)
        if base_thumb and base_thumb.exists() and base_thumb.is_file():
            try:
                from PIL import Image
                with Image.open(base_thumb) as b_img:
                    rot_img = b_img.rotate(-rot, expand=True)
                    thumb_path.parent.mkdir(parents=True, exist_ok=True)
                    rot_img.save(thumb_path, "JPEG", quality=85, optimize=True)
                    return thumb_path
            except Exception as e:
                print(f"Error rotating thumbnail for {filename}: {e}")

    # Locate source full image
    original = find_original_image_path(filename)
    if not original or not original.exists():
        return None

    try:
        from PIL import Image, ImageOps

        # If image itself is a RAW file, decode thumbnail via rawpy
        if original.suffix.lower() in RAW_EXTENSIONS and HAS_RAW_ENGINE:
            import io
            import rawpy
            with rawpy.imread(str(original)) as raw:
                thumb_img = None
                try:
                    rt = raw.extract_thumb()
                    if rt.format == rawpy.ThumbFormat.JPEG:
                        thumb_img = Image.open(io.BytesIO(rt.data))
                    elif rt.format == rawpy.ThumbFormat.BITMAP:
                        thumb_img = Image.fromarray(rt.data)
                except Exception:
                    rgb = raw.postprocess(half_size=True, use_camera_wb=True)
                    thumb_img = Image.fromarray(rgb)

                if thumb_img:
                    thumb_img = ImageOps.exif_transpose(thumb_img).convert("RGB")
                    thumb_img.thumbnail((600, 600), Image.Resampling.LANCZOS)
                    if rot != 0:
                        thumb_img = thumb_img.rotate(-rot, expand=True)
                    thumb_path.parent.mkdir(parents=True, exist_ok=True)
                    thumb_img.save(thumb_path, "JPEG", quality=82, optimize=True)
                    return thumb_path

        with Image.open(original) as img:
            img = ImageOps.exif_transpose(img)
            img = img.convert("RGB")
            # Downsample to maximum 600px dimension preserving aspect ratio
            img.thumbnail((600, 600), Image.Resampling.LANCZOS)
            if rot != 0:
                img = img.rotate(-rot, expand=True)
            thumb_path.parent.mkdir(parents=True, exist_ok=True)
            img.save(thumb_path, "JPEG", quality=82, optimize=True)
            return thumb_path
    except Exception as e:
        print(f"Error generating thumbnail for {filename}: {e}")
        return original


def find_original_image_path(filename: str, catalog: list[dict] | None = None) -> Path | None:
    """Locate original full-resolution photo on disk with in-memory lookup cache."""
    global _PATH_INDEX
    if filename in _PATH_INDEX:
        p = _PATH_INDEX[filename]
        if p and p.exists():
            return p

    desktop_exhibition = Path.home() / "Desktop" / "exhibition_guru" / filename
    if desktop_exhibition.exists() and desktop_exhibition.is_file():
        _PATH_INDEX[filename] = desktop_exhibition
        return desktop_exhibition

    exhibition_path = BASE_DIR / "images" / "exhibition_guru" / filename
    if exhibition_path.exists() and exhibition_path.is_file():
        _PATH_INDEX[filename] = exhibition_path
        return exhibition_path

    processed_path = BASE_DIR / "images" / "processed" / filename
    if processed_path.exists() and processed_path.is_file():
        _PATH_INDEX[filename] = processed_path
        return processed_path

    if catalog is None:
        catalog = load_aggregated_catalog()
    for item in catalog:
        if item.get("file_name") == filename:
            fp = item.get("full_path")
            if fp and Path(fp).exists() and Path(fp).is_file():
                _PATH_INDEX[filename] = Path(fp)
                return Path(fp)

    # 2. Case-insensitive or stem fallback (e.g. looking for DSC03325.JPG when ingested as DSC03325.ARW)
    stem_target = Path(filename).stem.lower()
    for item in catalog:
        item_fn = item.get("file_name", "")
        if Path(item_fn).stem.lower() == stem_target:
            fp = item.get("full_path")
            if fp and Path(fp).exists() and Path(fp).is_file():
                _PATH_INDEX[filename] = Path(fp)
                return Path(fp)

    _PATH_INDEX[filename] = None
    return None


def find_image_path_on_disk(filename: str, catalog: list[dict] | None = None) -> Path | None:
    """Find image path for high-res rendering or export."""
    return find_original_image_path(filename, catalog)

RAW_EXTENSIONS = [".arw", ".cr2", ".cr3", ".nef", ".dng", ".raf", ".rw2", ".orf", ".pef", ".srw"]
_RAW_PATH_INDEX: dict[str, Path | None] = {}


def find_companion_raw_path(filename: str, catalog: list[dict] | None = None) -> Path | None:
    """Find companion RAW image file on disk matching base name."""
    global _RAW_PATH_INDEX
    if filename in _RAW_PATH_INDEX:
        p = _RAW_PATH_INDEX[filename]
        if p and p.exists():
            return p
        elif p is not None:
            _RAW_PATH_INDEX.pop(filename, None)

    if Path(filename).suffix.lower() in RAW_EXTENSIONS:
        orig = find_original_image_path(filename, catalog)
        if orig and orig.exists():
            _RAW_PATH_INDEX[filename] = orig
            return orig

    stem = Path(filename).stem

    # 1. Check parent folder of the original image
    orig_path = find_original_image_path(filename, catalog)
    if orig_path and orig_path.exists():
        parent_dir = orig_path.parent
        for ext in RAW_EXTENSIONS:
            cand = parent_dir / f"{stem}{ext}"
            if cand.exists() and cand.is_file():
                _RAW_PATH_INDEX[filename] = cand
                return cand
            cand_upper = parent_dir / f"{stem}{ext.upper()}"
            if cand_upper.exists() and cand_upper.is_file():
                _RAW_PATH_INDEX[filename] = cand_upper
                return cand_upper

    # 2. Check desktop exhibition, DCIM folders (including subfolders like 100MSDCF)
    search_dirs = [
        Path.home() / "Desktop" / "DCIM",
        Path.home() / "Desktop" / "exhibition_guru",
        GALLERY_DIR / "raw",
        GALLERY_DIR,
        BASE_DIR / "images" / "raw",
        BASE_DIR / "images",
    ]
    for sdir in search_dirs:
        if sdir.exists():
            for ext in RAW_EXTENSIONS:
                for cand in [sdir / f"{stem}{ext}", sdir / f"{stem}{ext.upper()}"]:
                    if cand.exists() and cand.is_file():
                        _RAW_PATH_INDEX[filename] = cand
                        return cand
            # Check immediate subfolders (e.g. DCIM/100MSDCF)
            try:
                for sub in sdir.iterdir():
                    if sub.is_dir() and not sub.name.startswith("."):
                        for ext in RAW_EXTENSIONS:
                            for cand in [sub / f"{stem}{ext}", sub / f"{stem}{ext.upper()}"]:
                                if cand.exists() and cand.is_file():
                                    _RAW_PATH_INDEX[filename] = cand
                                    return cand
            except Exception:
                pass

    _RAW_PATH_INDEX[filename] = None
    return None


try:
    import rawpy
    HAS_RAW_ENGINE = True
except ImportError:
    HAS_RAW_ENGINE = False


def develop_raw_image(
    raw_path: Path,
    half_size: bool = True,
    exp_shift: float = 0.0,
    highlight_mode: int = 0
) -> bytes:
    """Decode and demosaic RAW camera file into high quality JPEG bytes."""
    if not HAS_RAW_ENGINE:
        raise RuntimeError("rawpy library is not available in current environment.")

    from PIL import Image
    import io

    with rawpy.imread(str(raw_path)) as raw:
        # Highlight recovery mode: 0=clip, 1=unclip, 2=blend, 3-9=reconstruct
        # exp_shift: linear exposure multiplier 2^exp_shift
        exp_mult = 2.0 ** exp_shift if exp_shift != 0.0 else 1.0
        hl = highlight_mode if (0 <= highlight_mode <= 9) else 0

        rgb = raw.postprocess(
            half_size=half_size,
            use_camera_wb=True,
            exp_shift=exp_mult,
            highlight_mode=hl,
            output_color=rawpy.ColorSpace.sRGB,
            output_bps=8,
        )
        img = Image.fromarray(rgb)
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=96 if not half_size else 90, optimize=True)
        return buf.getvalue()


def sync_saved_walls_to_csv(walls_list: list[dict]) -> None:
    """Write saved exhibition wall layouts into a structured CSV file."""
    SAVED_WALLS_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "wall_id",
        "set_name",
        "bg_color",
        "wall_width_px",
        "wall_height_px",
        "photo_index",
        "file_name",
        "x",
        "y",
        "width",
        "height",
        "shape",
        "rotation",
        "crop_zoom",
        "crop_x",
        "crop_y",
        "color_config",
        "saved_at",
    ]
    with open(SAVED_WALLS_CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for w in walls_list:
            w_id = w.get("id", "")
            s_name = w.get("setName", "")
            bg = w.get("bgColor", "#E8E5DF")
            ww = w.get("wallWidth", 1600)
            wh = w.get("wallHeight", 900)
            s_time = w.get("saved_at", "")
            for p_idx, item in enumerate(w.get("items", [])):
                color_cfg = item.get("colorConfig")
                writer.writerow({
                    "wall_id": w_id,
                    "set_name": s_name,
                    "bg_color": bg,
                    "wall_width_px": ww,
                    "wall_height_px": wh,
                    "photo_index": p_idx + 1,
                    "file_name": item.get("file_name", ""),
                    "x": item.get("x", 0),
                    "y": item.get("y", 0),
                    "width": item.get("width", 320),
                    "height": item.get("height", 220),
                    "shape": item.get("shape", "rectangle"),
                    "rotation": item.get("rotation", 0),
                    "crop_zoom": item.get("cropZoom", 1.0),
                    "crop_x": item.get("cropX", 0),
                    "crop_y": item.get("cropY", 0),
                    "color_config": json.dumps(color_cfg) if color_cfg else "",
                    "saved_at": s_time,
                })


def sync_saved_sets_to_csv(sets_list: list[dict]) -> None:
    """Write saved sets into a structured CSV file."""
    SAVED_SETS_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "set_name",
        "strategy",
        "group_size",
        "image_position",
        "file_name",
        "color_bucket",
        "dominant_hue",
        "shape_category",
        "saved_at",
    ]
    with open(SAVED_SETS_CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for s in sets_list:
            s_name = s.get("name", "")
            strat = s.get("strategy", "")
            g_size = s.get("group_size", len(s.get("images", [])))
            s_time = s.get("saved_at", "")
            for idx, img in enumerate(s.get("images", [])):
                writer.writerow({
                    "set_name": s_name,
                    "strategy": strat,
                    "group_size": g_size,
                    "image_position": idx + 1,
                    "file_name": img.get("file_name", ""),
                    "color_bucket": img.get("color_bucket", ""),
                    "dominant_hue": img.get("dominant_hue", ""),
                    "shape_category": img.get("shape_category", ""),
                    "saved_at": s_time,
                })


def sync_saved_canvases_to_csv(canvases_list: list[dict]) -> None:
    """Write saved 2-page booklet canvases into a structured CSV file."""
    SAVED_CANVASES_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "canvas_id",
        "title",
        "page_numbers",
        "layout_mode",
        "shape_mask",
        "bg_color",
        "title_text",
        "desc_text",
        "image_files",
        "image_count",
        "saved_at",
    ]
    with open(SAVED_CANVASES_CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for c in canvases_list:
            imgs = c.get("images", [])
            writer.writerow({
                "canvas_id": c.get("id", ""),
                "title": c.get("title", ""),
                "page_numbers": f"{c.get('pageNumberLeft', '')}-{c.get('pageNumberRight', '')}",
                "layout_mode": c.get("layoutMode", ""),
                "shape_mask": c.get("shapeMask", ""),
                "bg_color": c.get("bgColor", ""),
                "title_text": c.get("titleText", ""),
                "desc_text": (c.get("descText") or "").replace("\n", " "),
                "image_files": ", ".join(imgs),
                "image_count": len(imgs),
                "saved_at": c.get("saved_at", ""),
            })


class ExpoViewerHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        # Update MIME map to explicitly serve .svg as image/svg+xml and .ico as image/x-icon
        self.extensions_map = http.server.SimpleHTTPRequestHandler.extensions_map.copy()
        self.extensions_map.update({
            ".svg": "image/svg+xml",
            ".ico": "image/x-icon",
            ".js": "application/javascript",
            ".css": "text/css",
            ".json": "application/json",
        })
        super().__init__(*args, directory=str(VIEWER_DIR), **kwargs)

    def log_message(self, format: str, *args: any) -> None:
        """Suppress stdout/stderr logging when running in GUI / noconsole mode."""
        pass


    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path


        if path == "/api/catalog":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            aggregated = load_aggregated_catalog()
            self.wfile.write(json.dumps(aggregated, ensure_ascii=False).encode("utf-8"))
            return

        if path == "/api/saved_sets":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if SAVED_SETS_JSON_PATH.exists():
                try:
                    with open(SAVED_SETS_JSON_PATH, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    if isinstance(data, list):
                        export_root = GALLERY_DIR / "exports" / "sets"
                        for s in data:
                            if isinstance(s, dict):
                                name = s.get("name", "set")
                                folder = "".join(c for c in name if c.isalnum() or c in (" ", "_", "-")).strip()
                                s_dir = export_root / folder
                                s["exported"] = bool(s_dir.exists() and any(s_dir.iterdir()))
                        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))
                        return
                except Exception as read_err:
                    print("Error checking saved_sets export status:", read_err)
                with open(SAVED_SETS_JSON_PATH, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"[]")
            return

        if path == "/api/saved_canvases":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if SAVED_CANVASES_JSON_PATH.exists():
                try:
                    with open(SAVED_CANVASES_JSON_PATH, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    if isinstance(data, list):
                        export_root = EXPORTS_CANVASES_DIR
                        for idx, c in enumerate(data):
                            if isinstance(c, dict):
                                title = c.get("title") or f"Canvas_{(idx+1):02d}"
                                clean = "".join(ch for ch in title if ch.isalnum() or ch in (" ", "_", "-")).strip()
                                c_dir = export_root / f"{(idx+1):02d}_{clean}"
                                c["exported"] = bool(c_dir.exists() and any(c_dir.iterdir()))
                        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))
                        return
                except Exception as read_err:
                    print("Error checking saved_canvases export status:", read_err)
                with open(SAVED_CANVASES_JSON_PATH, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"[]")
            return

        if path == "/api/saved_exhibition_walls":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if SAVED_WALLS_JSON_PATH.exists():
                with open(SAVED_WALLS_JSON_PATH, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"[]")
            return

        if path == "/api/booklet_content":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if BOOKLET_METADATA_PATH.exists():
                with open(BOOKLET_METADATA_PATH, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"{}")
            return

        if path == "/api/color_presets":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            legacy_preset = BASE_DIR / "images" / "presets" / "color_presets.json"
            target_preset = COLOR_PRESETS_PATH if COLOR_PRESETS_PATH.exists() else (legacy_preset if legacy_preset.exists() else None)
            if target_preset and target_preset.exists():
                with open(target_preset, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"{}")
            return

        if path.startswith("/api/raw_info/"):
            filename = urllib.parse.unquote(path[len("/api/raw_info/"):])
            raw_path = find_companion_raw_path(filename)
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if raw_path and raw_path.exists():
                res = {
                    "has_raw": True,
                    "raw_engine_available": HAS_RAW_ENGINE,
                    "raw_file_name": raw_path.name,
                    "raw_path": str(raw_path),
                    "size_mb": round(raw_path.stat().st_size / (1024 * 1024), 1)
                }
            else:
                res = {"has_raw": False, "raw_engine_available": HAS_RAW_ENGINE}
            self.wfile.write(json.dumps(res).encode("utf-8"))
            return

        if path.startswith("/api/raw_preview/"):
            filename = urllib.parse.unquote(path[len("/api/raw_preview/"):])
            raw_path = find_companion_raw_path(filename)
            if not raw_path or not raw_path.exists():
                self.send_response(404)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"status": "error", "message": "Companion RAW not found"}')
                return

            qs = urllib.parse.parse_qs(parsed.query)
            half = qs.get("half", ["1"])[0] != "0"
            exp = float(qs.get("exp", ["0.0"])[0])
            hl = int(qs.get("hl", ["0"])[0])
            rot = int(qs.get("rot", ["0"])[0]) % 360

            try:
                jpeg_bytes = develop_raw_image(raw_path, half_size=half, exp_shift=exp, highlight_mode=hl)
                if rot != 0:
                    from PIL import Image
                    import io
                    im = Image.open(io.BytesIO(jpeg_bytes)).rotate(-rot, expand=True)
                    out_buf = io.BytesIO()
                    im.save(out_buf, format="JPEG", quality=90)
                    jpeg_bytes = out_buf.getvalue()

                self.send_response(200)
                self.send_header("Content-Type", "image/jpeg")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(jpeg_bytes)
                return
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode("utf-8"))
                return

        if path.startswith("/image/"):
            filename = urllib.parse.unquote(path[len("/image/"):])
            # Check for ?original=1 query parameter if uncompressed full image is specifically requested
            qs = urllib.parse.parse_qs(parsed.query)
            rot = int(qs.get("rot", ["0"])[0]) % 360
            if qs.get("original", ["0"])[0] == "1":
                # Check companion RAW first if present
                raw_path = find_companion_raw_path(filename)
                if raw_path and raw_path.exists() and HAS_RAW_ENGINE:
                    try:
                        jpeg_bytes = develop_raw_image(raw_path, half_size=False)
                        if rot != 0:
                            from PIL import Image
                            import io
                            im = Image.open(io.BytesIO(jpeg_bytes)).rotate(-rot, expand=True)
                            out_buf = io.BytesIO()
                            im.save(out_buf, format="JPEG", quality=96)
                            jpeg_bytes = out_buf.getvalue()
                        self.send_response(200)
                        self.send_header("Content-Type", "image/jpeg")
                        self.send_header("Access-Control-Allow-Origin", "*")
                        self.end_headers()
                        self.wfile.write(jpeg_bytes)
                        return
                    except Exception as e:
                        print(f"Error developing companion RAW {filename}: {e}")

                file_path = find_original_image_path(filename)
                if file_path and file_path.suffix.lower() in RAW_EXTENSIONS and HAS_RAW_ENGINE:
                    try:
                        jpeg_bytes = develop_raw_image(file_path, half_size=False)
                        if rot != 0:
                            from PIL import Image
                            import io
                            im = Image.open(io.BytesIO(jpeg_bytes)).rotate(-rot, expand=True)
                            out_buf = io.BytesIO()
                            im.save(out_buf, format="JPEG", quality=96)
                            jpeg_bytes = out_buf.getvalue()
                        self.send_response(200)
                        self.send_header("Content-Type", "image/jpeg")
                        self.send_header("Access-Control-Allow-Origin", "*")
                        self.end_headers()
                        self.wfile.write(jpeg_bytes)
                        return
                    except Exception as e:
                        print(f"Error serving RAW original {filename}: {e}")

                if file_path and file_path.exists() and file_path.is_file() and rot != 0:
                    try:
                        from PIL import Image, ImageOps
                        import io
                        with Image.open(file_path) as im:
                            im = ImageOps.exif_transpose(im).rotate(-rot, expand=True)
                            out_buf = io.BytesIO()
                            im.save(out_buf, format="JPEG", quality=96)
                            self.send_response(200)
                            self.send_header("Content-Type", "image/jpeg")
                            self.send_header("Access-Control-Allow-Origin", "*")
                            self.end_headers()
                            self.wfile.write(out_buf.getvalue())
                            return
                    except Exception as e:
                        print(f"Error rotating original {filename}: {e}")
            else:
                file_path = get_or_create_thumbnail(filename, rot=rot)

            if file_path and file_path.exists() and file_path.is_file():
                self.send_response(200)
                ext = file_path.suffix.lower()
                mime = "image/jpeg"
                if ext == ".png":
                    mime = "image/png"
                elif ext == ".webp":
                    mime = "image/webp"
                self.send_header("Content-Type", mime)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Cache-Control", "public, max-age=31536000, immutable")
                self.end_headers()
                with open(file_path, "rb") as f:
                    self.wfile.write(f.read())
                return
            else:
                self.send_response(404)
                self.end_headers()
                return

        if path == "/api/heartbeat":
            global _LAST_HEARTBEAT_TIME, _HEARTBEAT_ACTIVE
            _LAST_HEARTBEAT_TIME = time.time()
            _HEARTBEAT_ACTIVE = True
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "alive"}')
            return

        if path.startswith("/download_pdf/"):
            pdf_name = urllib.parse.unquote(path[len("/download_pdf/"):])
            pdf_path = BOOKLET_PDF_DIR / pdf_name
            if pdf_path.exists() and pdf_path.is_file():
                self.send_response(200)
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Disposition", f'attachment; filename="{pdf_name}"')
                self.end_headers()
                with open(pdf_path, "rb") as f:
                    self.wfile.write(f.read())
                return
            else:
                self.send_response(404)
                self.end_headers()
                return

        # Direct explicit static asset serving for bundled PyInstaller frozen runtime
        clean_rel = path.lstrip("/")
        if not clean_rel:
            clean_rel = "index.html"
        static_file = (VIEWER_DIR / clean_rel).resolve()

        if static_file.exists() and static_file.is_file():
            try:
                with open(static_file, "rb") as sf:
                    content = sf.read()
                self.send_response(200)
                ext = static_file.suffix.lower()
                mime = "text/plain"
                if ext == ".html":
                    mime = "text/html; charset=utf-8"
                elif ext == ".css":
                    mime = "text/css; charset=utf-8"
                elif ext == ".js":
                    mime = "application/javascript; charset=utf-8"
                elif ext == ".json":
                    mime = "application/json; charset=utf-8"
                elif ext == ".svg":
                    mime = "image/svg+xml"
                elif ext == ".ico":
                    mime = "image/x-icon"
                elif ext == ".png":
                    mime = "image/png"
                elif ext in (".jpg", ".jpeg"):
                    mime = "image/jpeg"
                self.send_header("Content-Type", mime)
                self.send_header("Content-Length", str(len(content)))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(content)
                return
            except Exception as e:
                print(f"Error serving static file {static_file}: {e}")
                self.send_response(500)
                self.end_headers()
                return

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b"{}"

        if path == "/api/shutdown":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "shutting_down"}')

            def _delayed_exit():
                time.sleep(0.5)
                print("\nCurator Server gracefully stopped via user close action.")
                os._exit(0)

            threading.Thread(target=_delayed_exit, daemon=True).start()
            return

        if path == "/api/rate_picture":
            try:
                data = json.loads(body.decode("utf-8"))
                target_filename = data.get("file_name")
                rating = int(data.get("rating", 0))
                rating = max(0, min(3, rating))

                updated_count = 0
                if CATALOGS_DIR.exists():
                    for cat_file in CATALOGS_DIR.glob("*.json"):
                        try:
                            with open(cat_file, "r", encoding="utf-8") as cf:
                                items = json.load(cf)
                            if isinstance(items, list):
                                changed = False
                                for item in items:
                                    if item.get("file_name") == target_filename:
                                        item["rating"] = rating
                                        changed = True
                                        updated_count += 1
                                if changed:
                                    tmp_path = cat_file.with_suffix(".tmp")
                                    with open(tmp_path, "w", encoding="utf-8") as cf:
                                        json.dump(items, cf, indent=2, ensure_ascii=False)
                                    tmp_path.replace(cat_file)
                        except Exception as file_err:
                            print(f"Error updating rating in {cat_file.name}: {file_err}")

                # Update in-memory catalog cache as well
                global _CATALOG_CACHE
                if _CATALOG_CACHE is not None:
                    for item in _CATALOG_CACHE:
                        if item.get("file_name") == target_filename:
                            item["rating"] = rating

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({
                    "status": "ok",
                    "file_name": target_filename,
                    "rating": rating,
                    "catalogs_updated": updated_count
                }).encode("utf-8"))
                return
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode("utf-8"))
                return

        if path == "/api/saved_sets":
            SAVED_SETS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
            import datetime
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            hist_dir = HISTORY_SETS_DIR
            hist_dir.mkdir(parents=True, exist_ok=True)

            # Audit removals against current on-disk state
            try:
                old_sets = []
                if SAVED_SETS_JSON_PATH.exists():
                    with open(SAVED_SETS_JSON_PATH, "r", encoding="utf-8") as f_old:
                        old_sets = json.load(f_old)

                new_sets = json.loads(body.decode("utf-8"))
                new_ids = {s.get("id") for s in new_sets if isinstance(s, dict)}
                
                audit_file = HISTORY_DIR / "removals_audit.jsonl"
                for old_s in old_sets:
                    if isinstance(old_s, dict) and old_s.get("id") not in new_ids:
                        audit_entry = {
                            "timestamp": datetime.datetime.now().isoformat(),
                            "type": "SET_REMOVED",
                            "set_id": old_s.get("id"),
                            "name": old_s.get("name"),
                            "item": old_s
                        }
                        with open(audit_file, "a", encoding="utf-8") as af:
                            af.write(json.dumps(audit_entry, ensure_ascii=False) + "\n")
            except Exception as audit_err:
                print("Error recording set removal audit:", audit_err)

            # Write current state
            with open(SAVED_SETS_JSON_PATH, "wb") as f:
                f.write(body)

            # Auto-save timestamped historical backup snapshot
            try:
                with open(hist_dir / f"saved_sets_{ts}.json", "wb") as hf:
                    hf.write(body)
            except Exception as h_err:
                print("Error saving historical snapshot:", h_err)

            # Sync to CSV
            try:
                data = json.loads(body.decode("utf-8"))
                if isinstance(data, list):
                    sync_saved_sets_to_csv(data)
            except Exception as e:
                print("Error syncing saved_sets to CSV:", e)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "ok"}')
            return

        if path == "/api/saved_canvases":
            SAVED_CANVASES_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
            import datetime
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            hist_dir = HISTORY_CANVASES_DIR
            hist_dir.mkdir(parents=True, exist_ok=True)

            # Audit removals against current on-disk state
            try:
                old_canvases = []
                if SAVED_CANVASES_JSON_PATH.exists():
                    with open(SAVED_CANVASES_JSON_PATH, "r", encoding="utf-8") as f_old:
                        old_canvases = json.load(f_old)

                new_canvases = json.loads(body.decode("utf-8"))
                new_ids = {c.get("id") for c in new_canvases if isinstance(c, dict)}

                audit_file = HISTORY_DIR / "removals_audit.jsonl"
                for old_c in old_canvases:
                    if isinstance(old_c, dict) and old_c.get("id") not in new_ids:
                        audit_entry = {
                            "timestamp": datetime.datetime.now().isoformat(),
                            "type": "CANVAS_REMOVED",
                            "canvas_id": old_c.get("id"),
                            "title": old_c.get("title"),
                            "item": old_c
                        }
                        with open(audit_file, "a", encoding="utf-8") as af:
                            af.write(json.dumps(audit_entry, ensure_ascii=False) + "\n")
            except Exception as audit_err:
                print("Error recording canvas removal audit:", audit_err)

            # Write current state
            with open(SAVED_CANVASES_JSON_PATH, "wb") as f:
                f.write(body)

            # Auto-save timestamped historical backup snapshot
            try:
                with open(hist_dir / f"saved_canvases_{ts}.json", "wb") as hf:
                    hf.write(body)
            except Exception as h_err:
                print("Error saving historical canvas snapshot:", h_err)

            # Sync to CSV
            try:
                data = json.loads(body.decode("utf-8"))
                if isinstance(data, list):
                    sync_saved_canvases_to_csv(data)
            except Exception as e:
                print("Error syncing saved_canvases to CSV:", e)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "ok"}')
            return

        if path == "/api/saved_exhibition_walls":
            SAVED_WALLS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
            with open(SAVED_WALLS_JSON_PATH, "wb") as f:
                f.write(body)
            # Sync to CSV
            try:
                data = json.loads(body.decode("utf-8"))
                if isinstance(data, list):
                    sync_saved_walls_to_csv(data)
            except Exception as e:
                print("Error syncing saved_walls to CSV:", e)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "ok"}')
            return

        if path == "/api/save_pdf":
            try:
                data = json.loads(body.decode("utf-8"))
                filename = data.get("filename", "booklet.pdf")
                subfolder = data.get("subfolder", "booklet")  # "canvases" or "booklet"
                b64_content = data.get("content", "")
                if "," in b64_content:
                    b64_content = b64_content.split(",", 1)[1]
                pdf_bytes = base64.b64decode(b64_content)

                if subfolder == "canvases":
                    pdf_dir = GALLERY_DIR / "exports" / "canvases"
                else:
                    pdf_dir = GALLERY_DIR / "exports" / "booklet"
                pdf_dir.mkdir(parents=True, exist_ok=True)
                pdf_path = pdf_dir / filename

                with open(pdf_path, "wb") as f:
                    f.write(pdf_bytes)

                # Open destination folder in native File Explorer
                open_in_file_manager(pdf_dir)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"status": "saved", "path": str(pdf_path)}).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        if path == "/api/color_presets":
            COLOR_PRESETS_PATH.parent.mkdir(parents=True, exist_ok=True)
            with open(COLOR_PRESETS_PATH, "wb") as f:
                f.write(body)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "saved"}')
            return


        if path == "/api/export_saved_canvases_folders":
            try:
                data = json.loads(body.decode("utf-8"))
                canvases_list = data.get("canvases", [])
                export_root = EXPORTS_CANVASES_DIR
                export_root.mkdir(parents=True, exist_ok=True)

                for idx, c in enumerate(canvases_list):
                    c_title = c.get("title") or f"Canvas_{(idx+1):02d}"
                    clean_folder = "".join(ch for ch in c_title if ch.isalnum() or ch in (" ", "_", "-")).strip()
                    c_dir = export_root / f"{(idx+1):02d}_{clean_folder}"
                    c_dir.mkdir(parents=True, exist_ok=True)

                    with open(c_dir / "canvas_manifest.json", "w", encoding="utf-8") as mf:
                        json.dump(c, mf, indent=2)

                    for p_idx, p_name in enumerate(c.get("images", [])):
                        src = find_image_path_on_disk(p_name)
                        if src and src.exists():
                            dst = c_dir / f"{(p_idx+1):02d}_{p_name}"
                            shutil.copy2(src, dst)

                # Open folder in native file manager
                open_in_file_manager(export_root)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(b'{"status": "exported", "path": "gallery/exports/canvases"}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        if path == "/api/export_saved_sets_folders":
            try:
                data = json.loads(body.decode("utf-8"))
                sets_list = data.get("sets", [])
                export_root = GALLERY_DIR / "exports" / "sets"
                export_root.mkdir(parents=True, exist_ok=True)

                for item in sets_list:
                    folder_name = "".join(c for c in item.get("name", "set") if c.isalnum() or c in (" ", "_", "-")).strip()
                    set_dir = export_root / folder_name
                    set_dir.mkdir(parents=True, exist_ok=True)
                    for idx, img in enumerate(item.get("images", [])):
                        fname = img.get("file_name") if isinstance(img, dict) else img
                        src = find_image_path_on_disk(fname)
                        if src and src.exists():
                            dst = set_dir / f"{(idx+1):02d}_{fname}"
                            shutil.copy2(src, dst)

                # Open folder in native file manager
                open_in_file_manager(export_root)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(b'{"status": "exported", "path": "gallery/exports/sets"}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        if path == "/api/open_folder":
            try:
                data = json.loads(body.decode("utf-8"))
                ftype = data.get("type", "saved_sets")
                if ftype == "saved_canvases":
                    target_dir = CANVASES_DIR
                elif ftype == "saved_sets":
                    target_dir = SETS_DIR
                elif ftype == "saved_walls":
                    target_dir = WALLS_DIR
                elif ftype == "booklet":
                    target_dir = BOOKLET_PDF_DIR
                else:
                    target_dir = GALLERY_DIR

                target_dir.mkdir(parents=True, exist_ok=True)
                target_str = str(target_dir.resolve())
                
                open_in_file_manager(target_dir)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"status": "opened", "path": target_str}).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        if path == "/api/export_canvases_pdf":
            try:
                import concurrent.futures
                from PIL import Image, ImageDraw, ImageFont, ImageColor

                data = json.loads(body.decode("utf-8"))
                canvases = data.get("canvases", [])
                pdf_title = data.get("title", "booklet")
                safe_title = "".join(c for c in pdf_title if c.isalnum() or c in (" ", "_", "-")).strip() or "booklet"

                pdf_dir = BOOKLET_PDF_DIR
                pdf_dir.mkdir(parents=True, exist_ok=True)
                pdf_path = pdf_dir / f"{safe_title}.pdf"

                # Ultra-High Definition 4K Canvas Dimensions: 3840 x 2400 (Native Print Quality Spread)
                CANVAS_W, CANVAS_H = 3840, 2400

                def render_single_spread(c: dict) -> Image.Image:
                    bg_color_str = c.get("bgColor") or "#F4F1EA"
                    try:
                        bg_rgb = ImageColor.getrgb(bg_color_str)
                    except Exception:
                        bg_rgb = (244, 241, 234)

                    page = Image.new("RGB", (CANVAS_W, CANVAS_H), bg_rgb)
                    draw = ImageDraw.Draw(page)

                    # Center fold seam
                    draw.line([(CANVAS_W // 2, 0), (CANVAS_W // 2, CANVAS_H)], fill=(0, 0, 0, 30), width=2)

                    imgs = c.get("images", [])
                    layout = c.get("layoutMode", "hero-duo")

                    # Helper to composite a photo into a box
                    def place_photo(fname, box_x, box_y, box_w, box_h, f_data=None):
                        src = find_image_path_on_disk(fname)
                        if not src or not src.exists():
                            src = BASE_DIR / "images" / "thumbnails" / fname
                        if not src or not src.exists():
                            return

                        try:
                            # If RAW was selected for this photo, develop companion RAW
                            im = None
                            is_raw_req = False
                            if f_data:
                                cfg = f_data.get("colorConfig") or {}
                                is_raw_req = (cfg.get("sourceEngine") == "raw") or (f_data.get("sourceEngine") == "raw")

                            if is_raw_req and HAS_RAW_ENGINE:
                                raw_p = find_companion_raw_path(fname)
                                if raw_p and raw_p.exists():
                                    try:
                                        raw_bytes = develop_raw_image(raw_p, half_size=False)
                                        im = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
                                    except Exception as raw_err:
                                        print(f"RAW develop error for {fname}, falling back to JPEG: {raw_err}")

                            if im is None:
                                with Image.open(src) as orig_im:
                                    im = orig_im.convert("RGB")

                            if f_data and f_data.get("rotation"):
                                im = im.rotate(-f_data["rotation"], expand=True)

                                im_w, im_h = im.size
                                scale = max(box_w / im_w, box_h / im_h)
                                if f_data and f_data.get("scale"):
                                    scale *= max(1.0, float(f_data["scale"]))

                                nw, nh = int(im_w * scale), int(im_h * scale)
                                im_resized = im.resize((nw, nh), Image.Resampling.LANCZOS)

                                cx = (nw - box_w) // 2
                                cy = (nh - box_h) // 2
                                if f_data:
                                    cx -= int(f_data.get("x", 0) * (box_w / 400.0))
                                    cy -= int(f_data.get("y", 0) * (box_h / 250.0))
                                cx = max(0, min(nw - box_w, cx))
                                cy = max(0, min(nh - box_h, cy))

                                crop_box = (cx, cy, cx + box_w, cy + box_h)
                                cropped = im_resized.crop(crop_box)
                                page.paste(cropped, (box_x, box_y))
                        except Exception as p_err:
                            print(f"Error placing photo {fname}: {p_err}")

                    framing = c.get("framing", {})
                    scale_f = 3840.0 / 2400.0
                    if layout == "bleed-double" and len(imgs) > 0:
                        place_photo(imgs[0], 0, 0, CANVAS_W, CANVAS_H, framing.get("img_0"))
                    elif layout == "grid-four" and len(imgs) >= 4:
                        lw, lh = int(960 * scale_f), int(560 * scale_f)
                        gap = int(50 * scale_f)
                        off_x = int(120 * scale_f)
                        off_y = int(150 * scale_f)
                        place_photo(imgs[0], off_x, off_y, lw, lh, framing.get("img_0"))
                        place_photo(imgs[1], off_x, off_y + lh + gap, lw, lh, framing.get("img_1"))
                        place_photo(imgs[2], CANVAS_W // 2 + off_x, off_y, lw, lh, framing.get("img_2"))
                        place_photo(imgs[3], CANVAS_W // 2 + off_x, off_y + lh + gap, lw, lh, framing.get("img_3"))
                    else:
                        off_x = int(120 * scale_f)
                        if len(imgs) > 0:
                            place_photo(imgs[0], off_x, int(350 * scale_f), int(960 * scale_f), int(900 * scale_f), framing.get("img_0"))
                        if len(imgs) > 1:
                            place_photo(imgs[1], CANVAS_W // 2 + off_x, int(150 * scale_f), int(960 * scale_f), int(560 * scale_f), framing.get("img_1"))
                        if len(imgs) > 2:
                            place_photo(imgs[2], CANVAS_W // 2 + off_x, int(150 * scale_f) + int(560 * scale_f) + int(50 * scale_f), int(960 * scale_f), int(560 * scale_f), framing.get("img_2"))

                    return page

                # Parallel multi-threaded spread generation
                with concurrent.futures.ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 4)) as pool:
                    pages = list(pool.map(render_single_spread, canvases))

                if pages:
                    # Save multi-page high-resolution 300 DPI PDF
                    pages[0].save(
                        str(pdf_path),
                        "PDF",
                        resolution=300.0,
                        quality=100,
                        save_all=True,
                        append_images=pages[1:] if len(pages) > 1 else [],
                    )

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({
                    "status": "ok",
                    "pdf_url": f"/download_pdf/{urllib.parse.quote(safe_title)}.pdf",
                    "file_path": str(pdf_path)
                }).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "error": str(e)}).encode("utf-8"))
            return

        if path == "/api/booklet_content":
            BOOKLET_METADATA_PATH.parent.mkdir(parents=True, exist_ok=True)
            with open(BOOKLET_METADATA_PATH, "wb") as f:
                f.write(body)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b'{"status": "saved"}')
            return

        self.send_response(404)
        self.end_headers()


def run_server(port: int = PORT):
    # Initialize initial CSVs if JSON files already exist
    if SAVED_SETS_JSON_PATH.exists():
        try:
            with open(SAVED_SETS_JSON_PATH, "r", encoding="utf-8") as f:
                sync_saved_sets_to_csv(json.load(f))
        except Exception:
            pass
    if SAVED_CANVASES_JSON_PATH.exists():
        try:
            with open(SAVED_CANVASES_JSON_PATH, "r", encoding="utf-8") as f:
                sync_saved_canvases_to_csv(json.load(f))
        except Exception:
            pass
    if SAVED_WALLS_JSON_PATH.exists():
        try:
            with open(SAVED_WALLS_JSON_PATH, "r", encoding="utf-8") as f:
                sync_saved_walls_to_csv(json.load(f))
        except Exception:
            pass

    handler = ExpoViewerHandler
    class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
        daemon_threads = True
        allow_reuse_address = True

    # Try requested port or hunt next available ports if 8095 is stuck in TIME_WAIT
    actual_port = port
    httpd = None
    for p_candidate in range(port, port + 20):
        try:
            httpd = ThreadedTCPServer(("127.0.0.1", p_candidate), handler)
            actual_port = p_candidate
            break
        except OSError:
            continue

    if httpd is None:
        httpd = ThreadedTCPServer(("127.0.0.1", 0), handler)
        actual_port = httpd.server_address[1]

    with httpd:
        url = f"http://127.0.0.1:{actual_port}/"
        print(f"Expo Studio Viewer (Multi-Threaded) running at {url}")
        
        def _open_browser():
            time.sleep(0.5)
            try:
                webbrowser.open(url)
            except Exception as b_err:
                print("Webbrowser launch notice:", b_err)

        def _heartbeat_watchdog():
            global _LAST_HEARTBEAT_TIME, _HEARTBEAT_ACTIVE
            while True:
                time.sleep(5)
                # Only check for timeouts once a browser tab has connected and sent at least one heartbeat
                if _HEARTBEAT_ACTIVE and (time.time() - _LAST_HEARTBEAT_TIME > 60):
                    print("\nAll Curator browser tabs closed. Shutting down background server...")
                    os._exit(0)

        threading.Thread(target=_open_browser, daemon=True).start()
        threading.Thread(target=_heartbeat_watchdog, daemon=True).start()

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Expo Viewer Server")
    parser.add_argument("--port", type=int, default=PORT, help="Port to listen on")
    args = parser.parse_args()
    run_server(args.port)


if __name__ == "__main__":
    main()


