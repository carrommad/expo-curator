// ==========================================================
// 2-PAGE CANVAS STUDIO LOGIC
// ==========================================================
function initInitialCanvases() {
  activeCanvases = [];
  // If we already have saved canvases on disk, load them into active studio first!
  if (savedCanvases && savedCanvases.length > 0) {
    activeCanvases = JSON.parse(JSON.stringify(savedCanvases));
  }

  const templates = ["hero-duo", "bleed-double", "grid-four", "hero-arch", "panoramic-quad"];
  const needed = Math.max(0, 5 - activeCanvases.length);

  for (let i = 0; i < needed; i++) {
    const chunk = catalogData.slice(i * 4, i * 4 + 5);
    if (!chunk.length) break;

    const pageIdx = activeCanvases.length;
    activeCanvases.push({
      id: "canvas_" + (pageIdx + 1) + "_" + Date.now(),
      title: `OPEN SPREAD ${(pageIdx * 2 + 1).toString().padStart(2, "0")}-${(pageIdx * 2 + 2).toString().padStart(2, "0")}`,
      pageNumberLeft: pageIdx * 2 + 1,
      pageNumberRight: pageIdx * 2 + 2,
      layoutMode: templates[pageIdx % templates.length],
      shapeMask: pageIdx === 3 ? "arch" : (pageIdx === 2 ? "soft" : "rectangle"),
      bgColor: pageIdx % 2 === 0 ? "#F4F1EA" : "#FFFFFF",
      titleText: `COMPOSITION ${(pageIdx + 1).toString().padStart(2, "0")}`,
      descText: "Studies in chromatic tonal progression, exploring shape geometry, framing rhythm, and negative space across the double-page spread.",
      images: chunk.map(c => c.file_name),
      framing: {}
    });
  }
}

function addNewBlankCanvas() {
  const nextLeft = (activeCanvases.length * 2) + 1;
  const sampleImgs = catalogData.slice(0, 5).map(c => c.file_name);

  const newCanvas = {
    id: "canvas_" + Date.now(),
    title: `OPEN SPREAD ${nextLeft.toString().padStart(2, "0")}-${(nextLeft + 1).toString().padStart(2, "0")}`,
    pageNumberLeft: nextLeft,
    pageNumberRight: nextLeft + 1,
    layoutMode: "hero-duo",
    shapeMask: "rectangle",
    bgColor: "#F4F1EA",
    titleText: `EDITORIAL SPREAD ${(activeCanvases.length + 1).toString().padStart(2, "0")}`,
    descText: "New curated 2-page canvas layout. Customize photos, layout mode, shape cut, and background tone.",
    images: sampleImgs
  };

  activeCanvases.unshift(newCanvas);
  renderCanvasesUI();
}

function generateCanvasesFromHue(hueFilter) {
  let pool = catalogData;
  if (hueFilter !== "all") {
    pool = catalogData.filter(d => d.color_bucket === hueFilter);
  }
  if (!pool.length) pool = catalogData;

  activeCanvases = [];
  const templates = ["hero-duo", "grid-four", "hero-arch", "bleed-double", "panoramic-quad"];

  for (let i = 0; i < Math.min(6, Math.floor(pool.length / 3)); i++) {
    const chunk = pool.slice(i * 4, i * 4 + 5);
    activeCanvases.push({
      id: "canvas_" + (i + 1) + "_" + Date.now(),
      title: `${hueFilter.toUpperCase()} SPREAD ${(i * 2 + 1).toString().padStart(2, "0")}-${(i * 2 + 2).toString().padStart(2, "0")}`,
      pageNumberLeft: i * 2 + 1,
      pageNumberRight: i * 2 + 2,
      layoutMode: templates[i % templates.length],
      shapeMask: "rectangle",
      bgColor: "#F4F1EA",
      titleText: `${hueFilter.toUpperCase()} SERIES ${(i + 1).toString().padStart(2, "0")}`,
      descText: `Curated ${hueFilter} harmony featuring complementary geometry and balanced layout weights.`,
      images: chunk.map(c => c.file_name)
    });
  }
  renderCanvasesUI();
}

function generateNewFullBookletSet() {
  const hueSelector = document.getElementById("filterColorTones");
  const hueVal = hueSelector ? hueSelector.value : "all";
  generateCanvasesFromHue(hueVal);
}

let globalBookletFormat = "editorial_16_7";

function applyGlobalBookletFormat(formatKey) {
  globalBookletFormat = formatKey;
  renderCanvasesUI();
}

