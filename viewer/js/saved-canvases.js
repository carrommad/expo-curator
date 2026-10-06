// ==========================================================
// INDIVIDUAL CANVAS SAVING & REPOSITORY
// ==========================================================
async function toggleSaveIndividualCanvas(idx) {
  const canvas = activeCanvases[idx];
  const existingIndex = savedCanvases.findIndex(sc => sc.id === canvas.id || sc.title === canvas.title);

  if (existingIndex >= 0) {
    savedCanvases.splice(existingIndex, 1);
  } else {
    savedCanvases.push({
      ...canvas,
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

  savedCanvases.map((c, i) => [c, i]).reverse().forEach(([canvas, idx]) => {
    const card = document.createElement("div");
    card.className = "canvas-card";

    const ctrlBarHtml = `
      <div class="canvas-ctrl-bar">
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <input type="text" class="canvas-title-edit" value="${canvas.title}" onchange="renameSavedCanvas(${idx}, this.value)" />
          <span style="font-size:0.75rem;color:var(--text-muted);">${new Date(canvas.saved_at || Date.now()).toLocaleDateString()}</span>
          <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">${canvas.layoutMode.toUpperCase()}</span>
          <span style="font-size:0.75rem;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:4px;">SHAPE: ${canvas.shapeMask.toUpperCase()}</span>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;">
          <button class="btn-export ${canvas.exported ? 'exported' : ''}" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="toggleExportIndividualCanvas(${idx})">
            ${canvas.exported ? '✓ Exported' : '💾 Export'}
          </button>
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="exportSingleCanvasPdf(${idx})" title="Export this 2-page canvas to tablet-ready PDF">
            📄 Save as PDF
          </button>
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="duplicateSavedCanvas(${idx})">
            📋 Duplicate Canvas
          </button>
          <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedCanvas(${idx})">
            ✕ Remove
          </button>
        </div>
      </div>
    `;

    // Render exact layout mode & framing
    const maskClass = `mask-${canvas.shapeMask || 'rectangle'}`;
    const imgs = canvas.images || [];
    const isDarkBg = isColorDark(canvas.bgColor);

    function renderSavedMaskedImg(imgFileName, imgPosIdx, customHeight = "100%", isBleed = false) {
      if (!imgFileName) {
        return `<div class="masked-img-box ${maskClass}" style="height:${customHeight};background:rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;">[Empty Frame]</div>`;
      }
      const fKey = `img_${imgPosIdx}`;
      const fData = (canvas.framing && canvas.framing[fKey]) || { x: 0, y: 0, scale: 1.0, rotation: 0 };
      const rot = fData.rotation || 0;
      const safeScale = Math.max(1.0, fData.scale || 1.0);

      // Color filter & curves
      if (fData.colorConfig && typeof updateSvgCurveFilterById === 'function') {
        const filterId = `canvas_curve_filter_${idx}_${imgPosIdx}_saved`;
        updateSvgCurveFilterById(filterId, fData.colorConfig);
      }
      const filterCss = (typeof getColorFilterCss === 'function' && fData.colorConfig) ? getColorFilterCss(fData.colorConfig) : 'none';

      const transformStyle = `transform: translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${safeScale}); filter: ${filterCss};`;

      return `
        <div class="masked-img-box ${maskClass}" style="height:${customHeight};position:relative;">
          <img 
            src="/image/${encodeURIComponent(imgFileName)}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
            onmousedown="startSavedDragFraming(event, ${idx}, ${imgPosIdx})"
            onwheel="handleSavedWheelZoom(event, ${idx}, ${imgPosIdx})"
            ondblclick="openColorCurvesModalForCanvasPhoto(${idx}, ${imgPosIdx}, true)"
            title="Drag with mouse to frame • Scroll wheel to zoom • Double click for RGB Curves & Color Panel"
          />
        </div>
      `;
    }

    let viewportHtml = "";
    if (canvas.layoutMode === "bleed-double") {
      viewportHtml = `
        <div class="spread-viewport mode-bleed-double" style="background-color: ${canvas.bgColor};">
          <div class="bleed-double-container">
            ${renderSavedMaskedImg(imgs[0] || "", 0, "540px", true)}
            <div class="bleed-overlay-title">
              <h2 style="font-family:${titleFont};color:#fff;text-shadow:0 2px 10px rgba(0,0,0,0.8);font-size:2.2rem;letter-spacing:0.15em;">${canvas.titleText}</h2>
            </div>
            <div class="page-folio" style="left:3.5rem;color:#fff;">${canvas.pageNumberLeft} — COVER SPREAD</div>
            <div class="page-folio" style="right:3.5rem;color:#fff;">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    } 
    else if (canvas.layoutMode === "grid-four") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="layout-stack-2">
              ${renderSavedMaskedImg(imgs[0], 0, "185px")}
              ${renderSavedMaskedImg(imgs[1], 1, "185px")}
            </div>
            <div class="page-folio">${canvas.pageNumberLeft} — EXPO COLLECTION</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderSavedMaskedImg(imgs[2], 2, "185px")}
              ${renderSavedMaskedImg(imgs[3], 3, "185px")}
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }
    else if (canvas.layoutMode === "triptych-story") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            ${renderSavedMaskedImg(imgs[0], 0, "430px")}
            <div class="page-folio">${canvas.pageNumberLeft} — TRIPTYCH LEAD</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderSavedMaskedImg(imgs[1], 1, "205px")}
              ${renderSavedMaskedImg(imgs[2], 2, "205px")}
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }
    else if (canvas.layoutMode === "diptych-vertical") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            ${renderSavedMaskedImg(imgs[0], 0, "440px")}
            <div class="page-folio">${canvas.pageNumberLeft} — DIPTYCH 1</div>
          </div>
          <div class="page-half right">
            ${renderSavedMaskedImg(imgs[1], 1, "440px")}
            <div class="page-folio">${canvas.pageNumberRight} — DIPTYCH 2</div>
          </div>
        </div>
      `;
    }
    else if (canvas.layoutMode === "mosaic-six") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="layout-grid-mosaic">
              ${renderSavedMaskedImg(imgs[0], 0, "135px")}
              ${renderSavedMaskedImg(imgs[1], 1, "135px")}
              ${renderSavedMaskedImg(imgs[2], 2, "135px")}
            </div>
            <div class="page-folio">${canvas.pageNumberLeft} — MOSAIC</div>
          </div>
          <div class="page-half right">
            <div class="layout-grid-mosaic">
              ${renderSavedMaskedImg(imgs[3], 3, "135px")}
              ${renderSavedMaskedImg(imgs[4], 4, "135px")}
              ${renderSavedMaskedImg(imgs[5], 5, "135px")}
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }
    else if (canvas.layoutMode === "hero-arch") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="editorial-text-block">
              <h3 style="font-family:${titleFont};margin-bottom:0.75rem;">${canvas.titleText}</h3>
              <p style="font-size:0.86rem;line-height:1.6;opacity:0.8;">${canvas.descText}</p>
            </div>
            ${renderSavedMaskedImg(imgs[1], 1, "230px")}
            <div class="page-folio">${canvas.pageNumberLeft}</div>
          </div>
          <div class="page-half right">
            ${renderSavedMaskedImg(imgs[0], 0, "410px")}
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }
    else if (canvas.layoutMode === "panoramic-quad") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="editorial-text-block">
              <h3 style="font-family:${titleFont};margin-bottom:0.75rem;">${canvas.titleText}</h3>
              <p style="font-size:0.86rem;line-height:1.6;opacity:0.8;">${canvas.descText}</p>
            </div>
            ${renderSavedMaskedImg(imgs[0], 0, "220px")}
            <div class="page-folio">${canvas.pageNumberLeft}</div>
          </div>
          <div class="page-half right">
            <div class="layout-grid-5">
              <div class="layout-grid-5-sub">
                ${renderSavedMaskedImg(imgs[1], 1, "130px")}
                ${renderSavedMaskedImg(imgs[2], 2, "130px")}
              </div>
              <div class="layout-grid-5-sub">
                ${renderSavedMaskedImg(imgs[3], 3, "130px")}
                ${renderSavedMaskedImg(imgs[4], 4, "130px")}
              </div>
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }
    else {
      // Default: hero-duo
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="editorial-text-block">
              <h3 style="font-family:${titleFont};margin-bottom:0.75rem;">${canvas.titleText}</h3>
              <p style="font-size:0.86rem;line-height:1.6;opacity:0.8;">${canvas.descText}</p>
            </div>
            ${renderSavedMaskedImg(imgs[0], 0, "230px")}
            <div class="page-folio">${canvas.pageNumberLeft} — EXPO COLLECTION</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderSavedMaskedImg(imgs[1], 1, "185px")}
              ${renderSavedMaskedImg(imgs[2], 2, "185px")}
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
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
    imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${fData.scale})`;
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
  imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${fData.scale})`;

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
  if (savedCanvases[idx]) {
    savedCanvases[idx].title = val;
    await fetch("/api/saved_canvases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedCanvases, null, 2)
    });
  }
}

