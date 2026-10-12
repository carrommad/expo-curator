# Expo Curator & Exhibition Studio

An image curation, automated sub-classification, booklet design, and exhibition wall studio.

---

## 🚀 Quickstart

### 🪟 Windows Users
- **Standalone `.exe` (No Python needed)**: 
  - Double-click [`executables/windows/Curator.exe`](file:///c:/Users/cromero/Desktop/expo/executables/windows/Curator.exe) or [`executables/windows/Importer.exe`](file:///c:/Users/cromero/Desktop/expo/executables/windows/Importer.exe) (also copied to project root).
  - Fully self-contained single-file binaries with embedded Python runtime. Perfect for friends who don't have Python installed.
- **Direct Source `.bat` (No Compilation Required)**:
  - Double-click [`executables/windows/Curator.bat`](file:///c:/Users/cromero/Desktop/expo/executables/windows/Curator.bat) or [`executables/windows/Importer.bat`](file:///c:/Users/cromero/Desktop/expo/executables/windows/Importer.bat).
  - Runs directly against the live Python source code without needing to build or recompile. Any edits to `source/` or `source/viewer/` take effect immediately on next run or page refresh.

### 🐧 Linux (Ubuntu / Debian) Users
1. **Install Prerequisites**:
   ```bash
   sudo apt update && sudo apt install -y python3 python3-pip python3-venv python3-tk
   ```
2. **Setup Virtualenv & Dependencies**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -e .
   ```
3. **Launch Apps**:
   - **Curator Studio**: `./executables/linux/Curator.sh` (or `python3 -m expo.curator_app --port 8095`)
   - **Photo Importer**: `./executables/linux/Importer.sh` (or `python3 -m expo.importer`)

---

## ⚡ Non-Obvious Workflows & Important Concepts

### 1. External Drive In-Place Importing (JPEG, PNG & RAW)
If you have tens or hundreds of gigabytes of photos on an external SSD or SD card:
- **Do NOT copy them into the repository.**
- On Windows: Double-click [`Importer.exe`](file:///c:/Users/cromero/Desktop/expo/Importer.exe) (or [`executables/windows/Importer.bat`](file:///c:/Users/cromero/Desktop/expo/executables/windows/Importer.bat)).
- On Linux: Run `./executables/linux/Importer.sh` or `python3 -m expo.importer`.

![Photo Importer Ingestion Engine](documentation/screenshots/importer_progress_window.png)

- **Comprehensive Image & RAW Support**:
  - **Standard JPEG / PNG Collections**: If your library consists entirely of standard `.JPG`, `.JPEG`, or `.PNG` images (digital compact cameras, smartphones, exported edits, or film scans), the importer directly extracts EXIF telemetry, computes color histograms and shape complexity, and indexes them in sub-milliseconds without requiring any RAW handling.
  - **Smart RAW + JPEG Pairs**: When shooting in RAW+JPEG, the importer pairs `DSC001.JPG` with companion `DSC001.ARW` (or `.CR2`, `.NEF`, `.DNG`). It parses the fast JPEG for immediate indexing, records the RAW companion path in the catalog, and activates the live RAW develop engine inside Curator.
  - **RAW-Only Shooting**: When shooting exclusively in camera RAW without companion JPEGs, the built-in RAW engine extracts embedded camera preview streams in sub-milliseconds without requiring heavy CPU-intensive demosaicing.
- **What happens behind the scenes:**
  1. **Folder Condensation**: Automatically cleans folder names (e.g. `2024-07-Rome_Street_RAW` $\to$ `rome_street`).
  2. **In-Place Reference**: Full raw/JPEG originals stay untouched on the drive.
  3. **Lightweight Thumbnails**: Generates ~500px images (~50 KB each) into hidden `gallery/.thumbnails/`.
  4. **Sub-Label Extraction**:
     - **Shape**: `vertical`, `portrait`, `square`, `landscape`, `panoramic`.
     - **Color**: Dominant hue sector, saturation, and brightness tier.
     - **Scene & Objects**: `people`, `urban`, `architecture`, `nature`, `lowlight`, `abstract`.
     - **Hardware EXIF**: Camera make/model, focal length, aperture, shutter speed, ISO, and shooting timestamp.

---

### 2. Studio Interface & Visual Showcase

#### 🏛️ Generated Photo Sets (`🏛️ Photo Sets`)
Dynamic compositional groupings (3-photo or 5-photo triptychs and sequences) with instant reordering, single-photo swapping, rotation, and slot-level criteria filtering.

- **Large Mode (Spread Focus)**:
  ![Photo Sets Large Mode](documentation/screenshots/photo_sets_large_mode.png)
- **List Mode (Dense Catalog Overview)**:
  ![Photo Sets List Mode](documentation/screenshots/photo_sets_list_mode.png)

#### ⭐ Saved Photo Sets (`⭐ Saved Photo Sets`)
Curated set collections with custom editorial naming, drag-and-drop reordering, direct exhibition wall launch, duplication, and high-res folder exports.

- **Large Mode (Set Spread Preview)**:
  ![Saved Sets Large Mode](documentation/screenshots/saved_sets_large_mode.png)
- **List Mode (Rapid Sequence Management)**:
  ![Saved Sets List Mode](documentation/screenshots/saved_sets_list_mode.png)

#### 📖 2-Page Canvas Booklet Spreads (`📖 Booklet & Canvases`)
Interactive dual-page editorial layouts locked to fixed aspect ratios (16:7 editorial spread, A4 landscape/portrait, square). Features drag-and-drop canvas reordering, drag-to-crop boundary clamping, and instant 300 DPI booklet PDF export.

- **Canvas Studio Editor**:
  ![Canvas Booklet Editor](documentation/screenshots/booklet_canvas_editor.png)

##### 📚 Diverse Booklet Editorial Layouts
- **1-Photo Full-Bleed Double Page (`bleed-single`)**:
  ![Full-Bleed Double Page Spread](documentation/screenshots/booklet_layout_bleed_single.png)
- **2-Photo Solitary Page Duo (`diptych-split-pages`)**:
  ![Solitary Page Duo Spread](documentation/screenshots/booklet_layout_diptych_split.png)
- **3-Photo Classic 3-Column Triptych (`triptych-classic`)**:
  ![Classic 3-Column Triptych Spread](documentation/screenshots/booklet_layout_triptych_classic.png)

#### 📑 Saved Canvases Stream (`📑 Saved Canvases`)
Overview of all formatted dual-page spreads with drag-and-drop booklet reordering, custom editorial titling, and multi-format booklet exports.

- **Large Mode (Spread Preview)**:
  ![Saved Canvases Large Mode](documentation/screenshots/saved_canvases_large_mode.png)
- **List Mode (Pagination Order)**:
  ![Saved Canvases List Mode](documentation/screenshots/saved_canvases_list_mode.png)

#### 📊 Visual Corpus Analytics (`📊 Image Analytics`)
Live telemetry dashboard across the aggregated collection with 12 interactive Chart.js visualizations (symmetric 4×3 grid in List view), including camera hardware breakdowns (grouping analog/vintage film), ISO sensitivity tiers, color harmony, and capture timelines.

- **List Mode (Symmetric 4×3 Telemetry Grid with 12 Charts)**:
  ![Visual Corpus Analytics List View](documentation/screenshots/analytics_overview.png)
- **Large Mode (Detailed View)**:
  ![Visual Corpus Analytics Large View](documentation/screenshots/analytics_large_mode.png)

#### 🖼️ Photo Gallery & Catalog Inspector (`🖼️ Photo Gallery`)
High-performance visual browser across the entire catalog with dynamic sorting (Book Sequence, Rating, Hue, Complexity, Brightness) and multi-attribute facet filtering.

- **Large Mode (Visual Grid)**:
  ![Photo Gallery Large Mode](documentation/screenshots/gallery_large_mode.png)
- **List Mode (Dense Contact Sheet)**:
  ![Photo Gallery List Mode](documentation/screenshots/gallery_list_mode.png)

#### 🎨 Color Curves & Luma Histogram Studio
Fine-tune tone curves across master Luma and RGB channels with smooth spline editing, 4-in-1 real-time histogram, and custom curve presets.

![Color Curves Studio](documentation/screenshots/color_curves_studio.png)

#### 🏛️ Exhibition Wall Studio (Move vs. Crop Panning)
Freeform spatial curatorial wall to preview prints in physical exhibition space with real-world metric dimensions (e.g. 20×20 cm, 30×20 cm, 40×30 cm up to 90×30 cm panoramic), frame snapping, and drag-to-crop matting.
- **✥ Move Mode (Default / Hold `Ctrl`)**: Drag picture frames freely across the wall; snap coordinates and resize frames via corner handles.
- **✂ Crop / Pan Mode**: Click and drag *inside* a framed picture to pan the image within the matting window with boundary clamping.

![Exhibition Wall Studio Fullscreen](documentation/screenshots/exhibition_wall_studio.png)

#### ⭐ Curatorial 3-Star Rating System & JPEG/RAW Metadata Inspector
Rate images 1, 2, or 3 stars directly from cards, photo sets, or the detail modal. Inspect detailed EXIF telemetry, camera medium, shot configuration, color category, shape complexity, and RAW/companion asset status.

![JPEG RAW Detail Inspector and Star Rating](documentation/screenshots/raw_jpeg_detail_inspection.png)

---

### 3. Drag-and-Drop Reordering (Sets & Canvases)
- **Photo Sets (`🏛️ Photo Sets`)**: Reorder generated sets on the fly by clicking and dragging the `⠿` drag handle on any set card.
- **Saved Sets (`⭐ Saved Photo Sets`)**: Dragging cards updates your sequence and automatically persists the new ordering to [`gallery/sets/saved_sets.json`](file:///c:/Users/cromero/Desktop/expo/gallery/sets/saved_sets.json).
- **Saved Canvases (`📑 Saved Canvases`)**: Reorder book spreads with instant JSON synchronization for consistent booklet pagination.

---

### 4. Real-Time RGB Curves & Custom Presets
Inside the Color Curves studio (`🎨 Color / Curves`):
- **Live 4-in-1 Histogram**: Shows master Luma + RGB channel distributions. The curve updates smoothly in real time as spline anchor points or sliders move.
- **Gaussian Smoothing**: Eliminates comb/sawtooth bin teeth artifacts.
- **Custom Presets**:
  - Saved looks are stored in [`gallery/color_presets.json`](file:///c:/Users/cromero/Desktop/expo/gallery/color_presets.json).
  - Select your desired preset from the `Preset:` dropdown and click `▶ Apply`.
  - Click `💾 Save Preset` to capture your current curves and sliders to disk under a custom name.
  - Click `↩️ Reset Auto` to return curves and sliders to neutral original.

---

### 5. 3-Star Picture Rating System
- **Direct Card Rating**: Rate any image 1, 2, or 3 stars directly from the badge row in Photo Sets, Photo Gallery, or the Photo Detail Inspector.
- **Toggle Behavior**: Clicking the active star unrates the image back to 0.
- **In-Place Catalog Persistence**: Ratings are saved directly in `gallery/catalogs/*.json` via atomic updates and synced to in-memory cache.
- **Filtering & Sorting**: Filter gallery by rating (All, 3 Stars, 2+ Stars, 1+ Stars, Unrated) and sort by Rating (Highest ★ First).

---

## 🚀 Running the Studio Locally

### Start Web Curator Server:
```powershell
.venv\Scripts\python -m expo.curator.viewer --port 8085
```
Open **`http://localhost:8085/`** in your browser.

---

## 💾 Standalone Portable Executables (USB Drive Ready)

Expo Curator and Importer can be distributed as self-contained Windows `.exe` files that run from a USB drive on any 64-bit Windows PC without requiring Python or dependencies.

### 🌟 Automatic Directory Bootstrapping
When `Curator.exe` or `Importer.exe` is run for the first time on a fresh USB drive or folder, it automatically bootstraps all required folder structures beside itself:
- `images/catalogs/` (metadata catalogs)
- `images/thumbnails/` (high-performance web thumbnails)
- `output/` (`saved_sets`, `saved_canvases`, `saved_walls`, `booklets`, `high_res`)

### 📦 Distribution Options

| Mode | Format | Description | Build Command |
| :--- | :--- | :--- | :--- |
| **Single-File (`--onefile`)** | `Curator.exe`<br>`Importer.exe` | 1 monolithic file per app. Self-extracts dynamically to `%TEMP%` and runs with zero prerequisites. | `python executables/build_executables.py --mode onefile` |
| **Portable Directory (`--onedir`)** | `executables/windows/bundle/` | Pre-unpacked directory bundle. Launches instantly with zero decompression latency on USB drives. | `python executables/build_executables.py --mode onedir` |

### 🛠️ Building the Executables
To compile or re-build standalone executables:
```powershell
# 1. Build monolithic single-file executables (default: Curator.exe & Importer.exe)
python executables/build_executables.py

# 2. Build unpacked portable USB directory bundles (--mode onedir)
python executables/build_executables.py --mode onedir

# 3. Build BOTH single-file and directory bundles simultaneously
python executables/build_executables.py --mode both

# 4. Build a specific application only
python executables/build_executables.py --app curator
python executables/build_executables.py --app importer
```
Single-file executables are output to `executables/windows/` (with convenience root copies `Curator.exe` and `Importer.exe`). Unpacked portable directory bundles are output to `executables/windows/bundle/`.


---

## 📁 Repository Structure

```text
expo/
├── Curator.exe              # Standalone web curator studio binary (root convenience copy)
├── Importer.exe             # Standalone photo album importer binary (root convenience copy)
├── executables/             # Packaging, runners & build automation
│   ├── windows/             # Windows standalone .exe binaries AND direct uncompiled .bat runners
│   │   ├── Curator.exe      # Compiled standalone executable
│   │   ├── Importer.exe     # Compiled standalone executable
│   │   ├── Curator.bat      # Live source runner (no compilation needed)
│   │   └── Importer.bat     # Live source runner (no compilation needed)
│   ├── linux/               # Linux bash runners (Curator.sh, Importer.sh)
│   ├── build_executables.py # Standalone PyInstaller build script
│   └── make_icons.py        # Multi-resolution Windows icon generator
├── gallery/                 # Studio session data, metadata catalogs, presets & exports
│   ├── catalogs/            # Album metadata catalogs (*.json)
│   ├── sets/                # Saved curated photo sets (saved_sets.json & .csv)
│   ├── canvases/            # 2-Page booklet spreads (saved_canvases.json & .csv)
│   ├── walls/               # Exhibition wall arrangements (saved_exhibition_walls.json & .csv)
│   ├── booklet/             # Booklet studio metadata & PDF exports
│   │   ├── booklet_content.json # Booklet sequence layout metadata
│   │   └── pdf/             # Exported 300 DPI printable PDF booklets
│   ├── color_presets.json   # Color curves & auto-correction presets
│   └── .thumbnails/         # (Hidden) Lightweight ~50KB web thumbnails cache
└── source/                  # Full application source code
    ├── expo/                # Python backend package
    │   ├── curator_app.py   # Standalone Curator executable entry point
    │   ├── importer_app.py  # Standalone Importer executable entry point
    │   ├── shared/          # Shared color, shape extraction & runtime paths
    │   ├── curator/         # Web studio backend server and book pipeline
    │   └── importer/        # In-place drive scanner & sub-classifier
    └── viewer/              # Modern web studio client interface
        ├── js/              # Modular state, booklet, wall, curves logic
        ├── css/             # Modular dark-mode design system
        └── index.html       # Unified web application layout
```

