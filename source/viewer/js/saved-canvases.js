// ==========================================================
// INDIVIDUAL CANVAS SAVING & REPOSITORY
// ==========================================================
async function toggleSaveIndividualCanvas(idx) {
  const canvas = activeCanvases[idx];
  const existingIndex = savedCanvases.findIndex(sc => sc.id === canvas.id);

  if (existingIndex >= 0) {
    savedCanvases.splice(existingIndex, 1);
  } else {
    savedCanvases.push({
      ...JSON.parse(JSON.stringify(canvas)),
      saved_at: new Date().toISOString()
    });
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
            <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">${canvas.layoutMode.toUpperCase()}</span>
            <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">SHAPE: ${canvas.shapeMask.toUpperCase()}</span>
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;margin-left:auto;">
            <button class="btn-export ${canvas.exported ? 'exported' : ''}" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="toggleExportIndividualCanvas(${idx})">
              ${canvas.exported ? '✓ Exported' : '💾 Export'}
            </button>
            <button class="btn btn-ghost btn-view-large" style="padding:0.35rem 0.65rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="scrollToItemInLargeView('savedCanvases', 'saved_canvas_card_${idx}')" title="Open and inspect this saved canvas in full Large mode">
              👁️ View
            </button>
            <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="exportSingleCanvasPdf(${idx})" title="Export this 2-page canvas to tablet-ready PDF">
              📄 Save as PDF
            </button>
            <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedCanvas(${idx})">
              ✕ Remove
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

      // Color filter & curves: fallback to matching saved set image colorConfig if canvas framing has none
      let activeColorCfg = fData.colorConfig;
      let activeSourceEngine = (fData.colorConfig && fData.colorConfig.sourceEngine) || fData.sourceEngine;
      if (!activeColorCfg && typeof savedSets !== 'undefined' && Array.isArray(savedSets)) {
        const matchingSet = savedSets.find(s => s.name === canvas.sourceSetName || s.id === canvas.sourceSetId);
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

      const cropCenterX = fData.cropCenterX !== undefined ? fData.cropCenterX : (fData.objPosX !== undefined ? fData.objPosX : 50);
      const cropCenterY = fData.cropCenterY !== undefined ? fData.cropCenterY : (fData.objPosY !== undefined ? fData.objPosY : 50);
      const transformStyle = `transform: rotate(${rot}deg) scale(${safeScale}); transform-origin: ${cropCenterX}% ${cropCenterY}%; filter: ${filterCss}; object-position: ${cropCenterX}% ${cropCenterY}%;`;

      const isRawEngine = (activeColorCfg && activeColorCfg.sourceEngine === "raw") || (activeSourceEngine === "raw");
      const canvasPhotoSrc = isRawEngine 
        ? `/api/raw_preview/${encodeURIComponent(imgFileName)}?half=1` 
        : `/image/${encodeURIComponent(imgFileName)}?v=rot1`;

      return `
        <div class="masked-img-box ${maskClass} ${customClass}" style="height:${customHeight};position:relative;">
          <img 
            src="${canvasPhotoSrc}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
            title="Framed Photo"
          />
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
  savedCanvases.splice(idx, 1);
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

async function captureSpreadForPdf(viewportEl) {
  return await html2canvas(viewportEl, {
    scale: 3,
    useCORS: true,
    logging: false,
    allowTaint: true,
    backgroundColor: null,
    onclone: (clonedDoc, clonedElement) => {
      // html2canvas does not support CSS object-fit: cover on <img> tags and stretches images.
      // We convert <img> draggable-frame elements into background-image styled containers with background-size: cover.
      const imgBoxes = clonedElement.querySelectorAll(".masked-img-box");
      imgBoxes.forEach(box => {
        const img = box.querySelector("img.draggable-frame");
        if (!img || !img.src) return;

        const src = img.src;
        const style = img.getAttribute("style") || "";
        
        // Extract object-position or transform-origin if present
        const posMatch = style.match(/object-position:\s*([^;]+)/i);
        const bgPos = posMatch ? posMatch[1] : "center center";

        // Extract filter
        const filterMatch = style.match(/filter:\s*([^;]+)/i);
        const filterCss = filterMatch ? filterMatch[1] : "none";

        // Create a background-layer div that html2canvas renders with true aspect ratio cover
        const bgDiv = clonedDoc.createElement("div");
        bgDiv.className = "pdf-bg-cover-frame";
        bgDiv.style.cssText = `
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-image: url("${src}");
          background-size: cover;
          background-position: ${bgPos};
          background-repeat: no-repeat;
          filter: ${filterCss};
          pointer-events: none;
        `;

        // Hide original img and insert background container
        img.style.display = "none";
        box.insertBefore(bgDiv, img);
      });
    }
  });
}

async function renderSpreadToTwoPagesPdf(viewportEl, pdfDoc, isFirstCanvas = true) {
  const canvas = await captureSpreadForPdf(viewportEl);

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
  const leftDataUrl = leftCanvas.toDataURL("image/jpeg", 0.96);

  // Right Page
  const rightCanvas = document.createElement("canvas");
  rightCanvas.width = halfW;
  rightCanvas.height = fullH;
  const rightCtx = rightCanvas.getContext("2d");
  rightCtx.drawImage(canvas, halfW, 0, halfW, fullH, 0, 0, halfW, fullH);
  const rightDataUrl = rightCanvas.toDataURL("image/jpeg", 0.96);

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

  const safeTitle = (cData.title || `Canvas_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');

  try {
    const { jsPDF } = window.jspdf;
    // High-resolution spread capture preserving exact layouts, typography tags, and custom crops
    const sampleCanvas = await captureSpreadForPdf(viewport);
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

    pdf.save(`${safeTitle}_2Page_Booklet.pdf`);
  } catch (err) {
    console.error("PDF generation error:", err);
    alert("PDF generation failed: " + err);
  }
}

async function exportBookletPdf() {
  if (!savedCanvases.length) {
    alert("No saved canvases to export to PDF.");
    return;
  }

  try {
    const { jsPDF } = window.jspdf;
    let pdf = null;
    let isFirst = true;

    for (let idx = 0; idx < savedCanvases.length; idx++) {
      const card = document.getElementById(`saved_canvas_card_${idx}`);
      const viewport = card ? card.querySelector(".spread-viewport") : null;
      if (viewport) {
        const cCanvas = await captureSpreadForPdf(viewport);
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
      pdf.save("Exhibition_Curated_Booklet_2Page.pdf");
    }
  } catch (err) {
    console.error("Booklet PDF error:", err);
    alert("Booklet PDF generation failed: " + err);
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

