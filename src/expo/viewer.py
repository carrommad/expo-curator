from __future__ import annotations

import csv
import http.server
import json
import os
import shutil
import socketserver
import urllib.parse
from pathlib import Path

PORT = 8080
BASE_DIR = Path(__file__).resolve().parent.parent.parent
VIEWER_DIR = BASE_DIR / "viewer"
IMAGES_DIR = BASE_DIR / "images" / "processed"
CATALOG_PATH = BASE_DIR / "output" / "catalog.json"
SAVED_SETS_JSON_PATH = BASE_DIR / "output" / "saved_sets.json"
SAVED_SETS_CSV_PATH = BASE_DIR / "output" / "saved_sets.csv"
SAVED_CANVASES_JSON_PATH = BASE_DIR / "output" / "saved_canvases.json"
SAVED_CANVASES_CSV_PATH = BASE_DIR / "output" / "saved_canvases.csv"
SAVED_WALLS_JSON_PATH = BASE_DIR / "output" / "saved_exhibition_walls.json"
SAVED_WALLS_CSV_PATH = BASE_DIR / "output" / "saved_exhibition_walls.csv"
BOOKLET_METADATA_PATH = BASE_DIR / "output" / "booklet_content.json"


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
        super().__init__(*args, directory=str(VIEWER_DIR), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/catalog":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if CATALOG_PATH.exists():
                with open(CATALOG_PATH, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"[]")
            return

        if path == "/api/saved_sets":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if SAVED_SETS_JSON_PATH.exists():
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

        if path.startswith("/image/"):
            filename = urllib.parse.unquote(path[len("/image/"):])
            file_path = IMAGES_DIR / filename
            if file_path.exists() and file_path.is_file():
                self.send_response(200)
                self.send_header("Content-Type", "image/jpeg")
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                with open(file_path, "rb") as f:
                    self.wfile.write(f.read())
                return
            else:
                self.send_response(404)
                self.end_headers()
                return

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b"{}"

        if path == "/api/saved_sets":
            SAVED_SETS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
            with open(SAVED_SETS_JSON_PATH, "wb") as f:
                f.write(body)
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
            with open(SAVED_CANVASES_JSON_PATH, "wb") as f:
                f.write(body)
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

        if path == "/api/export_saved_canvases_folders":
            try:
                data = json.loads(body.decode("utf-8"))
                canvases_list = data.get("canvases", [])
                export_root = BASE_DIR / "output" / "saved_booklet_canvases"
                export_root.mkdir(parents=True, exist_ok=True)

                for idx, c in enumerate(canvases_list):
                    c_title = c.get("title") or f"Canvas_{(idx+1):02d}"
                    clean_folder = "".join(ch for ch in c_title if ch.isalnum() or ch in (" ", "_", "-")).strip()
                    c_dir = export_root / f"{(idx+1):02d}_{clean_folder}"
                    c_dir.mkdir(parents=True, exist_ok=True)

                    with open(c_dir / "canvas_manifest.json", "w", encoding="utf-8") as mf:
                        json.dump(c, mf, indent=2)

                    for p_idx, p_name in enumerate(c.get("images", [])):
                        src = IMAGES_DIR / p_name
                        if src.exists():
                            dst = c_dir / f"{(p_idx+1):02d}_{p_name}"
                            shutil.copy2(src, dst)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(b'{"status": "exported"}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        if path == "/api/export_saved_sets_folders":
            try:
                data = json.loads(body.decode("utf-8"))
                sets_list = data.get("sets", [])
                export_root = BASE_DIR / "output" / "saved_exhibition_sets"
                export_root.mkdir(parents=True, exist_ok=True)

                for item in sets_list:
                    folder_name = "".join(c for c in item.get("name", "set") if c.isalnum() or c in (" ", "_", "-")).strip()
                    set_dir = export_root / folder_name
                    set_dir.mkdir(parents=True, exist_ok=True)
                    for idx, img in enumerate(item.get("images", [])):
                        fname = img.get("file_name")
                        src = IMAGES_DIR / fname
                        if src.exists():
                            dst = set_dir / f"{(idx+1):02d}_{fname}"
                            shutil.copy2(src, dst)

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(b'{"status": "exported"}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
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
    with socketserver.TCPServer(("", port), handler) as httpd:
        print(f"Expo Studio Viewer running at http://localhost:{port}/")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Expo Viewer Server")
    parser.add_argument("--port", type=int, default=PORT, help="Port to listen on")
    args = parser.parse_args()
    run_server(args.port)
