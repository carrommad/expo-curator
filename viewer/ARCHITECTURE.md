# Viewer Architecture & Codebase Map

Expo Curator Studio web client architecture and modular structure.

---

## Directory Structure

```
viewer/
├── index.html            # Main HTML document & modal shells
├── style.css             # Master CSS loader (@import all modules)
├── app.js                # App entry point (DOMContentLoaded bootstrapper)
├── css/
│   ├── base.css          # Design system tokens, reset, typography, header, nav tabs
│   ├── booklet.css       # 2-Page Canvas Studio, editorial layouts, geometric masks
│   ├── sets-gallery.css  # Photo sets cards, gallery grid, tag filters, detail modal
│   ├── wall-studio.css   # Exhibition Wall whiteboard, frames, resize handles, toolbar
│   └── color-curves.css  # Fullscreen RGB curves modal, interactive spline canvas, tone sliders
└── js/
    ├── state.js          # Shared state (catalog, sets, canvases), initial load, tab switching
    ├── booklet.js        # 2-Page Canvas studio layouts, shape masks, drag & wheel zoom clamping
    ├── saved-canvases.js # Saved canvases grid, re-framing sync, renaming, disk persistence
    ├── sets.js           # Photo sets generator, 3/5 grouping, random swaps, saved sets
    ├── analytics.js      # Chart.js color wheel polar area and distribution analytics
    ├── gallery.js        # Photo gallery view, search, tag filters, image detail modal
    ├── wall-studio.js    # Exhibition wall whiteboard, picture nodes, drag framing & crop
    └── color-curves.js   # RGB curves studio, monotone cubic spline math, hardware SVG filters
```

---

## Key Modules & Responsibilities

### 1. `js/state.js`
- Holds shared global variables: `catalogData`, `savedSets`, `savedCanvases`, `savedWalls`, `activeCanvases`.
- `initApp()`: Fetches `/api/catalog`, `/api/saved_sets`, `/api/saved_canvases`, `/api/saved_exhibition_walls`, `/api/booklet_content`.
- `switchTab(tabName)`: Controls tab routing between `museum` (Photo Sets), `saved` (Saved Sets), `booklet` (Booklet & Canvases), `savedCanvases`, `analytics`, and `gallery`.

### 2. `js/booklet.js`
- Renders the 2-Page Canvas Studio.
- Manages editorial spread templates (`hero-duo`, `bleed-double`, `grid-four`, `hero-arch`, `panoramic-quad`).
- `clampCanvasFraming(imgEl, fData)`: Enforces boundary constraints so zoomed/panned photos never pull away from frame edges.
- Supports interactive 90-degree rotation, random harmonious swapping, and gallery replacement picker.

### 3. `js/saved-canvases.js`
- Displays saved canvases in chronological order (newest first).
- Live interactive re-framing with auto-saving to `/api/saved_canvases`.
- Canvas loading back into the active Studio, title editing, and deletion.

### 4. `js/sets.js`
- Generates curated 3-photo or 5-photo sets using color harmony and diversity scoring.
- Handles saving, duplicating, and individual photo swapping within sets.

### 5. `js/wall-studio.js`
- Manages the Exhibition Wall Studio whiteboard.
- Implements standard size presets (e.g., `20x20 cm` -> 220x220px, `30x20 cm`, `40x30 cm`).
- `getWallImgBaseDims(item)` & `clampCropItem(item)`: Keeps the photo covering the frame at all times while enabling crop panning across overflow.
- Multi-corner unconstrained resize handles (`se`, `sw`, `ne`, `nw`).

### 6. `js/color-curves.js`
- Real-time hardware-accelerated color grading via dynamic SVG `<feComponentTransfer>`.
- Monotone Cubic Spline (Fritsch-Carlson) curve interpolation for Master, Red, Green, and Blue channels.
- Interactive canvas curve drag points and tone adjustment sliders.
