// ==========================================================
// INDIVIDUAL CANVAS SAVING & REPOSITORY
// ==========================================================
async function toggleSaveIndividualCanvas(idx) {
  const canvas = activeCanvases[idx];
  if (!canvas) return;
  const existingIndex = savedCanvases.findIndex(sc => sc.id === canvas.id);

  if (existingIndex >= 0) {
    savedCanvases.splice(existingIndex, 1);
  } else {
    savedCanvases.push({
      ...JSON.parse(JSON.stringify(canvas)),
      saved_at: new Date().toISOString()
    });
    // Remove from activeCanvases now that it is saved
    activeCanvases.splice(idx, 1);
  }

  // Persist to server
  try {
    await fetch("/api/saved_canvases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedCanvases, null, 2)
    });
  } catch (err) {
    console.error("Failed saving canvas:", err);
  }

  renderStats();
  renderCanvasesUI();
  renderSavedCanvasesUI();
}

function renderSavedCanvasesUI() {
  const container = document.getElementById("savedCanvasesContainer");
  const subtext = document.getElementById("savedCanvasesSubtext");
  subtext.textContent = `${savedCanvases.length} canvases stored`;

  if (savedCanvases.length === 0) {
    container.innerHTML = `<div style="padding:3.5rem;text-align:center;color:var(--text-muted);background:var(--bg-card);border-radius:var(--radius-lg);">No 2-page canvases saved yet. Go to '2-Page Canvas Studio' and click '⭐ Save This Canvas' on the open spreads you want in your booklet!</div>`;
    return;
  }

  container.innerHTML = "";
  const titleFont = globalTypography.fontFamilyTitle || "'Space Grotesk', sans-serif";

  savedCanvases.map((c, i) => [c, i]).reverse().forEach(([canvas, idx], rIdx) => {
    const card = document.createElement("div");
    card.className = "canvas-card";
    card.id = `saved_canvas_card_${idx}`;
    card.dataset.idx = idx;
    card.draggable = true;

    // Drag and drop reordering for saved canvases
    card.ondragstart = (e) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", idx);
      card.classList.add("is-dragging");
    };
    card.ondragend = () => {
      document.querySelectorAll(".canvas-card").forEach(c => {
        c.classList.remove("is-dragging", "drag-over-top", "drag-over-bottom");
      });
    };
    card.ondragover = (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      const rect = card.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (e.clientY < mid) {
        card.classList.add("drag-over-top");
        card.classList.remove("drag-over-bottom");
      } else {
        card.classList.add("drag-over-bottom");
        card.classList.remove("drag-over-top");
      }
    };
    card.ondragleave = () => {
      card.classList.remove("drag-over-top", "drag-over-bottom");
    };
    card.ondrop = async (e) => {
      e.preventDefault();
      card.classList.remove("drag-over-top", "drag-over-bottom");
      const srcIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);
      if (isNaN(srcIdx) || srcIdx === idx) return;

      const rect = card.getBoundingClientRect();
      // Note: savedCanvases is rendered reversed, so dropping "above" means inserting AFTER target in raw array
      const dropAbove = e.clientY < (rect.top + rect.height / 2);
      const movedItem = savedCanvases.splice(srcIdx, 1)[0];
      let targetIdx = savedCanvases.findIndex(c => c.id === canvas.id);
      if (dropAbove) {
        targetIdx++; // In reversed display, above = higher index in underlying array
      }
      savedCanvases.splice(Math.max(0, targetIdx), 0, movedItem);

      try {
        await fetch("/api/saved_canvases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedCanvases, null, 2)
        });
      } catch (err) {
        console.error("Failed saving reordered canvases:", err);
      }
      renderSavedCanvasesUI();
    };

    const ctrlBarHtml = `
      <div class="canvas-ctrl-bar">
        <!-- ROW 1: Drag handle + Full-width Canvas Title -->
        <div class="canvas-ctrl-row-1" style="width:100%;display:flex;align-items:center;gap:0.6rem;">
          <span class="canvas-drag-handle" title="Drag to reorder saved canvas">⠿</span>
          <input type="text" class="canvas-title-edit" value="${canvas.title || ''}" onchange="renameSavedCanvas(${idx}, this.value)" placeholder="Enter Canvas Name..." title="Canvas Title (editable)" style="flex:1;font-size:1.1rem;font-weight:700;" />
        </div>
        <!-- ROW 2: Metadata Badges (Left) & Actions (Right) -->
        <div class="canvas-ctrl-row-2" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;width:100%;padding-top:0.4rem;border-top:1px solid rgba(255,255,255,0.06);">
          <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
            <span class="canvas-id-badge" style="font-family:'Courier Prime',monospace;font-size:0.72rem;background:rgba(255,255,255,0.08);padding:3px 8px;border-radius:4px;letter-spacing:0.05em;color:var(--text-muted);" title="Unique Canvas Identifier">ID: ${canvas.id || `canvas_${idx + 1}`}</span>
            <span style="font-size:0.75rem;color:var(--text-muted);">${new Date(canvas.saved_at || Date.now()).toLocaleDateString()}</span>
            <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">${(canvas.layoutMode || 'triptych-classic').toUpperCase()}</span>
            <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">SHAPE: ${(canvas.shapeMask || 'rectangle').toUpperCase()}</span>
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;margin-left:auto;">
            <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="exportSingleCanvasPdf(${idx})" title="Export this 2-page canvas to tablet-ready PDF">
              📄 Export as PDF
            </button>
            <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="openExhibitionWallForCanvas(${idx})" title="Open this canvas in Exhibition Wall Studio for color grading & layout">
              🏛️ Exhibition Wall
            </button>
            <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="duplicateSavedCanvasIntoBooklet(${idx})" title="Duplicate this canvas into Booklet & Canvases as an editable copy">
              📋 Duplicate
            </button>
            <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedCanvas(${idx})" title="Remove saved canvas">
              ✕ Remove
            </button>
            <button class="btn btn-ghost btn-view-large" style="padding:0.35rem 0.65rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="scrollToItemInLargeView('savedCanvases', 'saved_canvas_card_${idx}')" title="Open and inspect this saved canvas in full Large mode">
              👁️ View
            </button>
          </div>
        </div>
      </div>
    `;

    // Render exact layout mode & framing
    const photoCount = (canvas.images || []).length;
    const currentMode = typeof normalizeLayoutMode === 'function' ? normalizeLayoutMode(canvas.layoutMode, photoCount) : (canvas.layoutMode || 'triptych-classic');
    const maskClass = `mask-${canvas.shapeMask || 'rectangle'}`;
    const imgs = canvas.images || [];
    const isDarkBg = isColorDark(canvas.bgColor || '#FFFFFF');
    const spreadBg = canvas.bgColor || '#FFFFFF';

    // Top-Right Metadata Tag: strictly display canvas title
    const metaTagText = canvas.title || canvas.sourceSetName || `Canvas #${idx + 1}`;
    const metaTagHtml = `<div class="canvas-spread-meta-tag" title="${metaTagText}">${metaTagText}</div>`;

    // Bottom-Right Unique Identifier Tag
    const canvasIdText = String(canvas.id || `canvas_${idx + 1}`);
    const idTagHtml = `<div class="canvas-spread-id-tag" title="Canvas ID: ${canvasIdText}">ID: ${canvasIdText}</div>`;

    function renderSavedMaskedImg(imgFileName, imgPosIdx, customClass = "", customHeight = "100%") {
      if (!imgFileName) {
        return `<div class="masked-img-box ${maskClass} ${customClass}" style="height:${customHeight};background:rgba(0,0,0,0.04);display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;">[Empty Frame]</div>`;
      }
      const fKey = `img_${imgPosIdx}`;
      const fData = (canvas.framing && canvas.framing[fKey]) || { x: 0, y: 0, scale: 1.0, rotation: 0 };
      const rot = fData.rotation || 0;
      const safeScale = Math.max(1.0, fData.scale || 1.0);

      // Color filter & curves: check dedicated canvas wall, canvas framing, or fallback to parent set
      let activeColorCfg = undefined;
      let activeSourceEngine = (fData.colorConfig && fData.colorConfig.sourceEngine) || fData.sourceEngine;

      // 1. Dedicated Exhibition Wall for this Canvas
      if (typeof savedWalls !== 'undefined' && Array.isArray(savedWalls)) {
        const canvasWall = savedWalls.find(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(canvas.id));
        if (canvasWall && Array.isArray(canvasWall.items)) {
          const wItem = canvasWall.items.find(img => img.file_name === imgFileName);
          if (wItem) {
            activeColorCfg = wItem.colorConfig || null;
            if (wItem.sourceEngine) activeSourceEngine = wItem.sourceEngine;
          }
        }
      }

      // 2. Direct Canvas framing
      if (activeColorCfg === undefined && fData && fData.colorConfig !== undefined) {
        activeColorCfg = fData.colorConfig;
      }

      // 3. Fallback to parent Set Wall (initial conditions if canvas has no wall or framing color)
      if (!activeColorCfg && typeof savedWalls !== 'undefined' && Array.isArray(savedWalls)) {
        const parentSetWall = savedWalls.find(w => !w.sourceCanvasId && (
          (canvas.sourceSetId && String(w.sourceSetId) === String(canvas.sourceSetId)) ||
          (canvas.sourceSetName && w.setName === canvas.sourceSetName)
        ));
        if (parentSetWall && Array.isArray(parentSetWall.items)) {
          const pItem = parentSetWall.items.find(img => img.file_name === imgFileName);
          if (pItem && pItem.colorConfig) {
            activeColorCfg = pItem.colorConfig;
            if (pItem.sourceEngine) activeSourceEngine = pItem.sourceEngine;
          }
        }
      }

      // 4. Fallback to parent Saved Set images
      if (!activeColorCfg && typeof savedSets !== 'undefined' && Array.isArray(savedSets)) {
        const matchingSet = savedSets.find(s => 
          (canvas.sourceSetId && String(s.id) === String(canvas.sourceSetId)) ||
          (canvas.sourceSetName && s.name === canvas.sourceSetName)
        );
        if (matchingSet && Array.isArray(matchingSet.images)) {
          const sImg = matchingSet.images.find(img => (typeof img === 'object' ? img.file_name : img) === imgFileName);
          if (sImg && typeof sImg === 'object' && sImg.colorConfig) {
            activeColorCfg = sImg.colorConfig;
            if (sImg.sourceEngine) activeSourceEngine = sImg.sourceEngine;
          }
        }
      }

      if (activeColorCfg && typeof updateSvgCurveFilterById === 'function') {
        const filterId = `canvas_curve_filter_${idx}_${imgPosIdx}_saved`;
        updateSvgCurveFilterById(filterId, activeColorCfg);
      }
      const filterCss = (typeof getColorFilterCss === 'function' && activeColorCfg) ? getColorFilterCss(activeColorCfg) : 'none';

      // Render framed photo with exact crop positioning
      let frameStyle = "";
      if (fData.frameWidthPct !== undefined && fData.frameHeightPct !== undefined && (fData.cropRot === undefined || fData.cropRot === rot)) {
        frameStyle = `position:absolute; width:${fData.frameWidthPct.toFixed(2)}%; height:${fData.frameHeightPct.toFixed(2)}%; left:${fData.frameLeftPct.toFixed(2)}%; top:${fData.frameTopPct.toFixed(2)}%; object-fit:fill; filter:${filterCss}; pointer-events:none;`;
      } else {
        const posX = fData.objPosX !== undefined ? fData.objPosX : (fData.cropCenterX !== undefined ? fData.cropCenterX : 50);
        const posY = fData.objPosY !== undefined ? fData.objPosY : (fData.cropCenterY !== undefined ? fData.cropCenterY : 50);
        frameStyle = `position:absolute; width:100%; height:100%; top:0; left:0; object-fit:cover; object-position:${posX}% ${posY}%; filter:${filterCss}; pointer-events:none;`;
      }

      const isRawEngine = (activeColorCfg && activeColorCfg.sourceEngine === "raw") || (activeSourceEngine === "raw");
      const canvasPhotoSrc = isRawEngine 
        ? `/api/raw_preview/${encodeURIComponent(imgFileName)}?rot=${rot}&half=1` 
        : `/image/${encodeURIComponent(imgFileName)}?rot=${rot}&v=rot1`;

      const colorCfgAttr = activeColorCfg ? encodeURIComponent(JSON.stringify(activeColorCfg)) : '';
      const heightStyle = customHeight ? `height:${customHeight};` : '';

      return `
        <div class="masked-img-box ${maskClass} ${customClass}" 
             style="${heightStyle}position:relative;cursor:pointer;overflow:hidden;" 
             data-canvas-idx="${idx}" 
             data-img-pos="${imgPosIdx}"
             data-is-saved="1"
             ondblclick="openCropModalForCanvasPhoto(${idx}, ${imgPosIdx}, true)"
             title="Double-click to open Crop & Framing Viewer">
          <img 
            src="${canvasPhotoSrc}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            data-canvas-idx="${idx}"
            data-img-pos="${imgPosIdx}"
            data-color-config="${colorCfgAttr}"
            style="${frameStyle}" 
          />
          <div class="canvas-img-overlay-controls">
            <button class="canvas-ctrl-btn" title="Crop & Framing Viewer" onclick="event.stopPropagation(); openCropModalForCanvasPhoto(${idx}, ${imgPosIdx}, true)">✂</button>
            <button class="canvas-ctrl-btn" title="Rotate 90°" onclick="rotateSavedPhotoInCanvas(event, ${idx}, ${imgPosIdx})">↻</button>
          </div>
        </div>
      `;
    }

    let viewportHtml = "";

    // 1-Photo
    if (currentMode === "bleed-single" || currentMode === "bleed-double") {
      viewportHtml = `
        <div class="spread-viewport layout-bleed-single ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="bleed-single-container">
            ${renderSavedMaskedImg(imgs[0], 0, "bleed-img", "100%")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "center-single") {
      viewportHtml = `
        <div class="spread-viewport layout-center-single ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "center-single-frame", "440px")}
        </div>
      `;
    }
    else if (currentMode === "single-horizon") {
      viewportHtml = `
        <div class="spread-viewport layout-single-horizon ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "420px")}
        </div>
      `;
    }
    // 2-Photos
    else if (currentMode === "diptych-equal" || currentMode === "diptych-vertical") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-equal ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "440px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "440px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-asym") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-asym ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "440px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "360px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-split-pages") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-split-pages ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "420px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "420px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-stepped") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-stepped ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "450px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "290px")}
        </div>
      `;
    }
    // 3-Photos
    else if (currentMode === "triptych-overlap") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-overlap ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "360px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "360px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "360px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-classic") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-classic ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "430px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "430px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "430px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-flanked") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-flanked ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "340px")}
          ${renderSavedMaskedImg(imgs[1], 1, "hero", "460px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "340px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-hero-left" || currentMode === "hero-duo" || currentMode === "triptych-story" || currentMode === "hero-arch") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-hero-left ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "hero", "440px")}
          <div class="stack-col">
            ${renderSavedMaskedImg(imgs[1], 1, "", "210px")}
            ${renderSavedMaskedImg(imgs[2], 2, "", "210px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "triptych-hero-right") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-hero-right ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="stack-col">
            ${renderSavedMaskedImg(imgs[0], 0, "", "210px")}
            ${renderSavedMaskedImg(imgs[1], 1, "", "210px")}
          </div>
          ${renderSavedMaskedImg(imgs[2], 2, "hero", "440px")}
        </div>
      `;
    }
    // 4-Photos
    else if (currentMode === "quad-grid" || currentMode === "grid-four") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-grid ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "215px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "215px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "215px")}
          ${renderSavedMaskedImg(imgs[3], 3, "", "215px")}
        </div>
      `;
    }
    else if (currentMode === "quad-duo-stacks") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-duo-stacks ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="col-pair">
            ${renderSavedMaskedImg(imgs[0], 0, "", "215px")}
            ${renderSavedMaskedImg(imgs[1], 1, "", "215px")}
          </div>
          <div class="col-pair">
            ${renderSavedMaskedImg(imgs[2], 2, "", "215px")}
            ${renderSavedMaskedImg(imgs[3], 3, "", "215px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "quad-staggered") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-staggered ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "420px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "420px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "420px")}
          ${renderSavedMaskedImg(imgs[3], 3, "", "420px")}
        </div>
      `;
    }
    // 5-Photos
    else if (currentMode === "penta-mosaic" || currentMode === "mosaic-six") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-mosaic ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="penta-stack">
            ${renderSavedMaskedImg(imgs[0], 0, "", "215px")}
            ${renderSavedMaskedImg(imgs[1], 1, "", "215px")}
          </div>
          ${renderSavedMaskedImg(imgs[2], 2, "penta-center-hero", "450px")}
          <div class="penta-stack">
            ${renderSavedMaskedImg(imgs[3], 3, "", "215px")}
            ${renderSavedMaskedImg(imgs[4], 4, "", "215px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "penta-salon") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-salon ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="penta-side-col">
            ${renderSavedMaskedImg(imgs[0], 0, "", "205px")}
            ${renderSavedMaskedImg(imgs[1], 1, "", "205px")}
          </div>
          ${renderSavedMaskedImg(imgs[2], 2, "penta-main-feature", "450px")}
          <div class="penta-side-col">
            ${renderSavedMaskedImg(imgs[3], 3, "", "205px")}
            ${renderSavedMaskedImg(imgs[4], 4, "", "205px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "penta-cinematic") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-cinematic ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "450px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "410px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "410px")}
          ${renderSavedMaskedImg(imgs[3], 3, "", "410px")}
          ${renderSavedMaskedImg(imgs[4], 4, "", "410px")}
        </div>
      `;
    }
    else if (currentMode === "penta-strip") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-strip ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "", "430px")}
          ${renderSavedMaskedImg(imgs[1], 1, "", "430px")}
          ${renderSavedMaskedImg(imgs[2], 2, "", "430px")}
          ${renderSavedMaskedImg(imgs[3], 3, "", "430px")}
          ${renderSavedMaskedImg(imgs[4], 4, "", "430px")}
        </div>
      `;
    }
    else {
      // Default: penta-magazine
      viewportHtml = `
        <div class="spread-viewport layout-penta-magazine ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderSavedMaskedImg(imgs[0], 0, "penta-hero", "450px")}
          <div class="penta-subgrid">
            ${renderSavedMaskedImg(imgs[1], 1, "", "215px")}
            ${renderSavedMaskedImg(imgs[2], 2, "", "215px")}
            ${renderSavedMaskedImg(imgs[3], 3, "", "215px")}
            ${renderSavedMaskedImg(imgs[4], 4, "", "215px")}
          </div>
        </div>
      `;
    }

    // Inject ID tag into spread viewport before attaching
    if (viewportHtml && idTagHtml) {
      viewportHtml = viewportHtml.replace('</div>\n      `;', `${idTagHtml}\n        </div>\n      \`;`).replace('</div>\n        `;', `${idTagHtml}\n        </div>\n        \`;`);
    }

    card.innerHTML = ctrlBarHtml + viewportHtml;
    container.appendChild(card);
  });
}