function applyGlobalBookletShape(shape) {
  activeCanvases.forEach(canvas => {
    canvas.shapeMask = shape;
  });
  renderCanvasesUI();
}

function updateGlobalBookletFont() {
  const select = document.getElementById("bookletFontTitle");
  if (select) {
    globalTypography.fontFamilyTitle = select.value;
    renderCanvasesUI();
  }
}

function renderCanvasesUI() {
  const container = document.getElementById("canvasesContainer");
  container.innerHTML = "";

  const titleFont = globalTypography.fontFamilyTitle || "'Space Grotesk', sans-serif";

  activeCanvases.forEach((canvas, idx) => {
    const card = document.createElement("div");
    card.className = `canvas-card format-${globalBookletFormat}`;

    const isSaved = savedCanvases.some(sc => sc.id === canvas.id || sc.title === canvas.title);

    // Toolbar Header for Canvas
    const ctrlBarHtml = `
      <div class="canvas-ctrl-bar">
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <input type="text" class="canvas-title-edit" value="${canvas.title}" onchange="updateCanvasField(${idx}, 'title', this.value)" />
          <span style="font-size:0.75rem;color:var(--text-muted);">Pages ${canvas.pageNumberLeft}-${canvas.pageNumberRight}</span>
        </div>

        <div class="canvas-options-group">
          <!-- Layout Template -->
          <select onchange="updateCanvasField(${idx}, 'layoutMode', this.value)">
            <option value="hero-duo" ${canvas.layoutMode === 'hero-duo' ? 'selected' : ''}>Layout: 3-Photo Hero & Duo</option>
            <option value="bleed-double" ${canvas.layoutMode === 'bleed-double' ? 'selected' : ''}>Layout: 1 Full-Bleed 2-Page Image</option>
            <option value="grid-four" ${canvas.layoutMode === 'grid-four' ? 'selected' : ''}>Layout: 4-Photo Balanced Grid</option>
            <option value="hero-arch" ${canvas.layoutMode === 'hero-arch' ? 'selected' : ''}>Layout: Hero Feature + Story Panel</option>
            <option value="panoramic-quad" ${canvas.layoutMode === 'panoramic-quad' ? 'selected' : ''}>Layout: 5-Photo Magazine Showcase</option>
          </select>

          <!-- Shape Mask Cut -->
          <select onchange="updateCanvasField(${idx}, 'shapeMask', this.value)">
            <option value="rectangle" ${canvas.shapeMask === 'rectangle' ? 'selected' : ''}>Shape: Clean Rectangle</option>
            <option value="arch" ${canvas.shapeMask === 'arch' ? 'selected' : ''}>Shape: Editorial Arch / Vault</option>
            <option value="circle" ${canvas.shapeMask === 'circle' ? 'selected' : ''}>Shape: Circle / Medallion</option>
            <option value="oval" ${canvas.shapeMask === 'oval' ? 'selected' : ''}>Shape: Oval Vignette</option>
            <option value="pill" ${canvas.shapeMask === 'pill' ? 'selected' : ''}>Shape: Stadium / Pill</option>
            <option value="hexagon" ${canvas.shapeMask === 'hexagon' ? 'selected' : ''}>Shape: Hexagon Cut</option>
            <option value="diagonal" ${canvas.shapeMask === 'diagonal' ? 'selected' : ''}>Shape: Angled Polygon Cut</option>
            <option value="soft" ${canvas.shapeMask === 'soft' ? 'selected' : ''}>Shape: Soft Rounded (24px)</option>
          </select>

          <!-- Background Color -->
          <div class="color-input-badge">
            <input type="color" value="${canvas.bgColor || '#F4F1EA'}" onchange="updateCanvasField(${idx}, 'bgColor', this.value)" title="Choose Background Color" />
            <span style="font-size:0.75rem;">Bg</span>
          </div>

          <!-- Shuffle Photos in this canvas -->
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.75rem;" onclick="shuffleCanvasPhotos(${idx})">
            ⇄ Swap Photos
          </button>

          <!-- SAVE THIS CANVAS INDIVIDUALLY -->
          <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveIndividualCanvas(${idx})">
            ${isSaved ? '✓ Canvas Saved' : '⭐ Save This Canvas'}
          </button>
        </div>
      </div>
    `;

    // Viewport Content based on layoutMode
    let viewportHtml = "";
    const maskClass = `mask-${canvas.shapeMask || 'rectangle'}`;
    const imgs = canvas.images || [];
    const isDarkBg = isColorDark(canvas.bgColor);

    // Helper to render interactive masked image with drag framing, rotation & delete
    function renderMaskedImg(imgFileName, imgPosIdx, customHeight = "100%", isBleed = false) {
      if (!imgFileName) {
        return `<div class="masked-img-box ${maskClass}" style="height:${customHeight};background:rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;">[Empty Frame]</div>`;
      }

      if (!canvas.framing) canvas.framing = {};
      const fKey = `img_${imgPosIdx}`;
      const fData = canvas.framing[fKey] || { x: 0, y: 0, scale: 1.0, rotation: 0 };
      const rot = fData.rotation || 0;
      const safeScale = Math.max(1.0, fData.scale || 1.0);

      const transformStyle = `transform: translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${safeScale});`;

      return `
        <div class="masked-img-box ${maskClass}" style="height:${customHeight};position:relative;" data-canvas-idx="${idx}" data-img-pos="${imgPosIdx}">
          <img 
            src="/image/${encodeURIComponent(imgFileName)}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
            onmousedown="startDragFraming(event, ${idx}, ${imgPosIdx})"
            onwheel="handleWheelZoom(event, ${idx}, ${imgPosIdx})"
            ondblclick="openModal('${imgFileName}')"
            title="Drag with mouse to frame • Scroll wheel to zoom • Click ↻ to rotate • Double click for info"
          />
          <div class="canvas-img-overlay-controls">
            ${imgPosIdx > 0 ? `<button class="canvas-ctrl-btn" title="Move image backward" onclick="reorderPhotoInCanvas(event, ${idx}, ${imgPosIdx}, -1)">◀</button>` : ''}
            ${imgPosIdx < (canvas.images.length - 1) ? `<button class="canvas-ctrl-btn" title="Move image forward" onclick="reorderPhotoInCanvas(event, ${idx}, ${imgPosIdx}, 1)">▶</button>` : ''}
            <button class="canvas-ctrl-btn" title="Rotate 90 degrees" onclick="rotatePhotoInCanvas(event, ${idx}, ${imgPosIdx})">↻</button>
            <button class="canvas-ctrl-btn" title="Replace randomly (harmonious photo)" onclick="swapRandomPhotoInCanvas(event, ${idx}, ${imgPosIdx})">⇄</button>
            <button class="canvas-ctrl-btn" title="Replace with specific photo from gallery" onclick="openPickerForCanvasPhoto(event, ${idx}, ${imgPosIdx})">⊞</button>
            <button class="canvas-ctrl-btn btn-del" title="Delete this photo" onclick="removePhotoFromCanvas(event, ${idx}, ${imgPosIdx})">✕</button>
          </div>
        </div>
      `;
    }

    if (canvas.layoutMode === "bleed-double") {
      const hero = imgs[0] || "";
      viewportHtml = `
        <div class="spread-viewport mode-bleed-double" style="background-color: ${canvas.bgColor};">
          <div class="bleed-double-container">
            ${renderMaskedImg(hero, 0, "540px", true)}
            <div class="bleed-overlay-title">
              <input type="text" style="font-family: ${titleFont};" value="${canvas.titleText}" onchange="updateCanvasField(${idx}, 'titleText', this.value)" />
            </div>
            <div class="page-folio" style="left:3.5rem;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.8);">${canvas.pageNumberLeft} — COVER SPREAD</div>
            <div class="page-folio" style="right:3.5rem;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.8);">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    } 
    else if (canvas.layoutMode === "grid-four") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            <div class="layout-stack-2">
              ${renderMaskedImg(imgs[0], 0, "185px")}
              ${renderMaskedImg(imgs[1], 1, "185px")}
            </div>
            <div class="page-folio">${canvas.pageNumberLeft} — EXPO COLLECTION</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderMaskedImg(imgs[2], 2, "185px")}
              ${renderMaskedImg(imgs[3], 3, "185px")}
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
              <input type="text" class="editorial-title-input" style="font-family:${titleFont};" value="${canvas.titleText}" onchange="updateCanvasField(${idx}, 'titleText', this.value)" />
              <textarea class="editorial-desc-input" onchange="updateCanvasField(${idx}, 'descText', this.value)">${canvas.descText}</textarea>
            </div>
            ${renderMaskedImg(imgs[1], 1, "230px")}
            <div class="page-folio">${canvas.pageNumberLeft}</div>
          </div>
          <div class="page-half right">
            ${renderMaskedImg(imgs[0], 0, "410px")}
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
              <input type="text" class="editorial-title-input" style="font-family:${titleFont};" value="${canvas.titleText}" onchange="updateCanvasField(${idx}, 'titleText', this.value)" />
              <textarea class="editorial-desc-input" onchange="updateCanvasField(${idx}, 'descText', this.value)">${canvas.descText}</textarea>
            </div>
            ${renderMaskedImg(imgs[0], 0, "220px")}
            <div class="page-folio">${canvas.pageNumberLeft}</div>
          </div>
          <div class="page-half right">
            <div class="layout-grid-5">
              <div class="layout-grid-5-sub">
                ${renderMaskedImg(imgs[1], 1, "130px")}
                ${renderMaskedImg(imgs[2], 2, "130px")}
              </div>
              <div class="layout-grid-5-sub">
                ${renderMaskedImg(imgs[3], 3, "130px")}
                ${renderMaskedImg(imgs[4], 4, "130px")}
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
              <input type="text" class="editorial-title-input" style="font-family:${titleFont};" value="${canvas.titleText}" onchange="updateCanvasField(${idx}, 'titleText', this.value)" />
              <textarea class="editorial-desc-input" onchange="updateCanvasField(${idx}, 'descText', this.value)">${canvas.descText}</textarea>
            </div>
            ${renderMaskedImg(imgs[0], 0, "230px")}
            <div class="page-folio">${canvas.pageNumberLeft} — EXPO COLLECTION</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderMaskedImg(imgs[1], 1, "185px")}
              ${renderMaskedImg(imgs[2], 2, "185px")}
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

function updateCanvasField(idx, field, val) {
  if (activeCanvases[idx]) {
    activeCanvases[idx][field] = val;
    renderCanvasesUI();
  }
}

function shuffleCanvasPhotos(idx) {
  if (activeCanvases[idx]) {
    const shuffled = [...catalogData].sort(() => 0.5 - Math.random());
    activeCanvases[idx].images = shuffled.slice(0, 5).map(c => c.file_name);
    renderCanvasesUI();
  }
}

// ==========================================================
// Helper to constrain canvas photo pan so it never leaves the box boundary
function clampCanvasFraming(imgEl, fData) {
  if (!imgEl || !imgEl.parentElement) return;
  const box = imgEl.parentElement;
  const boxW = box.clientWidth || 300;
  const boxH = box.clientHeight || 200;
  const scale = Math.max(1.0, fData.scale || 1.0);

  // If natural dimensions are known, calculate the actual covered dimensions
  let renderedW = boxW;
  let renderedH = boxH;
  if (imgEl.naturalWidth && imgEl.naturalHeight) {
    const imgAspect = imgEl.naturalWidth / imgEl.naturalHeight;
    const boxAspect = boxW / Math.max(1, boxH);
    if (imgAspect > boxAspect) {
      renderedW = boxH * imgAspect;
      renderedH = boxH;
    } else {
      renderedW = boxW;
      renderedH = boxW / Math.max(0.01, imgAspect);
    }
  }

  // Maximum allowed pan offset from center while keeping box completely covered
  const maxPanX = Math.max(0, Math.floor((renderedW * scale - boxW) / 2));
  const maxPanY = Math.max(0, Math.floor((renderedH * scale - boxH) / 2));

  fData.x = Math.max(-maxPanX, Math.min(maxPanX, fData.x || 0));
  fData.y = Math.max(-maxPanY, Math.min(maxPanY, fData.y || 0));
}

// INTERACTIVE DRAG FRAMING & MOUSE WHEEL ZOOM
// ==========================================================
function startDragFraming(e, canvasIdx, imgPosIdx) {
  if (e.button !== 0) return; // Only left click
  e.preventDefault();

  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0 };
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

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    syncCanvasFraming(canvasIdx);
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

// Debounce helper for wheel zoom sync
let zoomSyncTimer = null;

function handleWheelZoom(e, canvasIdx, imgPosIdx) {
  e.preventDefault();
  e.stopPropagation();

  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0 };
  }
  const fData = canvas.framing[fKey];

  // Responsive zoom steps - clamped strictly to 1.0 minimum (cannot zoom out beyond original size)
  const delta = e.deltaY < 0 ? 0.12 : -0.12;
  fData.scale = Math.max(1.0, Math.min(5.0, Math.round((fData.scale + delta) * 100) / 100));

  const imgEl = e.currentTarget;
  clampCanvasFraming(imgEl, fData);
  const rot = fData.rotation || 0;
  imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${fData.scale})`;

  clearTimeout(zoomSyncTimer);
  zoomSyncTimer = setTimeout(() => {
    syncCanvasFraming(canvasIdx);
  }, 300);
}

async function syncCanvasFraming(canvasIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;

  // If this canvas is in savedCanvases, update it
  const sIdx = savedCanvases.findIndex(sc => sc.id === canvas.id || sc.title === canvas.title);
  if (sIdx >= 0) {
    savedCanvases[sIdx].framing = JSON.parse(JSON.stringify(canvas.framing || {}));
    savedCanvases[sIdx].images = [...canvas.images];
    savedCanvases[sIdx].layoutMode = canvas.layoutMode;
    savedCanvases[sIdx].shapeMask = canvas.shapeMask;
    savedCanvases[sIdx].bgColor = canvas.bgColor;
    try {
      await fetch("/api/saved_canvases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedCanvases, null, 2)
      });
      renderSavedCanvasesUI();
    } catch (err) {
      console.error("Failed auto-syncing saved canvas:", err);
    }
  }
}

function rotatePhotoInCanvas(e, canvasIdx, imgPosIdx) {
  e.stopPropagation();
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];
  fData.rotation = ((fData.rotation || 0) + 90) % 360;
  syncCanvasFraming(canvasIdx);
  renderCanvasesUI();
}

function swapRandomPhotoInCanvas(e, canvasIdx, imgPosIdx) {
  e.stopPropagation();
  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.images) return;

  const current = canvas.images[imgPosIdx];
  const pool = catalogData.filter(d => d.file_name !== current);
  if (!pool.length) return;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  canvas.images[imgPosIdx] = picked.file_name;
  if (canvas.framing && canvas.framing[`img_${imgPosIdx}`]) {
    canvas.framing[`img_${imgPosIdx}`] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  renderCanvasesUI();
}

function openPickerForCanvasPhoto(e, canvasIdx, imgPosIdx) {
  e.stopPropagation();
  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");

  let pickerHtml = `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Select Photo for Canvas Position ${imgPosIdx + 1}</h3>
        <input type="text" id="modalCanvasPickerSearch" placeholder="Search filenames or colors..." style="background:rgba(0,0,0,0.4);border:1px solid var(--border-subtle);color:#fff;padding:0.4rem 0.8rem;border-radius:4px;" oninput="filterModalCanvasPicker(${canvasIdx}, ${imgPosIdx})" />
      </div>
      <div id="modalCanvasPickerGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.75rem;max-height:60vh;overflow-y:auto;padding:0.5rem 0;">
  `;

  catalogData.slice(0, 150).forEach(d => {
    pickerHtml += `
      <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForCanvas(${canvasIdx}, ${imgPosIdx}, '${d.file_name}')">
        <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
        <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
      </div>
    `;
  });

  pickerHtml += `</div></div>`;
  body.innerHTML = pickerHtml;
  modal.classList.add("active");
}

function filterModalCanvasPicker(canvasIdx, imgPosIdx) {
  const q = document.getElementById("modalCanvasPickerSearch").value.toLowerCase();
  const grid = document.getElementById("modalCanvasPickerGrid");
  const filtered = catalogData.filter(d => d.file_name.toLowerCase().includes(q) || d.color_bucket.toLowerCase().includes(q));

  grid.innerHTML = filtered.slice(0, 150).map(d => `
    <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForCanvas(${canvasIdx}, ${imgPosIdx}, '${d.file_name}')">
      <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
      <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
    </div>
  `).join("");
}

function selectPhotoForCanvas(canvasIdx, imgPosIdx, fileName) {
  if (activeCanvases[canvasIdx]) {
    activeCanvases[canvasIdx].images[imgPosIdx] = fileName;
    if (activeCanvases[canvasIdx].framing && activeCanvases[canvasIdx].framing[`img_${imgPosIdx}`]) {
      activeCanvases[canvasIdx].framing[`img_${imgPosIdx}`] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
    }
    closeModal();
    renderCanvasesUI();
  }
}

function removePhotoFromCanvas(e, canvasIdx, imgPosIdx) {
  e.stopPropagation();
  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.images) return;

  canvas.images[imgPosIdx] = "";
  if (canvas.framing && canvas.framing[`img_${imgPosIdx}`]) {
    delete canvas.framing[`img_${imgPosIdx}`];
  }
  renderCanvasesUI();
}

