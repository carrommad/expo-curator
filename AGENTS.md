# expo-curator — Agent Guide

Photo curation, sub-classification, booklet canvas, and exhibition wall studio (Python backend + vanilla JS/CSS web viewer; active branch `v4-public`).

## Key Paths
- `source/expo/curator_app.py`, `source/expo/curator/{pipeline.py,viewer.py}` — Curator Studio server & pipeline (`--port 8095`)
- `source/expo/importer_app.py`, `source/expo/importer/{importer.py,classifier.py}` — Photo Importer & classifier
- `source/expo/shared/{color.py,paths.py,shapes.py}` — shared utilities
- `source/viewer/{index.html,app.js,js/,css/}` — frontend studio UI
- `executables/{linux/,windows/,build_executables.py,make_icons.py}` — launchers & PyInstaller build scripts
- `pyproject.toml`, `gallery/color_presets.json`
- On-demand deep doc: `source/viewer/ARCHITECTURE.md` (read only when changing viewer architecture)

## Skip / Large Files
- Skip `documentation/screenshots/` and `README.md` (259 lines) unless asked.
- Read targeted sections (not full files) of `source/viewer/js/booklet.js` (60 KB), `source/expo/curator/viewer.py` (59 KB), `source/viewer/js/saved-canvases.js` (53 KB).

## Verify
- Local/Termux syntax: `python3 -m py_compile source/expo/*.py source/expo/*/*.py && node --check source/viewer/app.js source/viewer/js/*.js`
- Run locally: `python3 -m expo.curator_app --port 8095`

## Guardrails
- Stop running Curator/Importer binaries before rebuilding executables.
- Preserve backward-compatible fallback paths when changing saved gallery/canvas/preset schemas.