async function rotateSavedPhotoInCanvas(e, canvasIdx, imgPosIdx) {
  if (e) e.stopPropagation();
  const canvas = savedCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];
  fData.rotation = ((fData.rotation || 0) + 90) % 360;
  // Clear obsolete crop coordinates so image re-centers cleanly on new rotation
  delete fData.frameWidthPct;
  delete fData.frameHeightPct;
  delete fData.frameLeftPct;
  delete fData.frameTopPct;
  delete fData.cropPosPct;
  fData.objPosX = 50;
  fData.objPosY = 50;
  fData.cropCenterX = 50;
  fData.cropCenterY = 50;

  try {
    await fetch("/api/saved_canvases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedCanvases, null, 2)
    });
  } catch (err) {
    console.error("Failed saving canvas framing rotation:", err);
  }
  renderSavedCanvasesUI();
}

function startSavedDragFraming(e, savedIdx, imgPosIdx) {
  if (e.button !== 0) return;
  e.preventDefault();

  const canvas = savedCanvases[savedIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];

  const imgEl = e.currentTarget;
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const initialX = fData.x;
  const initialY = fData.y;

  function onMouseMove(moveEvent) {
    const dx = moveEvent.clientX - startMouseX;
    const dy = moveEvent.clientY - startMouseY;
    fData.x = Math.round(initialX + dx);
    fData.y = Math.round(initialY + dy);
    clampCanvasFraming(imgEl, fData);
    const rot = fData.rotation || 0;
    const zoom = Math.max(1.0, fData.scale || 1.0);
    imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${zoom})`;
  }

  async function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    try {
      await fetch("/api/saved_canvases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedCanvases, null, 2)
      });
      // Also update activeCanvases if matching
      const aIdx = activeCanvases.findIndex(ac => ac.id === canvas.id || ac.title === canvas.title);
      if (aIdx >= 0) {
        activeCanvases[aIdx].framing = JSON.parse(JSON.stringify(canvas.framing));
      }
    } catch (err) {
      console.error("Failed saving canvas framing:", err);
    }
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

let savedZoomSyncTimer = null;
function handleSavedWheelZoom(e, savedIdx, imgPosIdx) {
  e.preventDefault();
  e.stopPropagation();

  const canvas = savedCanvases[savedIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];

  const delta = e.deltaY < 0 ? 0.12 : -0.12;
  fData.scale = Math.max(1.0, Math.min(5.0, Math.round((fData.scale + delta) * 100) / 100));

  const imgEl = e.currentTarget;
  clampCanvasFraming(imgEl, fData);
  const rot = fData.rotation || 0;
  const zoom = Math.max(1.0, fData.scale || 1.0);
  imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${zoom})`;

  clearTimeout(savedZoomSyncTimer);
  savedZoomSyncTimer = setTimeout(async () => {
    try {
      await fetch("/api/saved_canvases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedCanvases, null, 2)
      });
      const aIdx = activeCanvases.findIndex(ac => ac.id === canvas.id || ac.title === canvas.title);
      if (aIdx >= 0) {
        activeCanvases[aIdx].framing = JSON.parse(JSON.stringify(canvas.framing));
      }
    } catch (err) {
      console.error("Failed syncing saved zoom:", err);
    }
  }, 300);
}

