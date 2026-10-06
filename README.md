# Expo Curator & Exhibition Studio

An image curation, automated sub-classification, booklet design, and exhibition wall studio.

---

## ⚡ Non-Obvious Workflows & Important Concepts

### 1. External Drive In-Place Importing (No 200 GB Copy)
If you have tens or hundreds of gigabytes of photos on an external SSD or SD card:
- **Do NOT copy them into the repository.**
- Double-click [`Import.bat`](file:///c:/Users/cromero/Desktop/expo/Import.bat) or run:
  ```powershell
  .venv\Scripts\python -m expo.importer
  ```
- **Folder Selection Options**:
  - `[1] Windows Browse Dialog (Default)`: Point and click directly in the Windows File Explorer dialog.
  - `[2] Console Tree Navigator`: Step into drives and subfolders via keyboard (`1`, `2`, `..`).
  - `[3] Direct Path`: Paste or type path directly.
- **What happens behind the scenes:**
  1. **Folder Condensation**: Strips dates and camera noise (e.g. `2024-07-Rome_Street_RAW` $\to$ suggests `rome_street`). Press Enter to accept or type your own label.
  2. **In-Place Reference**: Originals stay untouched on the external drive.
  3. **Lightweight Thumbnails**: Generates ~500px JPEGs (~50 KB each) into `images/thumbnails/` so the Web Curator loads instantly.
  4. **Sub-Label Extraction**:
     - **Shape**: `vertical`, `portrait`, `square`, `landscape`, `panoramic`.
     - **Color**: Dominant hue sector, saturation, and brightness tier.
     - **Scene & Objects**: `people`, `urban`, `architecture`, `nature`, `lowlight`, `abstract`.

---

### 2. Exhibition Wall Studio: Move vs. Crop Panning
The whiteboard canvas has two distinct interaction modes controlled by the top-center toggle:
- **✥ Move Mode (Default / Hold `Ctrl`)**: Drag picture nodes freely across the wall; snap coordinates and resize frames via corner handles.
- **✂ Crop / Pan Mode**: Click and drag *inside* a framed picture to pan the image within the matting window.
  - The photo is rendered at full cover size inside the frame box.
  - **Boundary Clamping**: Images can never pull away from frame edges or show blank gaps.

---

### 3. Real-Time RGB Curves & Custom Presets
Inside the Color Curves studio (`🎨 Color / Curves`):
- **Live 4-in-1 Histogram**: Shows master Luma + RGB channel distributions. The curve updates smoothly in real time as spline anchor points or sliders move.
- **Gaussian Smoothing**: Eliminates comb/sawtooth bin teeth artifacts.
- **Custom Presets**:
  - Saved looks are stored in [`images/presets/color_presets.json`](file:///c:/Users/cromero/Desktop/expo/images/presets/color_presets.json).
  - Select your desired preset from the `Preset:` dropdown and click `▶ Apply`.
  - Click `💾 Save Preset` to capture your current curves and sliders to disk under a custom name.
  - Click `↩️ Reset Auto` to return curves and sliders to neutral original.

---

### 4. 2-Page Canvas Studio (Booklet Spreads)
- Spreads are locked to a fixed 16:7 aspect ratio (maximum 1240px width) so two landscape pages are never stretched.
- Image panning inside shapes or photo frames is strictly constrained by `clampCanvasFraming`.

---

## 🚀 Running the Studio Locally

### Start Web Curator Server:
```powershell
.venv\Scripts\python -m expo.curator.viewer --port 8085
```
Open **`http://localhost:8085/`** in your browser.

---

## 📁 Repository Structure

```text
expo/
├── Import.bat               # One-click external drive photo importer
├── images/
│   ├── presets/
│   │   └── color_presets.json   # Color curves & auto-correction presets
│   ├── catalogs/            # Album metadata catalogs
│   ├── processed/           # Standard local exhibition photos
│   └── thumbnails/          # Lightweight ~50KB thumbnails of external collections
├── output/
│   ├── catalog.json         # Master metadata catalog
│   ├── catalog.csv          # Exportable spreadsheet catalog
│   ├── saved_sets.json      # Saved curated photo sets
│   ├── saved_canvases.json  # Saved 2-page booklet spreads
│   └── saved_exhibition_walls.json # Saved exhibition wall arrangements
├── src/expo/
│   ├── shared/              # Mathematical color and shape extraction
│   ├── curator/             # Web viewer server and book pipeline
│   └── importer/            # In-place drive scanner & sub-classifier
└── viewer/                  # Modern client interface
    ├── js/                  # Modular state, booklet, wall, curves logic
    ├── css/                 # Modular dark-mode design system
    └── index.html           # Unified web application layout
```
