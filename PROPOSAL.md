# Architectural Proposal: Multi-Core Parallelization for 200+ GB Photo Libraries

## 1. Executive Summary

As Expo Curator scales from thousands of images to enterprise-scale archival collections (**200+ GB**, ~25,000–50,000 high-resolution RAW/JPEG photos), sequential single-core processing becomes a bottleneck.

This proposal outlines a lightweight, non-breaking parallelization strategy leveraging Python's multi-processing primitives and asynchronous I/O to achieve a **10× to 20× ingestion speedup** while maintaining low memory overhead and zero binary database dependencies.

---

## 2. Current Bottleneck Analysis

| Component | Current Implementation | 200 GB Impact (Sequential) | Projected Impact (Parallelized) |
| :--- | :--- | :--- | :--- |
| **Feature Extraction** (`classifier.py`, `shared/`) | Single-threaded OpenCV loop per image | ~3.5 – 4.5 hours | **10 – 15 minutes** (16 cores) |
| **Thumbnail Generation** (`importer.py`) | Sequential JPEG/PNG downsampling | ~1.5 hours | **Parallel with extraction** |
| **Catalog Aggregation** (`viewer.py`) | Synchronous disk scan of JSON catalogs | 1.2s – 2.0s startup latency | **< 100ms** (Indexed / cached) |
| **Viewer HTTP Server** (`viewer.py`) | Single-threaded `socketserver.TCPServer` | Blocking requests on multi-tab/client load | **Instant concurrent non-blocking** |

---

## 3. Parallel Architecture Blueprint

```mermaid
flowchart TD
    A[200 GB External Drive / Directory] --> B[Multi-Threaded Disk Scanner]
    B -->|Batch Queue| C[ProcessPoolExecutor Workers]
    
    subgraph Multi-Core Processing [N-Core Worker Pool]
        C --> D1[Worker 1: OpenCV Load + Resize + Hue/Shape]
        C --> D2[Worker 2: OpenCV Load + Resize + Hue/Shape]
        C --> D3[Worker 3: OpenCV Load + Resize + Hue/Shape]
        C --> D4[Worker N: OpenCV Load + Resize + Hue/Shape]
    end

    D1 --> E[Atomic Catalog Chunk Writer]
    D2 --> E
    D3 --> E
    D4 --> E

    E --> F[(images/catalogs/*.json)]
    E --> G[(images/thumbnails/*.jpg)]
    
    F --> H[ThreadingTCPServer :8085]
    G --> H
    H --> I[Curator Studio Web Client]
```

---

## 4. Key Implementation Components

### A. Worker-Pool Feature Extraction (`src/expo/importer/pipeline.py`)
- **Engine**: `concurrent.futures.ProcessPoolExecutor(max_workers=os.cpu_count())`.
- **Strategy**:
  - Distribute image paths across CPU cores in chunks of 50–100 images to minimize inter-process IPC overhead.
  - Each worker independently executes:
    1. EXIF orientation correction.
    2. Lightweight thumbnail compression (400px JPEG/WebP with quality 82).
    3. Dominant HSV hue extraction & color bucketing.
    4. Canny contour edge detection & shape complexity scoring.
    5. Sub-label classification (urban, architecture, landscape, nature, lowlight, etc.).
  - Collect serialized JSON metadata dictionaries into a thread-safe collector.

### B. Incremental Atomic Checkpointing
- Write per-album catalog chunks in batches of 1,000 photos.
- Skip already-classified photos instantly by checking thumbnail and catalog manifest presence (zero re-work on re-runs).

### C. Multi-Threaded HTTP Server (`src/expo/curator/viewer.py`)
- Upgrade from `socketserver.TCPServer` to `socketserver.ThreadingTCPServer` or `http.server.ThreadingHTTPServer`.
- Add HTTP caching headers (`Cache-Control: public, max-age=86400`) for thumbnail static assets to maximize browser cache hit rates.

### D. Frontend Viewport Virtualization (`viewer/js/gallery.js`)
- For 50,000+ photo collections in the Catalog Gallery, utilize DOM virtualization (rendering only items visible in the current scroll viewport) to maintain steady 60 FPS scrolling with sub-100MB browser RAM consumption.

---

## 5. Benchmark Projections (50,000 Photos / 200 GB)

| System Configuration | Ingestion Time | Throughput |
| :--- | :--- | :--- |
| **Single Thread (Current Baseline)** | ~3h 45m | ~3.7 img/sec |
| **8-Core CPU (e.g. Apple M1/M2 or Intel i7)** | ~28 minutes | ~30 img/sec |
| **16-Core / 32-Thread Workstation** | ~14 minutes | ~60 img/sec |
| **Incremental Re-scan (Only New Photos)** | < 5 seconds | ~10,000 checks/sec |

---

## 6. Implementation Roadmap

1. **Phase 1 (Ingestion Parallelization)**:
   - Refactor `src/expo/importer/importer.py` and `classifier.py` to use `ProcessPoolExecutor`.
   - Add real-time multi-core progress display with ETA and items/sec.
2. **Phase 2 (Server Concurrency)**:
   - Enable `ThreadingHTTPServer` in `src/expo/curator/viewer.py`.
   - Add static asset HTTP cache headers.
3. **Phase 3 (Frontend Scale Tuning)**:
   - Verify pagination and lazy-loading performance across 50k items.