function loadSavedCanvasIntoStudio(idx) {
  const saved = savedCanvases[idx];
  if (!saved) return;

  // Add to active canvases or replace top canvas
  activeCanvases.unshift(JSON.parse(JSON.stringify(saved)));
  switchTab("booklet");
  renderCanvasesUI();
}

function duplicateSavedCanvasIntoBooklet(idx) {
  const saved = savedCanvases[idx];
  if (!saved) return;

  const clone = JSON.parse(JSON.stringify(saved));
  // Assign a fresh draft canvas ID and clear saved_at so it is recognized as a working draft
  clone.id = "canvas_" + Date.now();
  clone.title = (clone.title || "Canvas") + " (Copy)";
  delete clone.saved_at;

  // Clone independent exhibition wall if one exists for the original canvas
  if (typeof savedWalls !== 'undefined' && Array.isArray(savedWalls)) {
    const origWall = savedWalls.find(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(saved.id));
    if (origWall) {
      const clonedWall = JSON.parse(JSON.stringify(origWall));
      clonedWall.id = "wall_canvas_" + clone.id;
      clonedWall.sourceCanvasId = clone.id;
      clonedWall.isDraftCanvas = true;
      savedWalls.push(clonedWall);
      fetch("/api/saved_exhibition_walls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedWalls, null, 2)
      }).catch(e => console.error("Could not sync cloned wall:", e));
    }
  }

  activeCanvases.unshift(clone);
  switchTab("booklet");
  renderCanvasesUI();
  renderStats();

  setTimeout(() => {
    const firstCard = document.querySelector("#canvasesContainer .canvas-card");
    if (firstCard) {
      firstCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, 100);
}

async function renameSavedCanvas(idx, val) {
  const original = savedCanvases[idx];
  if (!original) return;
  const newTitle = (val || "").trim();
  if (!newTitle || newTitle === original.title) return;

  // Create new canvas with updated title, preserving original
  const newCanvas = {
    ...JSON.parse(JSON.stringify(original)),
    id: "canvas_" + Date.now(),
    title: newTitle,
    saved_at: new Date().toISOString()
  };

  savedCanvases.splice(idx, 0, newCanvas);
  try {
    await fetch("/api/saved_canvases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedCanvases, null, 2)
    });
  } catch (err) {
    console.error("Failed saving renamed canvas:", err);
  }

  renderStats();
  renderSavedCanvasesUI();
}

