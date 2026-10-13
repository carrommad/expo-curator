# Expo Complete Suite: Ingestion, RAW Engine, Studios & Standalone Executables (v4.1)
> **Target:** c:/Users/cromero/Desktop/expo (branch: v4-carrommad / v4-public, tag: 4.1)

- 2026-10-13T12:53:00+02:00: Release 4.1 & Complete Documentation Update: tagged and published release `4.1`; rebuilt and distributed standalone monolithic executables (`Curator.exe` and `Importer.exe`) to root and `executables/windows/standalone/`; updated `README.md` with explicit release note indicating that interface screenshots reflect `4.0` while `4.1` incorporates subtle workflow improvements; documented 4.1 capabilities including decoupled Canvas Exhibition Wall tone-curve inheritance, smart non-duplicate set generator with instant card removal on save, unified high-res export tree (`gallery/exports/{sets,canvases,booklet}`), and fully synchronized repository directory layout including `documentation/` and `gallery/history/`. Status: Done.

- 2026-10-13T12:42:00+02:00: Automatic Skip & Immediate Removal of Saved Sets in Photo Sets: updated `toggleSaveSet()` in `sets.js` to immediately remove the saved set from `currentSets` so it leaves the suggestions tab upon saving; implemented `isSetCompositionSaved()` to cross-match candidate photo groups against `savedSets` by image composition and name; updated `generateSets()` to dynamically loop until 8 uncurated sets are found, filtering out already saved compositions and duplicates within the batch; updated `replaceSingleSet()` to guarantee fresh uncurated replacement sets; added empty-state feedback when all possible sets are curated. Status: Done.

- 2026-10-13T12:08:00+02:00: Exhibition Wall Branching & Chronological Booklet Suggestions: decoupled Saved Canvas exhibition walls from Photo Set exhibition walls in `wall-studio.js`; opening a canvas wall inherits the parent set wall's positions, frames, background color, and curves as initial conditions, then branches into a dedicated instance keyed by `sourceCanvasId`; saving canvas walls updates only `savedCanvases` and canvas wall records without touching `savedSets` or set walls (and vice versa); pruned dedicated canvas walls on canvas removal in `saved-canvases.js`; unified suggestion ordering in `booklet.js` so draft canvases are consistently ordered newest on top to older at bottom. Status: Done.

- 2026-10-13T11:55:00+02:00: Live Booklet Drafts Synchronization for Saved Sets: wired `syncUnsavedSetsToDraftCanvases()` directly into `switchTab('booklet')` in `state.js` and into `toggleSaveSet()` / `duplicateSavedSet()` in `sets.js`; saving a new set now immediately populates and displays a suggested draft canvas in Booklet & Canvases without wiping in-progress drafts or requiring a page reload; integrated `dismissedDraftSetIds` tracking so deleted draft canvases remain dismissed during tab switches. Status: Done.

- 2026-10-13T11:41:00+02:00: Automatic Draft Pruning on Set Deletion: added `onSavedSetRemoved` in `sets.js` to automatically prune any unsaved draft canvases derived from a deleted/un-saved photo set in `Booklet & Canvases` in real-time, keeping the drafts workbench in sync without requiring a page reload. Status: Done.

- 2026-10-13T11:31:00+02:00: Fixed Canvas Removal in Booklet Studio: implemented missing `removeActiveCanvas(idx)` function in `booklet.js`; canvases now disappear immediately on clicking `✕ Remove` with live UI re-render, without needing page reloads or tab switches. Status: Done.

- 2026-10-13T11:26:00+02:00: Implemented Smart Unsaved Sets Canvas Filter (Option B): updated `initInitialCanvases` and `generateNewFullBookletSet` to automatically load draft canvases only for remaining uncurated Saved Photo Sets; added clean empty-state call-to-action when all sets are curated; paired with `duplicateSavedCanvasIntoBooklet` so users can seamlessly branch any saved canvas back into Booklet drafts. Status: Done.

- 2026-10-13T11:17:00+02:00: Fixed Canvas PDF Export `ReferenceError: fData is not defined`: resolved scope leak in `captureSpreadForPdf` inside `saved-canvases.js` by defining `fData` in outer loop scope; added fallback rotation extraction from `img.src` `?rot=`; enabled dual PDF delivery (triggering direct browser download prompt and persisting high-res PDF into `gallery/exports/canvases/` or `gallery/exports/booklet/`). Status: Done.

- 2026-10-13T11:12:00+02:00: Fixed Canvas Crop Centering Bias & Native Rotation: replaced CSS `object-position` percentage calculation with exact slot frame percentage coordinates (`frameWidthPct`, `frameHeightPct`, `frameLeftPct`, `frameTopPct`) to eliminate the non-linear centering bias; removed `0.88` scale clamp in crop modal to ensure 100% full-frame coverage at 1.00x; added server-side Pillow native image rotation (`?rot=`) to `/image/`, `/api/raw_preview/`, and thumbnails to eliminate rotated aspect ratio inversion bugs; synchronized crop viewer modal and PDF capture with exact framing across both Active Canvases and Saved Canvases. Status: Done.

- 2026-10-12T17:03:00+02:00: Streamlined executable organization: centralized standalone USB binaries in `executables/windows/standalone/` (`Curator.exe`, `Importer.exe`) alongside uncompiled live runners in `executables/windows/` (`Curator.bat`, `Importer.bat`); removed `build/` directory completely and enabled auto-cleanup of temporary build caches in `build_executables.py`; updated `README.md`, `AGENTS.md`, and `CONVERSATION.md`. Status: Done.

- 2026-10-12T16:58:00+02:00: Automatic canvas color grading inheritance & cross-format lookup: added automatic `colorConfig` and RAW engine inheritance in `booklet.js` and `saved-canvases.js` matching saved photo sets; added stem-based fallback in `find_original_image_path()` so companion RAW assets render smoothly; normalized camera make casing in `analytics.js` (unifying `"SONY"` and `"Sony"` into 3 clean categories); recompiled `Curator.exe`. Status: Done.

- 2026-10-12T16:37:00+02:00: Simplified executable build architecture: removed `onedir` mode completely; streamlined `build_executables.py` to solely build monolithic single-file binaries; automated instant distribution directly into USB-ready `build/standalone/` folder; updated `README.md`. Status: Done.

- 2026-10-12T16:34:00+02:00: Fixed RAW ingestion in compiled `Importer.exe`: bundled `rawpy` into PyInstaller configuration (removed previous `--exclude-module rawpy`); recompiled both standalone `Importer.exe` and `Curator.exe` with `gallery/albums/` support and updated root convenience binaries. Status: Done.

- 2026-10-12T16:29:00+02:00: Renamed `gallery/catalogs/` to `gallery/albums/` for optimal alphabetical ordering at the top of `gallery/`; introduced `ALBUMS_DIR` in `paths.py` and `expo.shared` with seamless backward-compatible fallback for `CATALOGS_DIR`; updated `README.md` and `AGENTS.md`. Status: Done.

- 2026-10-12T14:58:00+02:00: Visual Corpus Analytics expansion: added 2 new curatorial telemetry charts completing the 12-card grid (4x3 in List mode): "ISO Sensitivity & Light Tier" (Base/Day/Golden/Lowlight) and "Color Temperature & Chromatic Harmony" (Warm Tones, Cool Tones, Earthy/Green, Monochrome); recompiled `Curator.exe`; synchronized `v4-carrommad` and `v4-public`. Status: Done.

- 2026-10-12T14:54:00+02:00: Simplified camera breakdown analytics: unified all film/unrecognized metadata fallbacks into clean "Analog" label; updated both `v4-carrommad` and `v4-public`; recompiled `Curator.exe`. Status: Done.

- 2026-10-12T14:32:00+02:00: Smart RAW + JPEG ingestion & RAW-only support: added automatic stem grouping in `Importer` to prefer fast JPEGs when companion RAW exists and save companion link; added instant embedded preview extraction via `rawpy.extract_thumb()` for RAW-only shooting; enabled RAW serving in `Curator` `/image/` and `get_or_create_thumbnail`; updated `.gitignore` and `README.md`; rebuilt `Curator.exe`. Status: Done.

- 2026-10-12T14:22:00+02:00: Removed `executables/windows/bundle/` directory to eliminate redundant unpacked output; updated `build_executables.py` default mode to `onefile` so builds produce clean standalone `.exe` binaries directly into `executables/windows/`. Status: Done.

- 2026-10-12T14:21:00+02:00: Cross-platform path & launcher audit: added `open_in_file_manager()` supporting Windows (`explorer`), macOS (`open`), and Linux (`xdg-open`); updated `/api/open_folder` to point to new `gallery/` studio folders; added proactive `tkinter` detection and guidance in `Importer.sh`; recompiled `Curator.exe`. Status: Done.

- 2026-10-12T14:17:00+02:00: Renamed `local/` to tracked `development/` directory (`development/AGENTS.md`, `development/CONVERSATION.md`, `development/TODO.md`); updated all internal path references in `AGENTS.md`. Status: Done.

- 2026-10-12T14:15:00+02:00: Moved AGENTS.md back into tracked folder; stripped out HPC environment section; removed from `.gitignore` so all project and agent notes are committed and tracked. Status: Done.

- 2026-10-12T14:14:00+02:00: Gallery studio reorganization: created specialized studio directories under `gallery/` (`gallery/sets/`, `gallery/canvases/`, `gallery/walls/`, `gallery/booklet/pdf/`, `gallery/.thumbnails/`); updated `paths.py` with studio locations and backward compatibility fallbacks; redirected PDF export to `gallery/booklet/pdf/`. Status: Done.

- 2026-10-12T14:00:00+02:00: Comprehensive workspace reorganization: renamed `images/` to `gallery/` and moved `color_presets.json` directly into `gallery/`; renamed `src/` to `source/` and unified `viewer/` inside `source/viewer/`; moved `CONVERSATION.md`, `AGENTS.md`, and `TODO.md` into strictly ignored `local/` folder; updated all path resolutions, pyproject.toml package directory, runner scripts, build scripts, and .gitignore. Rebuilt and refreshed `Curator.exe`. Status: Done.