function reorderPhotoInCanvas(e, canvasIdx, imgPosIdx, direction) {
  e.stopPropagation();
  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.images) return;
  const targetIdx = imgPosIdx + direction;
  if (targetIdx < 0 || targetIdx >= canvas.images.length) return;

  // Swap images
  const tempImg = canvas.images[imgPosIdx];
  canvas.images[imgPosIdx] = canvas.images[targetIdx];
  canvas.images[targetIdx] = tempImg;

  // Swap framing if exists
  if (canvas.framing) {
    const f1 = canvas.framing[`img_${imgPosIdx}`];
    const f2 = canvas.framing[`img_${targetIdx}`];
    if (f1) canvas.framing[`img_${targetIdx}`] = f1; else delete canvas.framing[`img_${targetIdx}`];
    if (f2) canvas.framing[`img_${imgPosIdx}`] = f2; else delete canvas.framing[`img_${imgPosIdx}`];
  }

  renderCanvasesUI();
}

function reorderPhotoInSet(setIdx, imgIdx, direction) {
  const set = currentSets[setIdx];
  if (!set || !set.images) return;
  const targetIdx = imgIdx + direction;
  if (targetIdx < 0 || targetIdx >= set.images.length) return;

  const temp = set.images[imgIdx];
  set.images[imgIdx] = set.images[targetIdx];
  set.images[targetIdx] = temp;
  renderSetsUI();
}