async function removeSavedCanvas(idx) {
  const canvas = savedCanvases[idx];
  const title = canvas ? (canvas.title || `Canvas #${idx + 1}`) : `Canvas #${idx + 1}`;
  if (!confirm(`Are you sure you want to delete "${title}"?\n\nThis will be archived in the historic log so it can be recovered.`)) {
    return;
  }
  const removed = savedCanvases.splice(idx, 1)[0];
  if (removed && typeof savedWalls !== 'undefined' && Array.isArray(savedWalls)) {
    const wallIdx = savedWalls.findIndex(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(removed.id));
    if (wallIdx >= 0) {
      savedWalls.splice(wallIdx, 1);
      fetch("/api/saved_exhibition_walls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedWalls, null, 2)
      }).catch(e => console.error("Could not prune canvas wall:", e));
    }
  }

  await fetch("/api/saved_canvases", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedCanvases, null, 2)
  });
  renderStats();
  renderSavedCanvasesUI();
  renderCanvasesUI();
}

async function openSavedCanvasesFolder() {
  try {
    const res = await fetch("/api/open_folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "saved_canvases" })
    });
    if (!res.ok) throw new Error("Server error");
  } catch (err) {
    console.error("Open folder error:", err);
    alert("Could not open containing folder: " + err);
  }
}

