# Retrospective: 3D Exhibition Wall View Explorations

## Overview
This document records the design requirements, technical attempts, and root causes of failure encountered while attempting to implement an interactive 3D perspective viewer for photo arrangements within the **Exhibition Wall Studio**.

---

## 1. User Requirements & Specifications
- **Space Dimensions**: A square physical wall measuring **2.00m × 2.00m**.
- **Observer Position**: 
  - Distance: **2.00m away** from the wall plane along the perpendicular Z axis.
  - Standard Standing Eye Height: **1.75m from the ground** (wall base at $Y=0.00\text{m}$, wall top at $Y=2.00\text{m}$).
- **Interaction Freedom**: Point-of-view movement strictly constrained to the **XY plane** (horizontal side-stepping and vertical crouching/elevating); no free 3D rotation, pitch inversion, or roll.
- **Visual Presentation**: Proportional representation with the user-selected wall background color framed cleanly against empty dark contrasting space.

---

## 2. Implementation Attempts & Trial Progression

### Trial 1: CSS 3D Perspective & Coordinate Scaling (`b577c47`)
- **Approach**: Added a 2D / 3D dimension toggle to the Exhibition Wall Studio toolbar. Rendered the wall using CSS 3D transforms (`perspective: 1200px` on the scene, `preserve-3d` on the camera, and `translate3d` + `rotateX`/`rotateY` on the wall plane).
- **Result / Failure**:
  - The wall plane was clipped by flexbox container boundaries and pushed off-center to the far right.
  - Photos were stacked along the right edge rather than matching the 2D composed whiteboard layout.

### Trial 2: Flexbox Centering & Contrast Boundary Tuning (`2f0c389`)
- **Approach**: Adjusted flexbox alignment properties on `#wall3dScene` and `#wall3dCamera`, wrapped the plane in an absolute bounding box, and applied dark surrounding space (`#101114`).
- **Result / Failure**:
  - Perspective translations still combined additively with flexbox auto-centering offsets.
  - Observer drag interactions caused the wall plane to shift rapidly out of the visible screen area.

### Trial 3: Coordinate Normalization & Projection Recalculation (`e9f9953`)
- **Approach**: Computed the bounding box of the active 2D arrangement $(X_{\min}, Y_{\min}, X_{\max}, Y_{\max})$, normalized positions relative to cluster center $(X_c, Y_c)$, and scaled them onto a 500px × 500px square plane (250px/meter).
- **Result / Failure**:
  - Photo sub-elements with absolute cropping offsets (`cropX`, `cropY`, `cropZoom`, mask classes) suffered from compounding scale factors.
  - The rendered output still displayed images clustered along the right edge of the wall viewport, failing to present a proportional and intuitive 3D representation.

---

## 3. Root Cause Analysis
1. **Coordinate System Discrepancy**:
   - The 2D Whiteboard canvas uses freeform pixel coordinates dynamically mapped to the user's screen size (e.g., $1400\times720\text{px}$).
   - Attempting to project nested crop frames, non-destructive image zoom transforms, and SVG curve filters from dynamic 2D canvas pixels into a rigid 3D transformed CSS plane caused layout misalignment and clipping.
2. **CSS 3D Engine Limitations**:
   - Pure CSS `perspective` and nested `transform-style: preserve-3d` with combined `translate3d` parallax and `rotateX`/`rotateY` proved brittle when combining draggable observer viewpoints with complex DOM sub-trees (custom shape masks, SVG filters, absolute crop viewports).
3. **Alternative Architectural Path for Future Exploration**:
   - If 3D exhibition rendering is revisited in the future, it is strongly recommended to use a dedicated WebGL canvas (e.g. Three.js / regl / raw WebGL 2D plane quad) where the 2m × 2m wall and photos are rendered as textured quads with a true perspective camera (`Camera(fov, aspect, near, far)` positioned at `(x, y, 2.0)` looking at `(0, 1.0, 0)`).

---

## 4. Reversion
- Per user instruction, all 3D view commits (`e9f9953`, `2f0c389`, `b577c47`) were cleanly reverted back to commit `a17cd94`.
- The 2D Exhibition Wall Studio remains intact, stable, and fully functional.