async function reorderPhotoInSavedSet(setIdx, imgIdx, direction) {
  const set = savedSets[setIdx];
  if (!set || !set.images) return;
  const targetIdx = imgIdx + direction;
  if (targetIdx < 0 || targetIdx >= set.images.length) return;

  const temp = set.images[imgIdx];
  set.images[imgIdx] = set.images[targetIdx];
  set.images[targetIdx] = temp;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

function rotatePhotoInSet(setIdx, imgIdx) {
  const set = currentSets[setIdx];
  if (!set || !set.images || !set.images[imgIdx]) return;
  const img = set.images[imgIdx];
  img.rotation = ((img.rotation || 0) + 90) % 360;
  renderSetsUI();
}

async function rotatePhotoInSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set || !set.images || !set.images[imgIdx]) return;
  const img = set.images[imgIdx];
  img.rotation = ((img.rotation || 0) + 90) % 360;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

async function removePhotoFromSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set || !set.images) return;
  const imgName = set.images[imgIdx]?.file_name || "this photo";
  if (!confirm(`Are you sure you want to remove "${imgName}" from this set?`)) {
    return;
  }
  set.images.splice(imgIdx, 1);

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

function openPickerForSetPhoto(setIdx, imgIdx) {
  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");

  let pickerHtml = `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Select Photo for Position ${imgIdx + 1}</h3>
        <input type="text" id="modalSetPickerSearch" placeholder="Search filenames or colors..." style="background:rgba(0,0,0,0.4);border:1px solid var(--border-subtle);color:#fff;padding:0.4rem 0.8rem;border-radius:4px;" oninput="filterModalSetPicker(${setIdx}, ${imgIdx})" />
      </div>
      <div id="modalSetPickerGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.75rem;max-height:60vh;overflow-y:auto;padding:0.5rem 0;">
  `;

  catalogData.slice(0, 150).forEach(d => {
    pickerHtml += `
      <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
        <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
        <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
      </div>
    `;
  });

  pickerHtml += `</div></div>`;
  body.innerHTML = pickerHtml;
  modal.classList.add("active");
}

function filterModalSetPicker(setIdx, imgIdx) {
  const q = document.getElementById("modalSetPickerSearch").value.toLowerCase();
  const grid = document.getElementById("modalSetPickerGrid");
  const filtered = catalogData.filter(d => d.file_name.toLowerCase().includes(q) || d.color_bucket.toLowerCase().includes(q));

  grid.innerHTML = filtered.slice(0, 150).map(d => `
    <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
      <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
      <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
    </div>
  `).join("");
}

function selectPhotoForSet(setIdx, imgIdx, fileName) {
  const targetImg = catalogData.find(d => d.file_name === fileName);
  if (targetImg && currentSets[setIdx]) {
    currentSets[setIdx].images[imgIdx] = targetImg;
    closeModal();
    renderSetsUI();
  }
}


function isColorDark(hexColor) {
  if (!hexColor || !hexColor.startsWith("#")) return false;
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substr(0, 2), 16) || 0;
  const g = parseInt(hex.substr(2, 2), 16) || 0;
  const b = parseInt(hex.substr(4, 2), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b);
  return lum < 128;
}