async function toggleExportIndividualCanvas(idx) {
  const canvas = savedCanvases[idx];
  if (!canvas) return;

  const isCurrentlyExported = !!canvas.exported;
  try {
    const res = await fetch("/api/export_saved_canvases_folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ canvases: [canvas] })
    });
    if (!res.ok) throw new Error("Export failed");
    canvas.exported = !isCurrentlyExported;
    await fetch("/api/saved_canvases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedCanvases, null, 2)
    });
    renderSavedCanvasesUI();
  } catch (err) {
    console.error("Individual canvas export error:", err);
    alert("Could not export canvas: " + err);
  }
}

// Helper: Render a photo with all its active color adjustments and curves baked onto an HTML5 2D Canvas
async function renderPhotoWithColorGradingToCanvas(src, colorCfg, fallbackSrc = null) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 800;
        const h = img.naturalHeight || img.height || 600;
        const offCanvas = document.createElement("canvas");
        offCanvas.width = w;
        offCanvas.height = h;
        const ctx = offCanvas.getContext("2d");

        // 1. Standard CSS Filter pass (brightness, contrast, saturate, sepia, hue-rotate)
        let filterStr = "";
        if (colorCfg) {
          if (colorCfg.brightness !== undefined && colorCfg.brightness !== 100) filterStr += `brightness(${colorCfg.brightness}%) `;
          if (colorCfg.contrast !== undefined && colorCfg.contrast !== 100) filterStr += `contrast(${colorCfg.contrast}%) `;
          if (colorCfg.saturation !== undefined && colorCfg.saturation !== 100) filterStr += `saturate(${colorCfg.saturation}%) `;
          if (colorCfg.warmth && colorCfg.warmth !== 0) {
            if (colorCfg.warmth > 0) filterStr += `sepia(${colorCfg.warmth * 0.45}%) `;
            else filterStr += `hue-rotate(${colorCfg.warmth * 0.4}deg) `;
          }
          if (colorCfg.tint && colorCfg.tint !== 0) filterStr += `hue-rotate(${colorCfg.tint * 0.6}deg) `;
        }

        if (filterStr.trim() && ctx.filter !== undefined) {
          ctx.filter = filterStr.trim();
        }

        ctx.drawImage(img, 0, 0, w, h);

        // Reset filter
        if (ctx.filter !== undefined) ctx.filter = "none";

        // 2. Custom Spline Curves & Gamma pass (if curves deviate from identity)
        const checkCurveIdentity = (typeof isCurveIdentity === 'function') 
          ? isCurveIdentity 
          : (pts) => {
              if (!pts || !pts.length) return true;
              for (let i = 0; i < pts.length; i++) {
                if (Math.abs(pts[i].x - pts[i].y) > 0.005) return false;
              }
              return true;
            };

        const needsCurveBake = colorCfg && colorCfg.curves && typeof buildInterpolatedCurveTable === 'function' &&
          ((colorCfg.gamma && colorCfg.gamma !== 1.0) ||
           !checkCurveIdentity(colorCfg.curves.master) ||
           !checkCurveIdentity(colorCfg.curves.red) ||
           !checkCurveIdentity(colorCfg.curves.green) ||
           !checkCurveIdentity(colorCfg.curves.blue));

        if (needsCurveBake) {
          const imgData = ctx.getImageData(0, 0, w, h);
          const data = imgData.data;

          const masterTable = buildInterpolatedCurveTable(colorCfg.curves.master || [], colorCfg.gamma || 1.0);
          const redTable = buildInterpolatedCurveTable(colorCfg.curves.red || [], 1.0);
          const greenTable = buildInterpolatedCurveTable(colorCfg.curves.green || [], 1.0);
          const blueTable = buildInterpolatedCurveTable(colorCfg.curves.blue || [], 1.0);

          for (let i = 0; i < data.length; i += 4) {
            const rIn = data[i];
            const gIn = data[i + 1];
            const bIn = data[i + 2];

            const rM = masterTable[rIn] * 255;
            const gM = masterTable[gIn] * 255;
            const bM = masterTable[bIn] * 255;

            data[i] = Math.max(0, Math.min(255, Math.round(redTable[Math.round(rM)] * 255)));
            data[i + 1] = Math.max(0, Math.min(255, Math.round(greenTable[Math.round(gM)] * 255)));
            data[i + 2] = Math.max(0, Math.min(255, Math.round(blueTable[Math.round(bM)] * 255)));
          }

          ctx.putImageData(imgData, 0, 0);
        }

        resolve(offCanvas.toDataURL("image/jpeg", 0.95));
      } catch (e) {
        console.warn("Could not bake color curves to canvas:", e);
        if (fallbackSrc && fallbackSrc !== src) {
          renderPhotoWithColorGradingToCanvas(fallbackSrc, colorCfg, null).then(resolve);
        } else {
          resolve(src);
        }
      }
    };
    img.onerror = () => {
      if (fallbackSrc && fallbackSrc !== src) {
        renderPhotoWithColorGradingToCanvas(fallbackSrc, colorCfg, null).then(resolve);
      } else {
        resolve(src);
      }
    };
    img.src = src;
  });
}

