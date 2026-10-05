# Project Start
> **Target:** c:/Users/cromero/Desktop/expo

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