- 2026-10-12T13:50:00+02:00: Unified Windows runners and executables into [executables/windows/](file:///c:/Users/cromero/Desktop/expo/executables/windows/) (`Curator.exe`, `Importer.exe`, `Curator.bat`, `Importer.bat`); updated [build_executables.py](file:///c:/Users/cromero/Desktop/expo/executables/build_executables.py) to output single-file builds directly into `executables/windows/`; documented in [README.md](file:///c:/Users/cromero/Desktop/expo/README.md) the difference between `.bat` (live source, no compilation needed) and `.exe` (standalone for non-Python users). Status: Done.

- 2026-10-12T13:48:00+02:00: Removed obsolete redundant [build/](file:///c:/Users/cromero/Desktop/expo/build/) directory from workspace root; all build caches are centralized under `executables/build/`. Status: Done.

- 2026-10-12T13:47:00+02:00: Consolidated [executables/](file:///c:/Users/cromero/Desktop/expo/executables/) folder structure: removed obsolete `tests/` and `specs/` directories; redirected build output to `executables/windows/dist/` and spec cache to `executables/build/specs/` in [build_executables.py](file:///c:/Users/cromero/Desktop/expo/executables/build_executables.py); updated [.gitignore](file:///c:/Users/cromero/Desktop/expo/.gitignore) and [README.md](file:///c:/Users/cromero/Desktop/expo/README.md). Status: Done.

- 2026-10-12T13:44:00+02:00: Cleaned up loose untracked test images (`DSC03303.ARW` and `DSC03303.JPG`) from [images/](file:///c:/Users/cromero/Desktop/expo/images/) so the directory contains only organized subfolders (`catalogs/`, `presets/`, `thumbnails/`). Status: Done.

- 2026-10-12T13:42:00+02:00: Reorganized runner scripts into [executables/windows/](file:///c:/Users/cromero/Desktop/expo/executables/windows/) and [executables/linux/](file:///c:/Users/cromero/Desktop/expo/executables/linux/); created native Linux runners (`Curator.sh`, `Importer.sh`) with auto-venv detection and browser launch; added comprehensive Quickstart and Ubuntu/Debian installation guide in [README.md](file:///c:/Users/cromero/Desktop/expo/README.md). Status: Done.

- 2026-10-12T13:31:00+02:00: Upgraded Exit App button in [viewer/index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html) to high-contrast Option 2 (vivid red gradient `linear-gradient(135deg, #ef4444, #dc2626)`, white text, soft glow shadow). Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-12T13:26:00+02:00: Standardized card title typography across all sections (Photo Sets, Saved Photo Sets, Booklet Canvases, and Saved Canvases) in [booklet.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/booklet.css) and [sets-gallery.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/sets-gallery.css) to uniform `var(--font-main)` (`Plus Jakarta Sans`), 1.1rem size, 700 weight, 0.02em letter-spacing, normal case, and matching dashed underline. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T19:19:00+02:00: Added drag-and-drop reordering for canvases across both "Booklet & Canvases" ([booklet.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/booklet.js)) and "Saved Canvases" ([saved-canvases.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/saved-canvases.js)) with visual drag handles (`⠿`), drop indicator boundaries, and immediate persistence to disk; ensured newest saved canvases appear first upon restart in `initInitialCanvases()`. Recompiled and deployed updated [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) to root. Status: Done.

- 2026-10-11T19:10:00+02:00: Updated `addNewBlankCanvas()` in [booklet.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/booklet.js) to pick from `savedSets.slice().reverse()` so adding a canvas defaults to the newest saved sets. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T19:05:00+02:00: Reversed default canvas generation order in [booklet.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/booklet.js) (`savedSets.slice().reverse()`) so the newest saved photo sets appear first at the top of the "Booklet & Canvases" tab. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T19:00:00+02:00: Deleted legacy [viewer/curator-raw.ico](file:///c:/Users/cromero/Desktop/expo/viewer/curator-raw.ico) and build specs; added dynamic RAW preview support (`/api/raw_preview/...`) in [saved-canvases.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/saved-canvases.js) when `sourceEngine === 'raw'`, ensuring identical rendering between Saved Canvases, Booklet Canvases, and Exhibition Wall. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:53:00+02:00: Synchronized Exhibition Wall color/curves changes and source engine choices (`colorConfig` & `sourceEngine`) back to matching [saved_sets.json](file:///c:/Users/cromero/Desktop/expo/output/saved_sets.json) and active booklet canvases in [wall-studio.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/wall-studio.js); rendered active color filters on Saved Set cards in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js); enabled dynamic text width sizing (`field-sizing: content; width: ${len + 3}ch`) to eliminate title clipping in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js) and [sets-gallery.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/sets-gallery.css). Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:44:00+02:00: Fixed missing color modifications on Exhibition Wall photos: added `updateSvgCurveFilter(idx, item.colorConfig)` call directly inside `renderWallBoard()` in [wall-studio.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/wall-studio.js) so that SVG curve and gamma filters are properly generated and attached to wall board images. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:34:00+02:00: Automatically close the Exhibition Wall modal upon confirming the save notification by invoking `closeWallModal()` directly after `alert()` in `saveExhibitionWall()` ([wall-studio.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/wall-studio.js)). Recompiled and deployed updated [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) to root. Status: Done.

- 2026-10-11T18:32:00+02:00: Fixed Saved Sets title clipping by adding dynamic `size` calculation (`Math.max(14, name.length + 1)`) and flexible container auto-expansion in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js) and [sets-gallery.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/sets-gallery.css), allowing long set names like `TRIPTYCH_CHROMATIC...` to be fully displayed without horizontal truncation. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:22:00+02:00: Enabled sticky RAW engine persistence and synchronized rendering: selecting `RAW` in Tone Studio preserves `sourceEngine: 'raw'` on the photo item, renders the active RAW preview directly on the Exhibition Wall ([wall-studio.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/wall-studio.js)) and in Booklet Canvases ([booklet.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/booklet.js)), restores sticky RAW state upon reopening, and decodes the companion camera RAW with `develop_raw_image()` during 300 DPI PDF export in [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py). Recompiled and deployed unified [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:02:00+02:00: Made the Tone Studio photo header dynamically reflect the active source file: updates from `PHOTO #N (<file>.JPG)` to `PHOTO #N (<file>.ARW)` when switching to RAW, and reverts seamlessly when returning to JPEG in [color-curves.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/color-curves.js). Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T18:00:00+02:00: Applied Curator signature accent gradients to the Tone Studio source engine buttons ([color-curves.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/color-curves.css)): warm amber gradient (`linear-gradient(135deg, #f59e0b, #d97706)`) for active `JPEG` and vivid emerald green gradient (`linear-gradient(135deg, #10b981, #059669)`) for active `RAW`. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T17:55:00+02:00: Removed horizontal scrollbar in Tone & Curves sidebar by enforcing `overflow-x: hidden;` and `box-sizing: border-box;` on `.curve-controls-sidebar` in [color-curves.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/color-curves.css). Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T17:53:00+02:00: Simplified RAW/JPEG engine toggle in Tone & RGB Curves Studio to a clean two-segment pill `[JPEG | RAW]` (removed `SOURCE:` text label and verbose filename/size badge) in [index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html) and [color-curves.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/color-curves.js). Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T17:50:00+02:00: Excluded camera categories (`sony`, `panasonic`, `analog`) from the primary user Tag Filter dropdowns ([state.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/state.js)), card tag badges ([gallery.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/gallery.js)), and Tag analytics charts ([analytics.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/analytics.js)), keeping them strictly under the dedicated Label Filter dropdown. Recompiled and refreshed root [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe). Status: Done.

- 2026-10-11T17:46:00+02:00: Unified `Curator.exe` with bundled 14-bit RAW engine (`rawpy`) by default; removed obsolete separate `Curator-RAW.exe` target and binary from workspace; updated [build_executables.py](file:///c:/Users/cromero/Desktop/expo/executables/build_executables.py), [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py), and [color-curves.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/color-curves.js); compiled and deployed unified [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) (29.3 MB) directly to root beside [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe). Status: Done.

- 2026-10-11T17:44:00+02:00: Moved `Camera` optgroup to the first position across all Label dropdowns (Museum Sets `#setFilterSubLabel`, Photo Gallery `#galleryShapeFilter`, and Slot modal in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js)); relocated JPEG/RAW source toggle from top window header to `.curve-controls-sidebar` directly below `CURVE CONTROLS` and above `RGB Master` channels in [index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html) and [color-curves.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/color-curves.js); recompiled and refreshed standalone root executables ([Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe), [Curator-RAW.exe](file:///c:/Users/cromero/Desktop/expo/Curator-RAW.exe), and [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe)). Status: Done.

- 2026-10-11T16:32:00+02:00: Applied 200GB import resilience upgrades to [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py): incremental resume (skips already ingested photos with existing thumbnails), periodic atomic catalog checkpoints every 250 photos, user star rating preservation, and balanced USB I/O concurrency. Recompiled and refreshed root [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe). Status: Done.

- 2026-10-11T16:15:00+02:00: Moved `⭐ Save Set` / `✓ Saved` button to the far left of the card header action buttons row (before `👁️ View`) in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js), recompiled `Curator.exe`, and updated root binary. Status: Done.

- 2026-10-11T16:13:00+02:00: Fixed Gallery Tag Filter dropdown to display total count in `All Tags (N)` dynamically matching Museum sets in [state.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/state.js), recompiled standalone `Curator.exe` via `--app curator`, and refreshed root binary. Status: Done.

- 2026-10-11T16:09:00+02:00: Reorganized Photo Gallery toolbar: search input on left; compressed controls on right (`Curatorial Strategy:` sequence/rating/hue/shape/brightness sort dropdown, `Tag Filter:`, full `Label Filter:` with shape/color/subject optgroups, and pure 3-star rating threshold widget without text prefix); updated filter matching in [gallery.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/gallery.js); recompiled and deployed latest [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) and [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe) to root. Status: Done.

- 2026-10-11T15:56:00+02:00: Replaced rating filter pills with single 3-star threshold widget (no text labels, identical look to card rating widget): none=all pictures, 1★=rated 1-3, 2★=rated 2-3, 3★=rated 3 only; click active to unselect; in both Museum Sets & Gallery; recompiled and deployed latest [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) and [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe) to root. Status: Done.

- 2026-10-11T15:48:00+02:00: Added multi-select rating filter pills (`[★★★] [★★☆] [★☆☆] [☆☆☆]`) to both Museum Photo Sets and Photo Gallery toolbars, allowing selective and combinatorial star filtering (e.g. 2+3 stars simultaneously), recompiled binaries, and deployed [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) and [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe) to root. Status: Done.

- 2026-10-11T15:42:00+02:00: Enlarged star sizing (font-size: 1.15rem), added hover fill preview, kept dominant color dot with polished drop shadow, hid star rating widget in Museum List View (`.sets-grid.view-mode-list .photo-badge-row`), recompiled standalone binaries, and refreshed [Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe) and [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe) in root. Status: Done.

- 2026-10-11T15:34:00+02:00: Removed shortcut `.lnk` files, added `*.exe` to [.gitignore](file:///c:/Users/cromero/Desktop/expo/.gitignore), recompiled standalone single-file executables with PyInstaller ([Curator.exe](file:///c:/Users/cromero/Desktop/expo/Curator.exe), [Importer.exe](file:///c:/Users/cromero/Desktop/expo/Importer.exe)) including the new 3-star rating system, deployed them directly to the main repository root beside `images/` and `output/`, and updated documentation. Status: Done.

- 2026-10-11T15:23:00+02:00: Added 3-star picture rating feature (`★☆☆`, `★★☆`, `★★★`) with in-place persistence into [images/catalogs/*.json](file:///c:/Users/cromero/Desktop/expo/images/catalogs/) via `/api/rate_picture` in [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py), card rating badges on Large view sets in [sets.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/sets.js), card & modal widgets in [gallery.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/gallery.js), rating filter & sort in [index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html), and styling in [sets-gallery.css](file:///c:/Users/cromero/Desktop/expo/viewer/css/sets-gallery.css). Status: Done.

# Move Bat Files to Executables and Add Root Shortcuts
> **Target:** c:/Users/cromero/Desktop/expo (branch: v3-standalone-executable)

- 2026-10-11T15:12:00+02:00: Moved `Curator.bat` and `Importer.bat` into [executables/bat/](file:///c:/Users/cromero/Desktop/expo/executables/bat/), adjusted their paths to repository root, and created Windows shortcuts [Curator.lnk](file:///c:/Users/cromero/Desktop/expo/Curator.lnk) and [Importer.lnk](file:///c:/Users/cromero/Desktop/expo/Importer.lnk) in the root directory targeting `executables/bin/onefile/`. Status: Done.

# Move Duplicate Canvas to Booklet Studio & Release v3.1
> **Target:** c:/Users/cromero/Desktop/expo (branch: v3-standalone-executable, tag: 3.1)

- 2026-10-08T22:01:00+02:00: Recompiled standalone executables ([Curator.exe](file:///C:/Users/cromero/Desktop/standalone/Curator.exe), [Importer.exe](file:///C:/Users/cromero/Desktop/standalone/Importer.exe)), deployed to `C:\Users\cromero\Desktop\standalone\`, committed changes, created tag `3.1`, and pushed branch & tag to GitHub `origin`. Status: Done.

- 2026-10-08T21:56:00+02:00: Moved `📋 Duplicate` canvas button from Saved Canvases to live 2-Page Canvas Studio ([booklet.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/booklet.js)), enabling direct cloning into editable live canvases with incremented copy title, and removed it from [saved-canvases.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/saved-canvases.js). Status: Done.

# Standalone Executable Packaging
> **Target:** c:/Users/cromero/Desktop/expo (branch: v3-standalone-executable)

- 2026-10-07T19:33:00+02:00: Recompiled standalone single-file executables ([Curator.exe](file:///C:/Users/cromero/Desktop/standalone/Curator.exe) at 26.9MB, [Importer.exe](file:///C:/Users/cromero/Desktop/standalone/Importer.exe) at 71.4MB) deployed to `C:\Users\cromero\Desktop\standalone\`, and pushed all 3 branches (`v1-stable-simple`, `v2-performance-parallelization`, `v3-standalone-executable`) to GitHub `origin`. Status: Done.

- 2026-10-07T19:29:00+02:00: Renamed branches to `v1-stable-simple`, `v2-performance-parallelization`, and `v3-standalone-executable` (primary latest branch). Checked out `v3-standalone-executable`. Status: Done.

- 2026-10-07T18:56:00+02:00: Synchronized `🛑 Exit App` shutdown button, 4-second background heartbeat watchdog, and `--noconsole` packaging configurations across all branches (`feature/standalone-executable`, `feature/performance-parallelization`, and `main`). Status: Done.

- 2026-10-07T18:54:00+02:00: Built `Curator.exe` (26.9MB) and `Importer.exe` (71.2MB) with EXIF auto-transposition and wall studio 90-degree frame rotation fixes, and deployed binaries to `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T18:50:00+02:00: Fixed Exhibition Wall 90-degree frame rotation in [wall-studio.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/wall-studio.js) by dynamically swapping frame width and height, recentering the frame, and calculating effective target aspect ratio across all branches (`feature/standalone-executable`, `feature/performance-parallelization`, and `main`). Status: Done.

- 2026-10-07T18:46:00+02:00: Applied EXIF orientation auto-transpose (`ImageOps.exif_transpose`) in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py) and [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py) across all branches (`feature/standalone-executable`, `feature/performance-parallelization`, and `main`), cleared thumbnail cache, and initiated executable rebuild. Status: Done.

- 2026-10-07T18:35:00+02:00: Fixed JSON serialization error (`TypeError: Object of type bool is not JSON serializable`) by explicitly converting `numpy.bool_` to Python `bool` in [color.py](file:///c:/Users/cromero/Desktop/expo/src/expo/shared/color.py) and adding a robust NumPy type fallback serializer in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py), rebuilt `Importer.exe`, and updated `C:\Users\cromero\Desktop\standalone\Importer.exe`. Status: Done.

- 2026-10-07T18:31:00+02:00: Fixed missing `VIEWER_DIR` import in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py) that was causing `pick_folder_gui` to fail on icon resolution, rebuilt `Importer.exe`, verified running state, and updated `C:\Users\cromero\Desktop\standalone\Importer.exe`. Status: Done.

- 2026-10-07T18:26:00+02:00: Fixed socket connection termination in [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py) by safely suppressing `log_message` under `--noconsole` mode (`sys.stderr` is `None`), rebuilt and verified `Curator.exe` serving `200 OK` on root and API endpoints, and refreshed `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T18:04:00+02:00: Fixed Tkinter window pump and dialog display in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py) so folder picker opens properly in `--noconsole` mode; tuned heartbeat watchdog in [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py) to prevent premature timeouts; recompiled single-file binaries and deployed to `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T17:40:00+02:00: Registered explicit Windows `AppUserModelID` (`expo.curator.importer.v1` and `expo.curator.studio.v1`) and bound native `.ico` bitmap to all Tkinter dialog and progress windows in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py), [importer_app.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer_app.py), and [curator_app.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator_app.py); bundled `viewer/` assets into `Importer.exe` to guarantee icon resolution; refreshed `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T17:34:00+02:00: Added visual native Tkinter progress dialog window to [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py) displaying album name, filename, progress bar, percentage, and ingestion rate; switched to thread pool worker pool to avoid frozen process spawn deadlocks; extended [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py) browser watchdog grace period to 60s; rebuilt binaries and updated `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T17:28:00+02:00: Decoupled eager package imports in [__init__.py](file:///c:/Users/cromero/Desktop/expo/src/expo/__init__.py), [shared/__init__.py](file:///c:/Users/cromero/Desktop/expo/src/expo/shared/__init__.py), and [curator/__init__.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/__init__.py) fixing startup `ModuleNotFoundError: pandas/cv2`; replaced `sklearn.cluster.MiniBatchKMeans` with native `cv2.kmeans` in [color.py](file:///c:/Users/cromero/Desktop/expo/src/expo/shared/color.py), reducing `Importer.exe` from 121.9MB to 71.2MB and `Curator.exe` to 26.9MB; updated `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T17:19:00+02:00: Organized packaging scripts and testing utilities into dedicated [executables/](file:///c:/Users/cromero/Desktop/expo/executables/) directory ([build_executables.py](file:///c:/Users/cromero/Desktop/expo/executables/build_executables.py), [make_icons.py](file:///c:/Users/cromero/Desktop/expo/executables/make_icons.py), [test_run.py](file:///c:/Users/cromero/Desktop/expo/executables/test_run.py)) and updated documentation in [README.md](file:///c:/Users/cromero/Desktop/expo/README.md). Status: Done.

- 2026-10-07T17:18:00+02:00: Optimized binary sizes (Curator.exe reduced from ~180MB to 29.9MB, Importer.exe to 116.2MB), added in-app 'Exit App' shutdown button and 4-second heartbeat background watchdog auto-shutdown in [viewer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/curator/viewer.py), [state.js](file:///c:/Users/cromero/Desktop/expo/viewer/js/state.js), and [index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html), generated cross-browser Sol de Mayo favicon fallback icons ([favicon.ico](file:///c:/Users/cromero/Desktop/expo/viewer/favicon.ico), [favicon.png](file:///c:/Users/cromero/Desktop/expo/viewer/favicon.png)) in [make_icons.py](file:///c:/Users/cromero/Desktop/expo/executables/make_icons.py), rebuilt binaries, and refreshed `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T15:13:10+02:00: Designed and embedded custom multi-resolution Windows icons into standalone binaries (Gallery Frame for `Curator.exe` and Photo Stack for `Importer.exe`) via [make_icons.py](file:///c:/Users/cromero/Desktop/expo/make_icons.py) and [build_executables.py](file:///c:/Users/cromero/Desktop/expo/build_executables.py), preserving Sol de Mayo exclusively on the browser tab, and updated `C:\Users\cromero\Desktop\standalone\`. Status: Done.

- 2026-10-07T15:00:30+02:00: Created custom Uruguay Sun of May (*Sol de Mayo*) vector SVG favicon ([favicon.svg](file:///c:/Users/cromero/Desktop/expo/viewer/favicon.svg)) and linked in [index.html](file:///c:/Users/cromero/Desktop/expo/viewer/index.html) across all branches. Status: Done.


- 2026-10-07T14:58:45+02:00: Converted `Importer.exe` to pure GUI dialogs (native info popup + File Explorer Browse dialog + completion messagebox) with `--noconsole` in [importer.py](file:///c:/Users/cromero/Desktop/expo/src/expo/importer/importer.py) and [build_executables.py](file:///c:/Users/cromero/Desktop/expo/build_executables.py), updated [README.md](file:///c:/Users/cromero/Desktop/expo/README.md), rebuilt, and updated `C:\Users\cromero\Desktop\standalone\`. Status: Done.


- 2026-10-07T14:47:45+02:00: Configured `--noconsole` flag in [build_executables.py](file:///c:/Users/cromero/Desktop/expo/build_executables.py) for `Curator.exe` to suppress the black CMD terminal window, rebuilt, and updated `C:\Users\cromero\Desktop\standalone\Curator.exe`. Status: Done.


- 2026-10-07T14:38:00+02:00: Copied standalone binaries `Curator.exe` and `Importer.exe` to `C:\Users\cromero\Desktop\standalone\`. Status: Done.


- 2026-10-07T14:37:45+02:00: Added `*.spec` and `uv.lock` to [.gitignore](file:///c:/Users/cromero/Desktop/expo/.gitignore) and cleaned transient packaging artifacts. Status: Done.


- 2026-10-07T14:35:50+02:00: Documented standalone USB executable distribution, automatic directory bootstrapping, build commands, and script references in [README.md](file:///c:/Users/cromero/Desktop/expo/README.md) (commit `ed0bfa3`). Status: Done.


- 2026-10-07T14:33:30+02:00: Renamed `Import.bat` to `Importer.bat` across all repository branches (`feature/standalone-executable`, `feature/performance-parallelization`, and `main`). Status: Done.


- 2026-10-07T14:30:30+02:00: Built and verified standalone Windows binaries for `Curator.exe` and `Importer.exe` in both `onefile` and `onedir` formats with shared runtime path resolution ([paths.py](file:///c:/Users/cromero/Desktop/expo/src/expo/shared/paths.py)), static viewer asset bundling, and automatic folder bootstrapping on launch (commit `6d53a57`). Status: Done.

- 2026-10-07T14:16:45+02:00: Created branch `feature/standalone-executable` to implement and evaluate one-file and one-dir portable Windows distribution bundles with automatic directory bootstrap. Status: Done.


# Performance & Parallelization
> **Target:** c:/Users/cromero/Desktop/expo (branch: feature/performance-parallelization)

- 2026-10-07T14:14:00+02:00: Implemented dynamic on-demand web thumbnail generation and disk caching in `viewer.py` with in-memory path indexing and long-lived browser caching headers; enlarged Photo Gallery List mode thumbnail images to 96x72px (commit `55cf496`); bumped cache buster to v=20261007bc. Status: Done.

- 2026-10-07T14:08:00+02:00: Enlarged Photo Gallery List mode thumbnail images to 84x64px across the 6-column grid with calibrated card padding and tag badges (commit `9df4388`); bumped cache buster to v=20261007bb. Status: Done.

- 2026-10-07T14:07:00+02:00: Expanded Photo Gallery List mode to a 6-column grid (`repeat(6, minmax(0, 1fr))`) and enlarged thumbnail images to 60x46px (commit `f837361`); bumped cache buster to v=20261007ba. Status: Done.

- 2026-10-07T14:06:00+02:00: Switched Photo Gallery List mode to a 5-column grid (`repeat(5, minmax(0, 1fr))`) and filtered tag badges to display strictly album tags, excluding all scene, color, and geometric sub-labels (commit `47bdad2`); bumped cache buster to v=20261007az. Status: Done.

- 2026-10-07T14:04:00+02:00: Configured Photo Gallery List mode into a 4-column grid (`repeat(4, minmax(0, 1fr))`) showing enlarged 58x44px preview icons and exclusively album tags (commit `6d49568`); bumped cache buster to v=20261007ay. Status: Done.

- 2026-10-07T14:02:00+02:00: Enlarged Analytics List mode charts (`min-height: 310px; max-height: 330px;`) to cover full vertical viewport at 80% zoom, and transformed Photo Gallery List mode into a 3-column grid with enlarged 64x50px thumbnail icons and streamlined tags (commit `3690950`); bumped cache buster to v=20261007ax. Status: Done.

- 2026-10-07T13:58:00+02:00: Reverted custom CSS zoom overrides and padding reductions from `base.css`, restoring original crisp default typography (`font-size: 16px`) and spacing (commit `d9eef23`); bumped cache buster to v=20261007av. Status: Done.

- 2026-10-07T13:56:00+02:00: Calibrated layout typography (`font-size: 14px`), compacted header & toolbar vertical padding, and calibrated 4x2 Analytics List chart wrappers (`140px-155px`) so all 8 charts fit on a single screen with zero horizontal and zero vertical scroll at 100% browser zoom (commit `f4bc4ad`); bumped cache buster to v=20261007au. Status: Done.

- 2026-10-07T13:53:00+02:00: Applied `zoom: 0.80` and `font-size: 13.5px` directly to root `html` element so that default 100% browser zoom displays at 80% without manual browser zoom-out; updated master style loader cache busters to v=20261007at (commit `26e7072`). Status: Done.

- 2026-10-07T13:52:00+02:00: Enabled radial scale circumference tick numbers on Color Wheel, removed numbers from inside the color slices, and configured legend to display in Large mode while staying hidden in List mode (commit `215ab38`); bumped cache buster to v=20261007as. Status: Done.

- 2026-10-07T13:49:00+02:00: Calibrated default layout scale (`zoom: 0.80`) across `.app-layout` and expanded 4x2 Analytics List chart wrappers (`min-height: 200px; max-height: 220px;`) to fully occupy vertical viewport with zero vertical scroll (commit `30c6dfb`); bumped cache buster to v=20261007ap. Status: Done.

- 2026-10-07T13:47:00+02:00: Removed text legend on Color Wheel chart in Image Analytics to expand chart area and eliminate text clipping; refined orientation and shape legends for compact 4x2 List view (commit `0368b48`); bumped cache buster to v=20261007ao. Status: Done.

- 2026-10-07T13:45:00+02:00: Calibrated default layout scale (`zoom: 0.85`) across app layout and configured Image Analytics List view into a compact 4-column x 2-row panoramic grid (125px-140px height) with zero horizontal scroll (commit `8ef0290`); bumped cache buster to v=20261007an. Status: Done.

- 2026-10-07T13:37:00+02:00: Parallelized 4K PDF booklet generator using `ThreadPoolExecutor` across CPU cores, implemented dirty-state non-blocking DOM tab switching, and deferred Chart.js execution using `requestAnimationFrame`; bumped cache buster to v=20261007am. Status: Done.

- 2026-10-07T13:34:00+02:00: Committed parallel multi-core ProcessPoolExecutor ingestion and sub-classification (commit `84a606a`) across all CPU cores. Status: Done.

- 2026-10-07T13:33:00+02:00: Committed independent performance optimizations (commit `3cda97e`): multi-threaded `ThreadingTCPServer` on port 8095, in-memory catalog caching with mtime-invalidation, progressive chunked gallery rendering, and debounced search. Status: Done.

- 2026-10-07T13:22:30+02:00: Created development branch `feature/performance-parallelization`, preserved PROPOSAL.md in the new branch, and removed PROPOSAL.md from main branch. Status: Done.

# Project Start

- 2026-10-07T13:17:00+02:00: Standardized saved sets navigation URL hash to `#savedSets` with full bidirectional support for `#saved` and `#savedSets` across tab switches and page reloads; bumped cache buster to v=20261007aj. Status: Done.

- 2026-10-07T13:15:00+02:00: Committed and pushed changes to main (commit e887ad9): Exhibition Wall physical rulers & metric calibration, dynamic portrait/landscape standard sizes, uncropped 1:1 natural sizing, Ultra-HD 3x 2-page PDF booklet export, and full page reload state persistence across tabs and Exhibition Wall Studio. Status: Done.

- 2026-10-07T13:12:00+02:00: Restored exact 2-page spread client capture with typography tags and high-resolution 3x scale in saved-canvases.js, and implemented full reload persistence for active tabs and Exhibition Wall Studio in state.js; bumped cache buster to v=20261007ai. Status: Done.

- 2026-10-07T13:07:00+02:00: Upgraded PDF exports to prioritized backend master generator producing 4K (3840x2400) 300 DPI multi-page spreads directly from original raw photo files with Lanczos resampling; bumped cache buster to v=20261007ah. Status: Done.

- 2026-10-07T13:05:00+02:00: Calibrated 'Original 1:1' natural mode to 100% exact full fit without padding (pan slack = 1.0) and auto-synchronized frame dimensions to true photo aspect ratio on image load; bumped cache buster to v=20261007ag. Status: Done.

- 2026-10-07T13:04:00+02:00: Fixed portrait orientation detection in wall-studio.js using natural image aspect ratio (`_natAspect`), rotation state, and metadata, dynamically refreshing size dropdown options upon image load and rotation; bumped cache buster to v=20261007af. Status: Done.

- 2026-10-07T13:00:00+02:00: Added dynamic orientation-aware standard size options for vertical (20x30, 30x40, 40x50, 45x60, 50x70, 30x60, 30x90) and landscape photos in Exhibition Wall; bumped cache buster to v=20261007ae. Status: Done.

- 2026-10-07T12:58:00+02:00: Fixed natural orientation sizing in wall-studio.js so portrait images (2:3) scale to 30x45cm matching the physical print area of landscape images (45x30cm); bumped cache buster to v=20261007ad. Status: Done.

- 2026-10-07T12:55:00+02:00: Updated Exhibition Wall default layout to initialize all unsaved sets in 'Original 1:1' (natural) proportions using each photo's true uncropped aspect ratio; bumped cache buster to v=20261007ac. Status: Done.

- 2026-10-07T12:51:00+02:00: Fixed Exhibition Wall scale calibration in wall-studio.js: tied getPhysicalPxPerCm directly to wallCanvasBoard height (excluding 28px bottom ruler), ensuring 60x30cm frames align precisely with 0.60m width and 0.30m height ticks; bumped cache buster to v=20261007ab. Status: Done.

- 2026-10-07T12:46:00+02:00: Reordered action buttons in Saved Sets and Saved Canvases cards, placing the Export/Exported button at the leftmost position; bumped cache buster to v=20261007aa. Status: Done.

- 2026-10-07T12:43:00+02:00: Replaced horizontal arrow text tag with physical metric rulers on vertical left (0 to 2.00m) and horizontal bottom edges with tick marks and metric labels; bumped cache buster to v=20261007z. Status: Done.

- 2026-10-07T12:38:00+02:00: Calibrated Exhibition Wall to 2.00m physical height reference and unified frame sizes to exact centimeter metrics (20x20cm, 30x20cm, 60x30cm, etc.); bumped cache buster to v=20261007y. Status: Done.

- 2026-10-07T12:35:00+02:00: Completed full visual re-indexing of all 476 photos via downsampled Hough transform heuristics in importer.py; scene tags finalized (Urban: 203, Architecture: 154, Nature: 90, Abstract: 94, Lowlight: 7). Status: Done.

- 2026-10-07T12:30:00+02:00: Calibrated scene classification heuristics in importer.py requiring orthogonal building geometry (>=18-30 structural line grids); re-indexed catalog tags and bumped cache buster to v=20261007w. Status: Done.

- 2026-10-07T12:25:00+02:00: Configured Photo Gallery List mode into a responsive 2-column grid of dense rows with compact thumbnails and micro-tags; bumped cache buster to v=20261007v. Status: Done.

- 2026-10-07T12:23:00+02:00: Adjusted Image Analytics List mode to a strict vertical-only 2-column compact layout with zero horizontal overflow (`width: 100%`, `min-width: 0`); bumped cache buster to v=20261007u. Status: Done.

- 2026-10-07T12:22:00+02:00: Restored generous 2-column layout for Large mode in Image Analytics; configured List mode into a miniature 4-column compact dashboard (140px height) and auto-dispatched Chart.js resize triggers; bumped cache buster to v=20261007t. Status: Done.

- 2026-10-07T12:19:00+02:00: Enabled universal List view mode support in Image Analytics (compact single-column stream) and Photo Gallery (dense row table view with micro-tags); synchronized state.js panel IDs; bumped cache buster to v=20261007s. Status: Done.

- 2026-10-07T12:17:00+02:00: Added drag-and-drop rearrangement to Image Analytics cards with grab handles, visual drop indicators, and persistent layout storage in localStorage; bumped cache buster to v=20261007r. Status: Done.

- 2026-10-07T12:14:00+02:00: Upgraded Time of Day Breakdown to a continuous 24-hour diurnal spline area curve (00:00 to 23:00) with dynamic multi-stop linear gradient shading; bumped cache buster to v=20261007q. Status: Done.

- 2026-10-07T12:12:00+02:00: Replaced Tonal Key, Saturation, and Curatorial Strategy charts with EXIF metadata-driven charts (Shot Configuration Distribution [Aperture & Focal Length], Time of Day Breakdown [24h Diurnal cycle], and Capture Timeline & Dates); re-indexed catalog with EXIF and bumped cache buster to v=20261007p. Status: Done.

- 2026-10-07T01:11:00+02:00: Replaced Harmonic Sequence Flow chart with Color Saturation & Vibrancy Profile bar chart categorizing images across Monochrome, Muted, Balanced, Deep Rich, and High Vibrancy; bumped cache buster to v=20261007o. Status: Done.

- 2026-10-07T01:07:00+02:00: Sorted Book Harmonic Sequence Flow strictly by chromatic rainbow spectrum (0° Red -> 60° Yellow -> 120° Green -> 180° Cyan -> 240° Blue -> 300° Magenta -> 360° Red) with dynamic gradient area fills; bumped cache buster to v=20261007n. Status: Done.

- 2026-10-07T01:05:00+02:00: Upgraded Book Harmonic Sequence Flow chart into a continuous line graph with a dynamic multi-stop linear gradient shaded area fill reflecting the actual color flow across the booklet sequence; bumped cache buster to v=20261007m. Status: Done.

- 2026-10-07T01:04:00+02:00: Upgraded Book Harmonic Sequence Flow chart into a continuous chromatic color ribbon rendering actual HSL palette tones and overlaying the brightness trajectory; bumped cache buster to v=20261007L. Status: Done.

- 2026-10-07T01:03:00+02:00: Added Tag Filter (album selector) to Image Analytics tab header toolbar, dynamically recalculating and rendering all 8 analytics charts for the selected tag; bumped cache buster to v=20261007k. Status: Done.

- 2026-10-07T01:00:00+02:00: Added 4 new analytics plots to Image Analytics (Scene & Subject Breakdown, Exposure & Tonal Key Distribution, Book Harmonic Sequence Flow, Curatorial Strategy Composition); bumped cache buster to v=20261007j. Status: Done.

- 2026-10-07T00:58:00+02:00: Formatted Tag Overlap Breakdown bar chart labels in clean Title Case (Exhibition Guru, Fidel, Selection, Mini); bumped cache buster to v=20261007i. Status: Done.

- 2026-10-07T00:57:00+02:00: Standardized shape classification across pipeline, catalogs, filters, and analytics into 4 intuitive categories (Horizontal, Vertical, Panoramic, Square); 0-count Square automatically hidden until present; bumped cache buster to v=20261007h. Status: Done.

- 2026-10-07T00:54:00+02:00: Cleaned up 7 legacy test screenshot thumbnails from images/thumbnails/. Status: Done.

- 2026-10-07T00:53:00+02:00: Calibrated monochrome detection score to precisely categorize the 30 clean grayscale/B&W photos; re-indexed catalog; bumped cache buster to v=20261007g. Status: Done.

- 2026-10-07T00:48:00+02:00: Calibrated balanced monochrome detection (dominant saturation <= 5% and relative RGB spread <= 5%), classifying genuine 65 black-and-white / neutral grayscale photos into Monochrome; bumped cache buster to v=20261007f. Status: Done.

- 2026-10-07T00:47:00+02:00: Calibrated monochrome classification threshold in src/expo/shared/color.py to strict grayscale (<4% saturation); re-indexed catalog into true chromatic hue buckets (Blue, Orange, Red, Green, Purple, Yellow); bumped cache buster to v=20261007e. Status: Done.

- 2026-10-07T00:44:00+02:00: Dynamically excluded all 0-photo categories across Color, Shape, Orientation, and Tag charts in Image Analytics; bumped cache buster to v=20261007d. Status: Done.

- 2026-10-07T00:42:00+02:00: Upgraded Geometric Shape Complexity bar chart to cross-tabulate the 5 geometric shapes (Landscape, Portrait, Square, Vertical, Panoramic) with stacked complexity tiers; bumped cache buster to v=20261007c. Status: Done.

- 2026-10-07T00:41:00+02:00: Deleted temporary backup branches locally and on origin; main is the sole clean branch. Status: Done.

- 2026-10-07T00:39:00+02:00: Backed up old branches to backup-simplified-booklet-20261007 and backup-old-main-20261007 (local & origin); unified and promoted working tree to main; removed obsolete simplified-booklet remote. Status: Done.

- 2026-10-07T00:36:00+02:00: Authored PROPOSAL.md defining multi-core ProcessPoolExecutor parallelization architecture and benchmarks for 200+ GB / 50k photo libraries. Status: Done.

- 2026-10-07T00:35:00+02:00: Filtered Tag Overlap Breakdown bar chart in Image Analytics to strictly include primary album/collection tags, excluding shape, color, and scene sub-labels; bumped cache buster to v=20261007b. Status: Done.

- 2026-10-07T00:32:00+02:00: Started Expo Curator backend viewer server on port 8085; verified HTTP 200 response on localhost:8085. Status: Done.

- 2026-10-07T00:30:00+02:00: Fixed photo action buttons (reorder left/right, 90-deg rotate, harmonious swap, gallery picker modal) across Generated and Saved Sets; added deletion/exclusion confirmation prompts; bumped cache buster to v=20261007a. Status: Done.

- 2026-10-06T21:34:00+02:00: Documented 3D exhibition wall trials, technical findings, and WebGL recommendations in README.md; removed docs/ and pushed to simplified-booklet. Status: Done.

- 2026-10-06T21:32:00+02:00: Reverted 3D exhibition wall experiment commits (e9f9953, 2f0c389, b577c47) back to clean commit a17cd94 and force-pushed simplified-booklet branch per user request. Status: Done.

- 2026-10-06T21:18:00+02:00: Fixed full-bleed canvas thumbnail in List view by removing forced padding and setting height/width to 100% on .layout-bleed-single; bumped cache buster to v=20261006bm. Status: Done.

- 2026-10-06T21:16:00+02:00: Replaced toolbar buttons with "📂 Export Complete Booklet PDF" in Saved Canvases and "📂 Export All Sets to Disk" in Saved Sets; bumped cache buster to v=20261006bl. Status: Done.

- 2026-10-06T21:10:00+02:00: Fixed "Open Containing Folder" across Saved Canvases and Saved Sets by implementing os.startfile with non-blocking explorer fallback and restarted backend server. Status: Done.

- 2026-10-06T21:04:00+02:00: Fixed vertical image distortion during PDF generation by converting img tags to true aspect-ratio background-image cover layers inside html2canvas onclone callback; bumped cache buster to v=20261006bk. Status: Done.

- 2026-10-06T20:52:00+02:00: Removed min-height override on .spread-viewport and made layout slot heights proportional to preserve strict aspect-ratio geometry without vertical distortion; bumped cache buster to v=20261006bj. Status: Done.

- 2026-10-06T20:00:00+02:00: Configured "👁️ View" button to display strictly in List mode and remain hidden in Large mode across all sections; bumped cache buster to v=20261006ba. Status: Done.

- 2026-10-06T19:58:00+02:00: Added "👁️ View" button across all Canvases (Studio & Saved) and Sets (Generator & Saved) in List view to instantly switch into Large mode and smoothly scroll to the chosen item; bumped cache buster to v=20261006az. Status: Done.

- 2026-10-06T19:54:00+02:00: Removed Small view mode in favor of a clean 2-way Large / List toggle; fixed Canvas thumbnail text overlay bleed in List view; bumped cache buster to v=20261006ay. Status: Done.

- 2026-10-06T19:50:00+02:00: Consolidated Photo Sets toolbar into a single line: placed "Generate New Full Set" with emerald green active "3-Photo" / "5-Photo" toggles on the left and curatorial strategy/tag/label filters on the right; bumped cache buster to v=20261006ax. Status: Done.

- 2026-10-06T19:48:00+02:00: Moved universal view mode switcher (Large, Small, List) to the right side of the main navigation tab bar, synchronizing view mode globally across all panels; bumped cache buster to v=20261006aw. Status: Done.

- 2026-10-06T19:45:00+02:00: Simplified set group buttons to "3-Photo" / "5-Photo" and aligned view mode toggles (Large, Small, List) to the far right of Line 2 in the Photo Sets toolbar; bumped cache buster to v=20261006av. Status: Done.

- 2026-10-06T19:43:00+02:00: Added Large, Small (compact grid), and List (dense summary) view mode toggles across Booklet & Canvases, Saved Canvases, Photo Sets, and Saved Sets with persistent state across browser sessions; bumped cache buster to v=20261006au. Status: Done.

- 2026-10-06T19:39:00+02:00: Fixed OpenCV imwrite compression parameters in importer.py to adapt dynamically by file extension (.jpg, .png, .webp), eliminating OpenCV unsupported key warnings on PNG/non-JPEG imports. Status: Done.

- 2026-10-06T19:36:00+02:00: Filtered dynamic Tag Filter dropdowns to only display primary album and collection tags (Exhibition Guru, Fidel, Mini, Selection, etc.), excluding fine-grained shape, color, and scene sub-labels; bumped cache buster to v=20261006at. Status: Done.

- 2026-10-06T19:34:00+02:00: Fixed BASE_DIR path resolution in src/expo/curator/viewer.py to accurately resolve repo root (parents[3]), restoring full image catalog (476 photos) and dynamic tag loading across all views. Status: Done.

- 2026-10-06T19:30:00+02:00: Transitioned to dynamic multi-catalog architecture: removed monolithic full_catalog files, configured importer and viewer to write and load per-album catalogs in images/catalogs/*.json on the fly, dynamically populated dropdown filters, and adapted Analytics charts for live multi-catalog updates; bumped cache busters. Status: Done.

- 2026-10-06T19:19:00+02:00: Silenced unique ID badge display (`.canvas-spread-id-tag`, `.canvas-id-badge`) from canvas spread and toolbar while keeping underlying identifier data models intact for future activation; bumped cache busters. Status: Done.

- 2026-10-06T19:15:00+02:00: Fixed unique ID badge rendering across all 20 layout templates in Booklet & Canvases and Saved Canvases (displayed both in toolbar row 2 and directly at the bottom right of each canvas viewport); bumped cache busters. Status: Done.

- 2026-10-06T19:11:00+02:00: Added unique identifier badge (`.canvas-spread-id-tag`) at the bottom right of each canvas in Booklet & Canvases and Saved Canvases using the matching Courier Prime typographer font; bumped script/CSS cache busters. Status: Done.

- 2026-10-06T19:07:00+02:00: Added active tab persistence across page reloads and browser sessions using URL hash and localStorage; bumped script cache busters. Status: Done.

- 2026-10-06T19:05:00+02:00: Refined saved canvas modification confirmation message to explicitly state that the original saved canvas remains unchanged and a new modified canvas will be created. Status: Done.

- 2026-10-06T19:03:00+02:00: Protected Saved Canvases from unintended modification: added confirmation dialog ("Do you want to create a copy of this canvas?") when modifying saved canvases, detached edited canvases as unsaved copies, and removed auto-syncing mutations; bumped script cache busters. Status: Done.

- 2026-10-06T18:57:00+02:00: Fixed Curator.bat launch target to `expo.curator.viewer` to resolve server launch failure on port 8085. Status: Done.

- 2026-10-06T18:54:00+02:00: Fixed CSV export in importer.py by unifying fieldnames across heterogeneous catalog entries and stringifying nested structures. Status: Done.

- 2026-10-06T18:52:00+02:00: Fixed NameError in importer.py (`existing_manifest` removed) and cast OpenCV JPEG quality parameter in thumbnail generation. Status: Done.

- 2026-10-06T17:14:00+02:00: Reorganized Saved Canvases card toolbar into 2 rows (full-width title on Line 1; badges and right-aligned action buttons on Line 2); prioritized canvas.title strictly in spread text metadata tag; configured modifications (crop, zoom, title) to generate distinct canvas entities preserving prior versions; bumped index.html cache busters. Status: Done.
- 2026-10-06T17:06:00+02:00: Preserved and restored previous crop window position (objPosX, objPosY) and zoom scale (down to 0.5x) when re-opening photos in Crop & Framing Viewer; bumped index.html cache buster. Status: Done.
- 2026-10-06T17:04:00+02:00: Moved action buttons (Export, Save as PDF, Duplicate Canvas, Remove) in Saved Canvases card headers to the right using flex-wrap and auto-margin; bumped index.html cache buster. Status: Done.
- 2026-10-06T16:52:00+02:00: Resolved white margin edge clipping by replacing translate offsets with CSS `object-position: {x}% {y}%` percentage mapping; photo cover fills the frame with 0 white gaps regardless of crop position; bumped index.html cache busters. Status: Done.
- 2026-10-06T15:36:00+02:00: Resolved crop exploration freedom (1.35x cover buffer with full pan mobility without edge clipping/white gaps); upgraded 'Swap Photos' to cycle complete permutations (N! factorial combinations); expanded set/canvas title inputs to full width; implemented symmetrically centered circle overlap across double-page spreads; expanded layout library to 20 distinct presets across 1-5 photos. Status: Done.
- 2026-10-06T15:24:00+02:00: Created branch `simplified-booklet` and implemented simplified Booklet & Canvases Studio: each spread selects saved 3/5 photo sets inheriting RGB curves; 12 generous layouts (1–5 photos) with geometric shape masks; fixed frames with pan/crop boundary clamping; background color picker (default #FFFFFF); Courier Prime typographer font; top-right set/photo description tag (removed bottom folios); swap permutation cycling; cleared saved canvases per user request (backed up to history). Status: Done.
- 2026-10-06T15:00:00+02:00: Implemented double-click to open RGB Curves Studio on canvas photos in Booklet & Canvases and Saved Canvases; generalized color target handling and SVG filters. Status: Done.
- 2026-10-06T14:44:45+02:00: Reorganized Canvas Studio toolbar into 2 clean lines: Line 1 (Title, Layout, Frame Shape, Save Canvas) and Line 2 (Move/Crop toggle, Add/Toggle Text, Editorial Font, Background Color, Add Frame, Add Solid, Solid Shape preset, Reset Frames, Swap Photos). Status: Done.
- 2026-10-06T14:07:30+02:00: Created 3 comprehensive git commits (modular backend, modular viewer frontend, consolidated catalogs & saved collections) and pushed cleanly to origin/main. Status: Done.
- 2026-10-06T14:03:00+02:00: Completed catalog consolidation: created images/full_catalog.json, images/full_catalog.csv, and images/catalogs/exhibition_guru.json; removed output/catalog.* and images/tags_manifest.json; updated viewer.py, classifier.py, importer.py, and pipeline.py to use the unified master catalog structure. Status: Done.
- 2026-10-06T12:11:00+02:00: Reverted human scale figure and 3D perspective mode from Exhibition Wall across index.html, wall-studio.js, and wall-studio.css per user decision, restoring clean studio whiteboard. Status: Done.
- 2026-10-06T12:06:00+02:00: Added 1.90m Human Reference Figure to Exhibition Wall (architectural curator silhouette with 1.78m eye-level datum line and horizontal floor dragging); added interactive 3D Perspective View with viewer distance (1.4m–6.0m) and composition hanging height (1.0m–2.0m) sliders. Status: Done.
- 2026-10-06T12:02:00+02:00: Moved 'Generate New Full Set' to the far left in Line 1 across both Booklet & Canvases Studio and Photo Sets tabs; in Canvases tab it is immediately followed by 'Add New 2-Page Canvas'. Status: Done.
- 2026-10-06T12:00:00+02:00: Redesigned Photo Sets toolbar into 2 lines: Line 1 right with 'Generate New Full Set'; Line 2 with 3/5 Triptych group, 'Curatorial Strategy', 'Tag Filter', and newly added 'Sub-label Filter' (Shape, Color, Scene). Status: Done.
- 2026-10-06T11:58:00+02:00: Positioned 'Add New 2-Page Canvas' on the left in green, and 'Generate New Full Set' on the right in orange (.btn-primary) on Line 1 of Booklet & Canvases Studio toolbar. Status: Done.
- 2026-10-06T11:57:00+02:00: Reorganized Booklet & Canvases Studio toolbar into 2 clean lines: Line 1 right with 'Add New 2-Page Canvas' and 'Generate New Full Set'; Line 2 with all selectors ('Populate by Hue', 'Booklet Format', 'Editorial Font', 'Photo Shapes'); removed 'Export Manifest'. Status: Done.
- 2026-10-06T11:50:00+02:00: Consolidated photo storage: renamed images/processed to images/exhibition_guru, removed empty images/unprocessed, kept catalog analytics in output/, and upgraded explorer launcher to cmd shell dispatch with path return. Status: Done.
- 2026-10-06T11:47:00+02:00: Removed redundant 'Export Booklet PDF' button from Saved Canvases header toolbar, leaving 'Open Containing Folder' and 'View Metadata' identical to Saved Sets. Status: Done.
- 2026-10-06T11:46:00+02:00: Fixed 'Open Containing Folder' action: routed 'saved_canvases' correctly to output/saved_booklet_canvases, switched to subprocess.Popen(explorer.exe) for reliable Windows desktop shell execution, and unified sets caller. Status: Done.
- 2026-10-06T11:42:00+02:00: Removed 'Edit in Studio' from Saved Canvases card action bar; strictly retained 'Export / Exported', 'Save as PDF', 'Duplicate Canvas', and 'Remove'. Status: Done.
- 2026-10-06T11:41:00+02:00: Standardized Saved Canvases action buttons to match Sets: 'Export / Exported', 'Save as PDF', 'Duplicate Canvas' (with deep copy), 'Edit in Studio', and 'Remove'. Status: Done.
- 2026-10-06T11:37:00+02:00: Moved individual 'Export / Exported' toggle button to the leftmost position on cards (to the left of 'Exhibition Wall' in Saved Sets, and to the left of 'Edit in Studio' in Saved Canvases). Status: Done.
- 2026-10-06T11:35:00+02:00: Added deletion confirmation prompts before removing saved sets, saved canvases, or photos; added removals audit trail (output/history/removals_audit.jsonl) logging full item payloads on deletion for recovery. Status: Done.
- 2026-10-06T11:32:00+02:00: Recovered missing saved sets (Triptych_CHROMATIC_blue_#3 and Triptych_CHROMATIC_red_#1) from Git HEAD into output/saved_sets.json; implemented automatic timestamped history snapshots in output/history/saved_sets_history/ and output/history/saved_canvases_history/ on every save. Status: Done.
- 2026-10-06T11:26:00+02:00: Added individual 'Export / Exported' toggle button to each Saved Set and Saved Canvas; implemented tablet-ready PDF export backend (/api/export_canvases_pdf) for full booklet and individual canvases. Status: Done.

- 2026-10-06T11:15:30+02:00: Replaced 'Download JSON Manifest' with '📋 View Metadata' in both Saved Canvases and Saved Photo Sets; added in-app modal inspector with formatted JSON viewer, 'Copy JSON' and 'Download' actions. Status: Done.

- 2026-10-06T11:05:30+02:00: Standardized manifest download button across both Saved Canvases and Saved Photo Sets to '💾 Download JSON Manifest'. Status: Done.

- 2026-10-06T11:01:30+02:00: Added 'Open Containing Folder' button to Saved Canvases; exports booklet spreads with manifests and high-res images to output/saved_booklet_canvases/ and launches Windows File Explorer. Status: Done.

- 2026-10-06T10:58:00+02:00: Changed Saved Exhibition Sets export button to 'Open Containing Folder'; added backend handler to sync photos to output/saved_exhibition_sets/ and launch Windows File Explorer natively. Status: Done.

- 2026-10-06T10:34:30+02:00: Audited all past user complaints across conversation history: confirmed boundary edge clamping, 1.0x min zoom, newest-first saved orders, and crop panning; added Collection tag selector and sub-shapes filter to Photo Gallery. Status: Done.
- 2026-10-06T10:32:00+02:00: Removed redundant Classify.bat and streamlined workflow so Import.bat is the sole ingestion and classification launcher; updated README.md. Status: Done.
- 2026-10-06T10:31:00+02:00: Inherited active Tag Filter as default collection for all slots in newly generated sets, and moved the slot selector control bar cleanly outside and above the photo frames so photos remain completely unobstructed. Status: Done.
- 2026-10-06T10:28:00+02:00: Added folder selection menu to Import.bat / importer.py with native Windows File Explorer browse dialog, interactive console drive/folder tree navigator, and manual path fallback; updated README.md. Status: Done.
- 2026-10-06T10:25:30+02:00: Added interactive scope menu and incremental mode to Classify.bat (option 1: process only unclassified/new photos instantly; option 2: specific label; option 3: full catalog force re-scan); updated README.md. Status: Done.
- 2026-10-06T10:22:30+02:00: Added Classify.bat and src/expo/importer/classifier.py to extract sub-labels (shape: vertical, portrait, square, landscape, panoramic; dominant colors; scenes: people, urban, architecture, nature, lowlight, abstract); added per-slot hierarchical collection + sub-label selector bars with targeted random swap 🔀 in Photo Sets studio. Status: Done.
- 2026-10-06T10:17:30+02:00: Replaced IMPORT.md with comprehensive README.md prioritizing non-obvious workflows (in-place external drive importing, move vs. crop panning modes, boundary clamping math, real-time 4-in-1 curves and presets, fixed aspect ratio spreads). Status: Done.
- 2026-10-06T10:16:30+02:00: Reorganized src/expo into dedicated submodules: expo.curator (viewer, pipeline), expo.importer (external drive in-place ingestion), and expo.shared (color and shape extraction algorithms); updated Import.bat and viewer daemon. Status: Done.
- 2026-10-06T10:12:00+02:00: Created Import.bat, src/expo/importer.py, and IMPORT.md for in-place external drive photo importing with folder name condensation, lightweight local thumbnail caching (~50KB), and sub-label extraction (vertical, portrait, square, landscape, panoramic; dominant colors; people, urban, architecture, nature, lowlight, abstract); updated viewer to serve thumbnails. Status: Done.
- 2026-10-06T10:06:00+02:00: Migrated all 'filtered' tags to 'exhibition_guru' across images/tags_manifest.json, output/catalog.json, output/catalog.csv, output/saved_sets.json, viewer/index.html, and viewer/js/analytics.js. Status: Done.
- 2026-10-06T09:57:30+02:00: Removed 'Intelligent' from Auto-Correction label and refined layout into 3 balanced rows (row 1: 3-column presets Tone/Balance/Film S; row 2: styled custom preset selector with apply button; row 3: save preset and reset auto). Status: Done.
- 2026-10-06T09:54:00+02:00: Added Custom preset dropdown menu (Custom 1, Custom 2, Custom 3, etc.) in row 1; created dedicated row 2 with 'Save Preset' and restored 'Reset Auto' button; populated dynamically from presets/color_presets.json. Status: Done.
- 2026-10-06T09:50:00+02:00: Created presets/ folder with presets/color_presets.json; made auto-corrections noticeably more aggressive (2% tone stretch, 85% color balance, deep contrast film S-curve); added 'Personal Signature' button and 'Save as Preset' functionality; added /api/color_presets endpoint to viewer backend. Status: Done.
- 2026-10-06T09:42:00+02:00: Upgraded spline curve lookup from 64 to 256 continuous samples and applied radius-4 Gaussian kernel, eliminating bin teeth/comb gaps for a continuous distribution curve. Status: Done.
- 2026-10-06T09:40:00+02:00: Fixed missing intermediate output variable references (outR, outG, outB, outLuma) in getTransformedHistogram, resolving the 'Loading distribution...' hang. Status: Done.
- 2026-10-06T09:37:00+02:00: Applied bilinear splatting and Gaussian envelope kernel to transformed histogram, rendering smooth continuous curves without comb gaps or discrete bin spikes. Status: Done.
- 2026-10-06T09:35:00+02:00: Made Exposure & Color Distribution histogram fully dynamic, continuously transforming and updating its 256-bin curves in real-time as RGB spline points, sliders, or auto-corrections change. Status: Done.
- 2026-10-06T09:28:30+02:00: Removed redundant 'Reset Curve to Linear' from modal header and moved 'Apply & Close' to the top of the right-side curves sidebar. Status: Done.
- 2026-10-06T09:27:00+02:00: Added 4-in-1 real-time exposure & color distribution histogram (Luma + RGB channels) and 3 intelligent Auto-Correction criteria (Auto Tone dynamic stretch, Auto Balance gray-world neutralizer, Film S-Curve) with Reset Auto button in Color Curves Studio. Status: Done.
- 2026-10-06T09:23:00+02:00: Cleaned up empty leftover directories src/images and src/output; retained standard src/expo Python package layout. Status: Done.
- 2026-10-06T09:18:00+02:00: Modularized viewer client into dedicated submodules (js/state.js, js/booklet.js, js/saved-canvases.js, js/sets.js, js/analytics.js, js/gallery.js, js/wall-studio.js, js/color-curves.js) and split style.css into viewer/css/ (base.css, booklet.css, sets-gallery.css, wall-studio.css, color-curves.css); created viewer/ARCHITECTURE.md. Status: Done.
- 2026-10-06T09:12:00+02:00: Added boundary clamp logic (clampCanvasFraming) to Canvas Studio and Saved Canvases drag and wheel zoom handlers, ensuring photos never pull away from frame edges. Status: Done.
- 2026-10-06T08:49:30+02:00: Removed "Only" from Tag Filter options; restarted viewer on port 8085 after server restart. Status: Done.
- 2026-10-06T02:51:00+02:00: Crop fix round 2: wall photos measure real pixel ratio on load for cover sizing/pan limits; cache-busted app.js and style.css. Status: Done (pending user check).
- 2026-10-06T02:50:00+02:00: Saved Canvases and Saved Photo Sets now display newest first (display-only, stored order unchanged). Status: Done.
- 2026-10-06T02:48:30+02:00: Fixed wall crop panning: image now rendered at full cover size inside frame so dragging reveals hidden areas instead of shifting a pre-cropped box. Status: Done.
- 2026-10-06T02:46:30+02:00: Renamed tabs (Photo Sets, Saved Photo Sets, Booklet & Canvases, Saved Canvases, Image Analytics, Photo Gallery) with counts on Saved tabs and Gallery. Status: Done.
- 2026-10-06T02:45:00+02:00: Moved Export Manifest button beside Populate by Hue in Booklet bar (2 rows). Status: Done.
- 2026-10-06T02:44:00+02:00: Reordered tabs (Sets default first), simplified tab names, added stat spacing, swap/gallery icons, booklet format menu, 2-row wall toolbar, aspect-aware crop panning, scale/rotate handlers. Status: Done (not browser-verified).
- 2026-10-06T02:35:35+02:00: Verified byte-for-byte image integrity between backup and processed repository, then safely deleted obsolete images_backup directory. Status: Done.
- 2026-10-06T02:35:00+02:00: Migrated all 'all_filtered' tags to 'filtered' across tags manifest, catalog, saved sets, charts, and filters; verified all images currently in images/processed have the 'filtered' tag, while future incoming images in pipeline receive only 'incoming' requiring manual filtering. Status: Done.

- 2026-10-06T02:05:40+02:00: Added global 'Photo Shapes' scrollable dropdown selector to booklet top bar, made Exhibition Wall toolbar responsive with smooth horizontal overflow scroll so controls never force window zoom out, and locked 2-page booklet canvas spreads to fixed aspect ratio (max-width 1240px, 16/7 ratio) preventing horizontal stretching. Status: Done.
- 2026-10-06T01:59:45+02:00: Fixed automatic color shift on opening RGB controls by enforcing color-interpolation-filters='sRGB' and strict identity bypass (filter: none) so initial original photo colors remain 100% bit-for-bit untouched until explicitly edited. Status: Done.
- 2026-10-06T01:56:55+02:00: Upgraded RGB curve interpolation to smooth Monotone Cubic Spline (Fritsch-Carlson), added handy 'Reset Channel' and 'Reset All' buttons directly beneath the curve graph, and restored live parameter sliders (brightness, contrast, saturation, warmth, tint, gamma). Status: Done.
- 2026-10-06T01:53:00+02:00: Fixed RGB Curves Studio z-index (raised to 2500 above exhibition wall), enabled direct curve line click-and-drag across all channels (Master, Red, Green, Blue) with live visual feedback, and removed extraneous sliders. Status: Done.
- 2026-10-06T01:48:15+02:00: Built near-fullscreen RGB Curves and Color Grading Studio accessible by double-clicking any photo on the exhibition wall (or top toolbar button), featuring interactive RGB master and red/green/blue curves graph, real-time tone/color sliders, live frame updates, and persistent disk sync to output/saved_exhibition_walls.json and .csv. Status: Done.
- 2026-10-06T01:43:30+02:00: Created TODO.md defining upcoming roadmap: individual picture RGB curve / color tone adjustment, real-time preview, and persistent disk sync in exhibition wall configs. Status: Done.
- 2026-10-06T01:42:20+02:00: Enabled exhibition photo frame movement by pressing Control key (with interactive move cursor) or selecting the new Move/Crop mode button in the top toolbar. Status: Done.
- 2026-10-06T01:39:40+02:00: Clamped photo crop panning strictly within frame boundaries so photos can never pull inward to expose empty background, and added 4 corner crop handles enabling unconstrained free-form aspect ratio cropping from any corner. Status: Done.
- 2026-10-06T01:33:00+02:00: Relocated exhibition wall photo controls (shape, scale, 1:1 natural fit, rotate 90, crop-zoom, crop reset) to top toolbar beside wall tone, enabled full natural aspect ratio display without squashing, added interactive drag crop-panning and wheel zooming inside frames, and persisted configs to output/saved_exhibition_walls.json and .csv. Status: Done.
- 2026-10-06T01:15:00+02:00: Created 1-click Windows desktop shortcut ('Expo Curator.lnk') and automated startup script ('start_curator.bat') to launch server and open curator in browser directly. Status: Done.
- 2026-10-06T01:25:00+02:00: Added Exhibition Wall Studio modal to live and saved sets with free mouse drag positioning, corner resizing, aspect ratio preservation, geometric shape masks, custom wall background color picker, and persistent disk sync (output/saved_exhibition_walls.json and .csv). Status: Done.
- 2026-10-06T01:16:00+02:00: Created 1-click launcher 'Curator.bat' on Windows Desktop to instantly boot the server and open Curator Studio in the browser. Status: Done.
- 2026-10-06T00:57:00+02:00: Successfully pushed sanitized repository to GitHub at git@github.com:carrommad/expo-curator.git on main branch with zero image binaries tracked. Status: Done.
- 2026-10-06T00:48:00+02:00: Clamped minimum zoom scale strictly to 1.0 across all renderers and zoom event handlers, and cleaned existing saved canvas data so images can never shrink smaller than full frame. Status: Done.
- 2026-10-06T00:46:00+02:00: Shifted Expo Curator Studio to dedicated clean port 8085 (http://localhost:8085/) to prevent collisions with SpectroDraw on 8080. Status: Done.
- 2026-10-06T00:41:00+02:00: Cleared conflicting port 8080 listener and restarted Curator Studio viewer server on port 8080; verified 481 catalog photos reachable. Status: Done.
- 2026-10-06T00:40:00+02:00: Initialized Git repository on main branch, sanitized absolute local user paths from catalog outputs, configured .gitignore to completely exclude image binaries, backups, and local environment files, and created initial clean commit. Status: Done.
- 2026-10-06T00:31:00+02:00: Fixed image cropping in frames by enabling unconstrained natural panning and multi-range zoom, auto-persisting pan/zoom coordinates directly to disk on mouse release, loading saved canvases on studio start, and stripping all emojis from documentation. Status: Done.
- 2026-10-06T00:14:00+02:00: Verified and resolved saved canvas preview discrepancy; synchronized active framing, rotation, and layout rendering, and ensured local viewer server is active on port 8080. Status: Done.
- 2026-10-05T23:59:55+02:00: Unified photo action toolbar across both Canvases and Sets with position reordering, 90-degree rotation, random harmonious swap, gallery picker modal, and delete. Status: Done.
- 2026-10-05T23:56:30+02:00: Clamped minimum zoom strictly to 1.0 (original full-frame size) to prevent over-zooming out into empty space, and completed interactive canvas photo controls (swap random, gallery picker modal, remove, rotate 90-degrees). Status: Done.
- 2026-10-05T23:43:45+02:00: Fixed default excessive zoom by restoring 100% container base fit, and added interactive rotate button (90-degrees per click) on every photo frame overlay with full persistent rotation support. Status: Done.
- 2026-10-05T23:40:05+02:00: Expanded zoom range from 0.1x to 5.0x and changed image fitting to unconstrained contain mode, enabling full zoom-out to fit entire photos within any aspect ratio box. Status: Done.
- 2026-10-05T23:37:15+02:00: Fixed image framing boundary constraints (unconstrained aspect ratio via min-width/min-height absolute positioning), allowing full panning to reveal hidden skies and extremities within geometric masks. Status: Done.
- 2026-10-05T23:32:15+02:00: Added Duplicate Set button, random harmonious swap, and visual gallery picker modal to swap any photo individually within saved exhibition sets. Status: Done.
- 2026-10-05T23:27:30+02:00: Fixed JavaScript syntax closure in viewer/app.js, restoring full catalog loading, saved sets, and interactive 2-page canvas rendering. Status: Done.
- 2026-10-05T23:24:45+02:00: Removed navigation horizontal scrollbar, added direct mouse drag-to-pan framing and mouse wheel zoom inside all geometric shape masks, and added individual image removal buttons per frame. Status: Done.
- 2026-10-05T23:18:55+02:00: Enabled automatic real-time CSV synchronization for all saved exhibition sets (output/saved_sets.csv) and saved 2-page booklet canvases (output/saved_canvases.csv). Status: Done.
- 2026-10-05T23:16:30+02:00: Redesigned booklet into a 2-Page Canvas Studio with geometric clipping shape masks (arch, pill, oval, polygon, soft), 5 open-spread templates, individual canvas saving/exporting, and placed Save Set directly beside Refresh Set. Status: Done.
- 2026-10-05T23:09:55+02:00: Added Save Set persistence (output/saved_sets.json), dedicated Saved Sets gallery with folder export, and redesigned booklet spreads to match editorial InDesign layout with editable titles/descriptions and typography saved in output/booklet_content.json. Status: Done.
- 2026-10-05T23:01:00+02:00: Built Curator Studio web app (viewer/) with Museum sets (3/5 photos), exclusion/swap controls, full set regeneration, booklet spread preview, visual analytics (Chart.js), and started local server on http://localhost:8080/. Status: Done.
- 2026-10-05T22:53:00+02:00: Completed backup (images_backup), migration to images/processed and images/unprocessed, tag extraction (images/tags_manifest.json), and exported 481-image color/shape book sequence with output/catalog.csv and catalog.json. Status: Done.
- 2026-10-05T22:35:05+02:00: Removed requirements.txt; project dependencies unified under pyproject.toml. Status: Done.
- 2026-10-05T22:32:45+02:00: Initialized Python 3.12 virtual environment (.venv), requirements.txt, pyproject.toml, and .gitignore. Status: Done.
- 2026-10-05T22:27:30+02:00: Created AGENTS.md with core principles and guidelines. Status: Done.