async function captureSpreadForPdf(viewportEl, cData = null) {
  // If cData is not explicitly provided, attempt lookup from DOM attributes or parent card
  if (!cData) {
    const cIdxAttr = viewportEl.getAttribute("data-canvas-idx");
    if (cIdxAttr !== null && typeof savedCanvases !== 'undefined' && savedCanvases[parseInt(cIdxAttr)]) {
      cData = savedCanvases[parseInt(cIdxAttr)];
    } else {
      const card = viewportEl.closest("[id^='saved_canvas_card_']");
      if (card) {
        const cardIdx = parseInt(card.id.replace("saved_canvas_card_", ""));
        if (!isNaN(cardIdx) && typeof savedCanvases !== 'undefined' && savedCanvases[cardIdx]) {
          cData = savedCanvases[cardIdx];
        }
      }
    }
  }

  // Pre-bake all framed photos with their color curves and grading into data URLs
  const imgElements = viewportEl.querySelectorAll(".masked-img-box img.draggable-frame");
  const bakedUrls = new Map();

  for (let bIdx = 0; bIdx < imgElements.length; bIdx++) {
    const img = imgElements[bIdx];
    if (!img.src) continue;

    const origFilename = img.alt || "";
    const imgPos = img.getAttribute("data-img-pos") !== null ? img.getAttribute("data-img-pos") : bIdx;

    let cfg = null;
    const fData = (cData && cData.framing) ? cData.framing[`img_${imgPos}`] : null;

    // 1. Check data-color-config attribute on the <img> element
    const cfgAttr = img.getAttribute("data-color-config");
    if (cfgAttr) {
      try {
        cfg = JSON.parse(decodeURIComponent(cfgAttr));
      } catch (e) {
        try { cfg = JSON.parse(cfgAttr); } catch (e2) {}
      }
    }

    // 2. Check cData framing directly if cData was provided or discovered
    if (!cfg && fData && fData.colorConfig) {
      cfg = fData.colorConfig;
    }

    // 2. Check dedicated Canvas Exhibition Wall
    if (!cfg && typeof savedWalls !== 'undefined' && Array.isArray(savedWalls) && cData) {
      const canvasWall = savedWalls.find(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(cData.id));
      if (canvasWall && Array.isArray(canvasWall.items)) {
        const wItem = canvasWall.items.find(item => (item.file_name || item.filename) === origFilename);
        if (wItem && wItem.colorConfig) cfg = wItem.colorConfig;
      }
    }

    // 3. Check cData framing directly if cData was provided or discovered
    if (!cfg && fData && fData.colorConfig) {
      cfg = fData.colorConfig;
    }

    // 4. Fallback to parent Set Wall lookup if not yet found
    if (!cfg && typeof savedWalls !== 'undefined' && Array.isArray(savedWalls) && cData) {
      const parentWall = savedWalls.find(w => !w.sourceCanvasId && (
        (cData.sourceSetId && String(w.sourceSetId) === String(cData.sourceSetId)) ||
        (cData.sourceSetName && w.setName === cData.sourceSetName)
      ));
      if (parentWall && Array.isArray(parentWall.items)) {
        const pItem = parentWall.items.find(item => (item.file_name || item.filename) === origFilename);
        if (pItem && pItem.colorConfig) cfg = pItem.colorConfig;
      }
    }

    // 5. Fallback to savedSets lookup if not yet found
    if (!cfg && typeof savedSets !== 'undefined' && Array.isArray(savedSets) && cData) {
      const matchingSet = savedSets.find(s => 
        (cData.sourceSetId && String(s.id) === String(cData.sourceSetId)) ||
        (cData.sourceSetName && s.name === cData.sourceSetName)
      );
      if (matchingSet && Array.isArray(matchingSet.images)) {
        const sImg = matchingSet.images.find(im => (typeof im === 'object' ? im.file_name : im) === origFilename);
        if (sImg && typeof sImg === 'object' && sImg.colorConfig) cfg = sImg.colorConfig;
      }
    }

    // Rotation: from fData or fallback from img src
    let rot = (fData && fData.rotation) || 0;
    if (!rot && img.src) {
      const rotMatch = img.src.match(/[?&]rot=(\d+)/);
      if (rotMatch) rot = parseInt(rotMatch[1], 10);
    }
    const isRawEngine = (cfg && cfg.sourceEngine === "raw");
    const highResUrl = origFilename 
      ? (isRawEngine 
          ? `/api/raw_preview/${encodeURIComponent(origFilename)}?rot=${rot}` 
          : `/image/${encodeURIComponent(origFilename)}?original=1&rot=${rot}`) 
      : img.src;

    const baked = await renderPhotoWithColorGradingToCanvas(highResUrl, cfg, img.src);
    bakedUrls.set(img, baked);
  }

  return await html2canvas(viewportEl, {
    scale: 3,
    useCORS: true,
    logging: false,
    allowTaint: true,
    backgroundColor: null,
    onclone: (clonedDoc, clonedElement) => {
      const origBoxes = viewportEl.querySelectorAll(".masked-img-box");
      const clonedBoxes = clonedElement.querySelectorAll(".masked-img-box");

      clonedBoxes.forEach((box, bIdx) => {
        const clonedImg = box.querySelector("img.draggable-frame");
        if (!clonedImg) return;

        const origBox = origBoxes[bIdx];
        const origImg = origBox ? origBox.querySelector("img.draggable-frame") : null;
        const bakedSrc = (origImg && bakedUrls.get(origImg)) || clonedImg.src;

        const bgDiv = clonedDoc.createElement("div");
        bgDiv.className = "pdf-bg-cover-frame";

        // Check if clonedImg uses exact percentage framing (position: absolute with width/height/left/top)
        if (clonedImg.style.width && clonedImg.style.width !== "100%" && clonedImg.style.left) {
          bgDiv.style.cssText = `
            position: absolute;
            top: ${clonedImg.style.top};
            left: ${clonedImg.style.left};
            width: ${clonedImg.style.width};
            height: ${clonedImg.style.height};
            background-image: url("${bakedSrc}");
            background-size: 100% 100%;
            background-repeat: no-repeat;
            pointer-events: none;
          `;
        } else {
          const style = clonedImg.getAttribute("style") || "";
          const posMatch = style.match(/object-position:\s*([^;]+)/i);
          const bgPos = posMatch ? posMatch[1] : "center center";

          bgDiv.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: url("${bakedSrc}");
            background-size: cover;
            background-position: ${bgPos};
            background-repeat: no-repeat;
            pointer-events: none;
          `;
        }

        clonedImg.style.display = "none";
        box.insertBefore(bgDiv, clonedImg);
      });
    }
  });
}

async function renderSpreadToTwoPagesPdf(viewportEl, pdfDoc, isFirstCanvas = true, cData = null) {
  const canvas = await captureSpreadForPdf(viewportEl, cData);

  const fullW = canvas.width;
  const fullH = canvas.height;
  const halfW = Math.floor(fullW / 2);
  const orientation = halfW > fullH ? 'landscape' : 'portrait';

  // Left Page
  const leftCanvas = document.createElement("canvas");
  leftCanvas.width = halfW;
  leftCanvas.height = fullH;
  const leftCtx = leftCanvas.getContext("2d");
  leftCtx.drawImage(canvas, 0, 0, halfW, fullH, 0, 0, halfW, fullH);
  const leftDataUrl = leftCanvas.toDataURL("image/jpeg", 0.98);

  // Right Page
  const rightCanvas = document.createElement("canvas");
  rightCanvas.width = halfW;
  rightCanvas.height = fullH;
  const rightCtx = rightCanvas.getContext("2d");
  rightCtx.drawImage(canvas, halfW, 0, halfW, fullH, 0, 0, halfW, fullH);
  const rightDataUrl = rightCanvas.toDataURL("image/jpeg", 0.98);

  // Page 1 (Left Page)
  if (!isFirstCanvas) {
    pdfDoc.addPage([halfW, fullH], orientation);
  }
  pdfDoc.addImage(leftDataUrl, 'JPEG', 0, 0, halfW, fullH);

  // Page 2 (Right Page) - exact same dimensions
  pdfDoc.addPage([halfW, fullH], orientation);
  pdfDoc.addImage(rightDataUrl, 'JPEG', 0, 0, halfW, fullH);
}

async function exportSingleCanvasPdf(idx) {
  const cData = savedCanvases[idx];
  if (!cData) return;

  const card = document.getElementById(`saved_canvas_card_${idx}`);
  const viewport = card ? card.querySelector(".spread-viewport") : null;
  if (!viewport) {
    alert("Canvas viewport not found for PDF export.");
    return;
  }

  const exportBtn = card ? card.querySelector("button[onclick*='exportSingleCanvasPdf']") : null;
  const originalBtnText = exportBtn ? exportBtn.textContent : "";
  if (exportBtn) {
    exportBtn.disabled = true;
    exportBtn.textContent = "⏳ Exporting High-Res PDF...";
  }

  const safeTitle = (cData.title || `Canvas_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');

  try {
    const { jsPDF } = window.jspdf;
    // High-resolution spread capture preserving exact layouts, typography tags, and custom crops
    const sampleCanvas = await captureSpreadForPdf(viewport, cData);
    const targetHalfW = Math.floor(sampleCanvas.width / 2);
    const targetFullH = sampleCanvas.height;
    const orientation = targetHalfW > targetFullH ? 'landscape' : 'portrait';

    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'px',
      format: [targetHalfW, targetFullH]
    });

    // Page 1 (Left Page)
    const leftCanvas = document.createElement("canvas");
    leftCanvas.width = targetHalfW;
    leftCanvas.height = targetFullH;
    leftCanvas.getContext("2d").drawImage(sampleCanvas, 0, 0, targetHalfW, targetFullH, 0, 0, targetHalfW, targetFullH);
    pdf.addImage(leftCanvas.toDataURL("image/jpeg", 0.98), 'JPEG', 0, 0, targetHalfW, targetFullH);

    // Page 2 (Right Page)
    const rightCanvas = document.createElement("canvas");
    rightCanvas.width = targetHalfW;
    rightCanvas.height = targetFullH;
    rightCanvas.getContext("2d").drawImage(sampleCanvas, targetHalfW, 0, targetHalfW, targetFullH, 0, 0, targetHalfW, targetFullH);
    pdf.addPage([targetHalfW, targetFullH], orientation);
    pdf.addImage(rightCanvas.toDataURL("image/jpeg", 0.98), 'JPEG', 0, 0, targetHalfW, targetFullH);

    const pdfFileName = `${safeTitle}_2Page_Booklet.pdf`;

    // Trigger local browser download
    try {
      pdf.save(pdfFileName);
    } catch (saveErr) {
      console.warn("Browser pdf.save notice:", saveErr);
    }

    // Persist PDF directly into gallery/exports/canvases/ on server disk
    const pdfBase64 = pdf.output("datauristring");
    const res = await fetch("/api/save_pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: pdfFileName, subfolder: "canvases", content: pdfBase64 })
    });

    if (res.ok) {
      if (exportBtn) exportBtn.textContent = "✅ Exported to gallery/exports/canvases/";
      setTimeout(() => {
        if (exportBtn) {
          exportBtn.disabled = false;
          exportBtn.textContent = originalBtnText || "📄 Export as PDF";
        }
      }, 3000);
    } else {
      throw new Error(`Server returned HTTP ${res.status}`);
    }
  } catch (err) {
    console.error("Single canvas PDF export error:", err);
    alert("Single canvas PDF export failed: " + err);
    if (exportBtn) {
      exportBtn.disabled = false;
      exportBtn.textContent = originalBtnText || "📄 Export as PDF";
    }
  }
}

async function exportBookletPdf() {
  if (!savedCanvases.length) {
    alert("No saved canvases to export to PDF.");
    return;
  }

  const exportBtn = document.querySelector("button[onclick*='exportBookletPdf']");
  const originalBtnText = exportBtn ? exportBtn.textContent : "";
  if (exportBtn) {
    exportBtn.disabled = true;
    exportBtn.textContent = "⏳ Exporting High-Res Complete Booklet PDF...";
  }

  try {
    const { jsPDF } = window.jspdf;
    let pdf = null;
    let isFirst = true;

    for (let idx = 0; idx < savedCanvases.length; idx++) {
      if (exportBtn) {
        exportBtn.textContent = `⏳ Rendering High-Res Spread ${idx + 1}/${savedCanvases.length}...`;
      }
      const card = document.getElementById(`saved_canvas_card_${idx}`);
      const viewport = card ? card.querySelector(".spread-viewport") : null;
      if (viewport) {
        const cCanvas = await captureSpreadForPdf(viewport, savedCanvases[idx]);
        const targetHalfW = Math.floor(cCanvas.width / 2);
        const targetFullH = cCanvas.height;
        const orientation = targetHalfW > targetFullH ? 'landscape' : 'portrait';

        if (!pdf) {
          pdf = new jsPDF({
            orientation: orientation,
            unit: 'px',
            format: [targetHalfW, targetFullH]
          });
        }

        // Left Page
        const leftCanvas = document.createElement("canvas");
        leftCanvas.width = targetHalfW;
        leftCanvas.height = targetFullH;
        leftCanvas.getContext("2d").drawImage(cCanvas, 0, 0, targetHalfW, targetFullH, 0, 0, targetHalfW, targetFullH);

        if (!isFirst) {
          pdf.addPage([targetHalfW, targetFullH], orientation);
        }
        pdf.addImage(leftCanvas.toDataURL("image/jpeg", 0.98), 'JPEG', 0, 0, targetHalfW, targetFullH);

        // Right Page
        const rightCanvas = document.createElement("canvas");
        rightCanvas.width = targetHalfW;
        rightCanvas.height = targetFullH;
        rightCanvas.getContext("2d").drawImage(cCanvas, targetHalfW, 0, targetHalfW, targetFullH, 0, 0, targetHalfW, targetFullH);
        pdf.addPage([targetHalfW, targetFullH], orientation);
        pdf.addImage(rightCanvas.toDataURL("image/jpeg", 0.98), 'JPEG', 0, 0, targetHalfW, targetFullH);

        isFirst = false;
      }
    }

    if (pdf) {
      const pdfFileName = "Exhibition_Curated_Booklet_2Page.pdf";

      // Trigger local browser download
      try {
        pdf.save(pdfFileName);
      } catch (saveErr) {
        console.warn("Browser pdf.save notice:", saveErr);
      }

      // Persist PDF directly into gallery/exports/booklet/ on server disk
      const pdfBase64 = pdf.output("datauristring");
      const res = await fetch("/api/save_pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: pdfFileName, subfolder: "booklet", content: pdfBase64 })
      });

      if (res.ok) {
        if (exportBtn) exportBtn.textContent = "✅ Exported to gallery/exports/booklet/";
        setTimeout(() => {
          if (exportBtn) {
            exportBtn.disabled = false;
            exportBtn.textContent = originalBtnText || "📂 Export Complete Booklet PDF";
          }
        }, 3000);
      } else {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
    }
  } catch (err) {
    console.error("Booklet PDF error:", err);
    alert("Booklet PDF generation failed: " + err);
    if (exportBtn) {
      exportBtn.disabled = false;
      exportBtn.textContent = originalBtnText || "📂 Export Complete Booklet PDF";
    }
  }
}

function viewSavedCanvasesMetadata() {
  openMetadataModal("Booklet Canvases Metadata", savedCanvases, "curated_booklet_canvases.json");
}

function exportSavedCanvasesJson() {
  const blob = new Blob([JSON.stringify(savedCanvases, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "curated_booklet_canvases.json";
  a.click();
}

function updateGlobalBookletFont() {
  const font = document.getElementById("bookletFontTitle").value;
  globalTypography.fontFamilyTitle = font;
  renderCanvasesUI();
  // Persist
  fetch("/api/booklet_content", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ typography: globalTypography, canvases: activeCanvases }, null, 2)
  });
}

function exportBookletManifest() {
  const blob = new Blob([JSON.stringify({ typography: globalTypography, canvases: activeCanvases }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "booklet_production_manifest.json";
  a.click();
}