async function duplicateSavedCanvas(idx) {
  const original = savedCanvases[idx];
  if (!original) return;

  const duplicate = {
    ...JSON.parse(JSON.stringify(original)),
    id: Date.now(),
    title: `${original.title || `Canvas #${idx + 1}`} (Copy)`,
    saved_at: new Date().toISOString()
  };

  savedCanvases.splice(idx + 1, 0, duplicate);

  await fetch("/api/saved_canvases", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedCanvases, null, 2)
  });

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

async function exportSingleCanvasPdf(idx) {
  const canvas = savedCanvases[idx];
  if (!canvas) return;
  try {
    const res = await fetch("/api/export_canvases_pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ canvases: [canvas], title: canvas.title })
    });
    const data = await res.json();
    if (data.status === "ok" && data.pdf_url) {
      // Trigger download
      const a = document.createElement("a");
      a.href = data.pdf_url;
      a.download = `${canvas.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      a.click();
    } else {
      throw new Error(data.error || "PDF generation failed");
    }
  } catch (err) {
    console.error("Single canvas PDF error:", err);
    alert("PDF generation failed: " + err);
  }
}

async function exportBookletPdf() {
  if (!savedCanvases.length) {
    alert("No saved canvases to export to PDF.");
    return;
  }
  try {
    const res = await fetch("/api/export_canvases_pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ canvases: savedCanvases, title: "Exhibition_Curated_Booklet" })
    });
    const data = await res.json();
    if (data.status === "ok" && data.pdf_url) {
      const a = document.createElement("a");
      a.href = data.pdf_url;
      a.download = "Exhibition_Curated_Booklet.pdf";
      a.click();
    } else {
      throw new Error(data.error || "PDF generation failed");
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

