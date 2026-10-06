let catalogData = [];
let excludedFilenames = new Set();
let currentGroupSize = 3;
let currentSets = [];
let savedSets = [];
let savedCanvases = [];
let savedWalls = [];
let activeCanvases = [];
let chartsInitialized = false;

let globalTypography = {
  fontFamilyTitle: "'Space Grotesk', sans-serif",
  fontFamilyBody: "'Plus Jakarta Sans', sans-serif",
};

// 1. Initial Load
async function initApp() {
  try {
    const [catRes, setsRes, canvRes, wallsRes, bookRes] = await Promise.all([
      fetch("/api/catalog"),
      fetch("/api/saved_sets"),
      fetch("/api/saved_canvases"),
      fetch("/api/saved_exhibition_walls"),
      fetch("/api/booklet_content")
    ]);

    catalogData = await catRes.json();
    savedSets = await setsRes.json();
    savedCanvases = await canvRes.json();
    savedWalls = await wallsRes.json();
    const bookletJson = await bookRes.json();

    if (bookletJson && bookletJson.typography) {
      globalTypography = bookletJson.typography;
      if (document.getElementById("bookletFontTitle")) {
        document.getElementById("bookletFontTitle").value = globalTypography.fontFamilyTitle || "'Space Grotesk', sans-serif";
      }
    }

    renderStats();
    generateSets();
    renderSavedSetsUI();
    renderSavedCanvasesUI();
    renderGallery();

    // Initialize initial 2-page canvases
    initInitialCanvases();
    renderCanvasesUI();
  } catch (err) {
    console.error("Initialization error:", err);
  }
}

function renderStats() {
  document.getElementById("statTotal").textContent = catalogData.length;
  document.getElementById("statSaved").textContent = savedSets.length;
  document.getElementById("tabSavedCount").textContent = savedSets.length;
  document.getElementById("statSavedCanvases").textContent = savedCanvases.length;
  document.getElementById("tabSavedCanvasesCount").textContent = savedCanvases.length;
}

// Tab Switching
function switchTab(tab) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));

  if (tab === "booklet") {
    document.getElementById("tabBookletBtn").classList.add("active");
    document.getElementById("viewBooklet").classList.add("active");
  } else if (tab === "savedCanvases") {
    document.getElementById("tabSavedCanvasesBtn").classList.add("active");
    document.getElementById("viewSavedCanvases").classList.add("active");
    renderSavedCanvasesUI();
  } else if (tab === "museum") {
    document.getElementById("tabMuseumBtn").classList.add("active");
    document.getElementById("viewMuseum").classList.add("active");
  } else if (tab === "saved") {
    document.getElementById("tabSavedBtn").classList.add("active");
    document.getElementById("viewSaved").classList.add("active");
    renderSavedSetsUI();
  } else if (tab === "analytics") {
    document.getElementById("tabAnalyticsBtn").classList.add("active");
    document.getElementById("viewAnalytics").classList.add("active");
    if (!chartsInitialized) {
      initCharts();
      chartsInitialized = true;
    }
  } else if (tab === "gallery") {
    document.getElementById("tabGalleryBtn").classList.add("active");
    document.getElementById("viewGallery").classList.add("active");
  }
}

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
    card.className = "canvas-card";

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
            🎲 Swap Photos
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
            <button class="canvas-ctrl-btn" title="Replace randomly (harmonious photo)" onclick="swapRandomPhotoInCanvas(event, ${idx}, ${imgPosIdx})">🎲</button>
            <button class="canvas-ctrl-btn" title="Replace with specific photo from gallery" onclick="openPickerForCanvasPhoto(event, ${idx}, ${imgPosIdx})">🖼️</button>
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

  savedCanvases.forEach((canvas, idx) => {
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
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="loadSavedCanvasIntoStudio(${idx})">
            ✏️ Edit in Studio
          </button>
          <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedCanvas(${idx})">
            ✕ Remove Canvas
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
      const transformStyle = `transform: translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${safeScale});`;

      return `
        <div class="masked-img-box ${maskClass}" style="height:${customHeight};position:relative;">
          <img 
            src="/image/${encodeURIComponent(imgFileName)}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
            onmousedown="startSavedDragFraming(event, ${idx}, ${imgPosIdx})"
            onwheel="handleSavedWheelZoom(event, ${idx}, ${imgPosIdx})"
            ondblclick="openModal('${imgFileName}')"
            title="Drag with mouse to frame • Scroll wheel to zoom • Click Edit in Studio for full controls"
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

async function removeSavedCanvas(idx) {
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

async function exportSavedCanvasesFolders() {
  try {
    const res = await fetch("/api/export_saved_canvases_folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ canvases: savedCanvases })
    });
    alert("Saved 2-page canvases exported into disk folders under 'output/saved_booklet_canvases/' with high-res photos and individual canvas manifests!");
  } catch (err) {
    alert("Export failed: " + err);
  }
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

// ==========================================================
// MUSEUM & SETS (3 / 5 PHOTOS)
// ==========================================================
function setGroupSize(size) {
  currentGroupSize = size;
  document.getElementById("mode3Btn").classList.toggle("active", size === 3);
  document.getElementById("mode5Btn").classList.toggle("active", size === 5);
  generateSets();
}

function computeSetName(set) {
  const type = currentGroupSize === 3 ? "Triptych" : "Pentaptych";
  const strat = set.strategy.toUpperCase();
  const tones = [...new Set(set.images.map(img => img.color_bucket))].join("-");
  return `${type}_${strat}_${tones}_#${set.id}`;
}

function generateSets() {
  const strategy = document.getElementById("setHarmony").value;
  const tagFilter = document.getElementById("setFilterTag").value;

  let pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  if (tagFilter !== "all") {
    pool = pool.filter(img => img.tags && img.tags.includes(tagFilter));
  }

  if (pool.length < currentGroupSize) {
    document.getElementById("setsContainer").innerHTML = `<div style="padding:2rem;text-align:center;color:#9ca3af;">Not enough images available in this filter.</div>`;
    return;
  }

  currentSets = [];
  const targetSetCount = 8;

  for (let s = 0; s < targetSetCount; s++) {
    let chosen = [];
    if (strategy === "chromatic") {
      const chromaticPool = pool.filter(p => !p.is_monochrome);
      const srcList = chromaticPool.length >= currentGroupSize ? chromaticPool : pool;
      const anchor = srcList[Math.floor(Math.random() * srcList.length)];
      
      const sortedByHueDiff = [...srcList].sort((a, b) => {
        const diffA = Math.abs(a.dominant_hue - anchor.dominant_hue);
        const diffB = Math.abs(b.dominant_hue - anchor.dominant_hue);
        return diffA - diffB;
      });
      chosen = sortedByHueDiff.slice(0, currentGroupSize);
    } 
    else if (strategy === "monochrome") {
      const monoPool = pool.filter(p => p.is_monochrome);
      const srcList = monoPool.length >= currentGroupSize ? monoPool : pool;
      const sortedByVal = [...srcList].sort((a, b) => a.dominant_value - b.dominant_value);
      const startIdx = Math.floor(Math.random() * Math.max(1, sortedByVal.length - currentGroupSize));
      chosen = sortedByVal.slice(startIdx, startIdx + currentGroupSize);
    }
    else if (strategy === "contrast") {
      const chromaticPool = pool.filter(p => !p.is_monochrome);
      const srcList = chromaticPool.length >= currentGroupSize ? chromaticPool : pool;
      const anchor = srcList[Math.floor(Math.random() * srcList.length)];
      const targetOpposite = (anchor.dominant_hue + 180) % 360;
      
      chosen.push(anchor);
      const candidates = [...srcList].filter(x => x.file_name !== anchor.file_name).sort((a, b) => {
        const diffA = Math.min(Math.abs(a.dominant_hue - targetOpposite), 360 - Math.abs(a.dominant_hue - targetOpposite));
        const diffB = Math.min(Math.abs(b.dominant_hue - targetOpposite), 360 - Math.abs(b.dominant_hue - targetOpposite));
        return diffA - diffB;
      });
      chosen.push(...candidates.slice(0, currentGroupSize - 1));
    }
    else if (strategy === "shape") {
      const sortedByShape = [...pool].sort((a, b) => a.shape_complexity - b.shape_complexity);
      const start = Math.floor(Math.random() * Math.max(1, sortedByShape.length - currentGroupSize));
      chosen = sortedByShape.slice(start, start + currentGroupSize);
    }
    else {
      const shuffled = [...pool].sort(() => 0.5 - Math.random());
      chosen = shuffled.slice(0, currentGroupSize);
    }

    if (chosen.length === currentGroupSize) {
      const setObj = {
        id: s + 1,
        strategy: strategy,
        images: chosen
      };
      setObj.suggestedName = computeSetName(setObj);
      currentSets.push(setObj);
    }
  }

  renderSetsUI();
  updateExcludedBanner();
}

function renderSetsUI() {
  const container = document.getElementById("setsContainer");
  container.innerHTML = "";

  currentSets.forEach((set, setIndex) => {
    const card = document.createElement("div");
    card.className = "set-card";

    const isAlreadySaved = savedSets.some(s => s.name === set.suggestedName);
    const dominantHues = set.images.map(img => img.color_bucket).join(" → ");

    const headerHtml = `
      <div class="set-header">
        <div class="set-title-wrap">
          <h3>${set.suggestedName}</h3>
          <span class="set-tag">${set.strategy.toUpperCase()}</span>
          <span style="font-size:0.8rem;color:var(--text-muted);">Tones: ${dominantHues}</span>
        </div>
        <div style="display:flex;gap:0.6rem;align-items:center;">
          <button class="btn btn-ghost" style="padding:0.4rem 0.85rem;font-size:0.8rem;" onclick="openExhibitionWallForSet('live', ${setIndex})">
            🏛️ Exhibition Wall
          </button>
          <button class="btn btn-ghost" style="padding:0.4rem 0.85rem;font-size:0.8rem;" onclick="replaceSingleSet(${setIndex})">
            🔄 Refresh Set
          </button>
          <button class="btn-save ${isAlreadySaved ? 'saved' : ''}" style="padding:0.4rem 0.85rem;font-size:0.8rem;" onclick="toggleSaveSet(${setIndex})">
            ${isAlreadySaved ? '✓ Saved' : '⭐ Save Set'}
          </button>
        </div>
      </div>
    `;

    let photosHtml = `<div class="set-photos-row size-${currentGroupSize}">`;
    set.images.forEach((img, imgIdx) => {
      const rgb = img.dominant_rgb ? `rgb(${img.dominant_rgb.join(',')})` : '#666';
      const rot = img.rotation || 0;
      photosHtml += `
        <div class="photo-cell">
          <img src="/image/${encodeURIComponent(img.file_name)}" alt="${img.file_name}" onclick="openModal('${img.file_name}')" loading="lazy" style="transform: rotate(${rot}deg);" />
          <div class="photo-badge-row">
            <div class="color-dot" style="background-color: ${rgb};" title="Hue: ${img.dominant_hue}°"></div>
          </div>
          <div class="photo-actions" style="opacity:1;">
            ${imgIdx > 0 ? `<button class="action-icon-btn" title="Move left" onclick="reorderPhotoInSet(${setIndex}, ${imgIdx}, -1)">◀</button>` : ''}
            ${imgIdx < (set.images.length - 1) ? `<button class="action-icon-btn" title="Move right" onclick="reorderPhotoInSet(${setIndex}, ${imgIdx}, 1)">▶</button>` : ''}
            <button class="action-icon-btn" title="Rotate 90 degrees" onclick="rotatePhotoInSet(${setIndex}, ${imgIdx})">↻</button>
            <button class="action-icon-btn" title="Swap random harmonious photo" onclick="swapPhotoInSet(${setIndex}, ${imgIdx})">🎲</button>
            <button class="action-icon-btn" title="Choose specific photo from gallery" onclick="openPickerForSetPhoto(${setIndex}, ${imgIdx})">🖼️</button>
            <button class="action-icon-btn" title="Exclude photo" onclick="excludePhoto('${img.file_name}')">✕</button>
          </div>
          <div class="photo-meta-bar">
            <span>${img.file_name}</span>
            <span>${img.shape_category}</span>
          </div>
        </div>
      `;
    });
    photosHtml += `</div>`;

    card.innerHTML = headerHtml + photosHtml;
    container.appendChild(card);
  });
}

async function toggleSaveSet(setIndex) {
  const set = currentSets[setIndex];
  const existingIdx = savedSets.findIndex(s => s.name === set.suggestedName);

  if (existingIdx >= 0) {
    savedSets.splice(existingIdx, 1);
  } else {
    savedSets.push({
      id: Date.now(),
      name: set.suggestedName,
      strategy: set.strategy,
      group_size: currentGroupSize,
      saved_at: new Date().toISOString(),
      images: JSON.parse(JSON.stringify(set.images))
    });
  }

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderStats();
  renderSetsUI();
}

function renderSavedSetsUI() {
  const container = document.getElementById("savedSetsContainer");
  const subtext = document.getElementById("savedSubtext");
  subtext.textContent = `${savedSets.length} compositions saved`;

  if (savedSets.length === 0) {
    container.innerHTML = `<div style="padding:3rem;text-align:center;color:var(--text-muted);background:var(--bg-card);border-radius:var(--radius-lg);">No exhibition sets saved yet. Go to 'Museum & Sets' and click '⭐ Save Set'!</div>`;
    return;
  }

  container.innerHTML = "";
  savedSets.forEach((set, sIdx) => {
    const card = document.createElement("div");
    card.className = "set-card";

    const headerHtml = `
      <div class="set-header">
        <div class="set-title-wrap">
          <input type="text" value="${set.name}" class="editorial-title-input" style="font-size:1.1rem;border-bottom-style:dashed;" onchange="renameSavedSet(${sIdx}, this.value)" />
          <span class="set-tag">${set.strategy.toUpperCase()}</span>
          <span style="font-size:0.75rem;color:var(--text-muted);">${new Date(set.saved_at).toLocaleDateString()}</span>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;">
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="openExhibitionWallForSet('saved', ${sIdx})">
            🏛️ Exhibition Wall
          </button>
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="duplicateSavedSet(${sIdx})">
            📋 Duplicate Set
          </button>
          <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedSet(${sIdx})">
            ✕ Remove
          </button>
        </div>
      </div>
    `;

    let photosHtml = `<div class="set-photos-row size-${set.images.length}">`;
    set.images.forEach((img, imgIdx) => {
      const rgb = img.dominant_rgb ? `rgb(${img.dominant_rgb.join(',')})` : '#666';
      const rot = img.rotation || 0;
      photosHtml += `
        <div class="photo-cell">
          <img src="/image/${encodeURIComponent(img.file_name)}" alt="${img.file_name}" onclick="openModal('${img.file_name}')" style="transform: rotate(${rot}deg);" />
          <div class="photo-badge-row"><div class="color-dot" style="background-color: ${rgb};"></div></div>
          <div class="photo-actions" style="opacity:1;">
            ${imgIdx > 0 ? `<button class="action-icon-btn" title="Move left" onclick="reorderPhotoInSavedSet(${sIdx}, ${imgIdx}, -1)">◀</button>` : ''}
            ${imgIdx < (set.images.length - 1) ? `<button class="action-icon-btn" title="Move right" onclick="reorderPhotoInSavedSet(${sIdx}, ${imgIdx}, 1)">▶</button>` : ''}
            <button class="action-icon-btn" title="Rotate 90 degrees" onclick="rotatePhotoInSavedSet(${sIdx}, ${imgIdx})">↻</button>
            <button class="action-icon-btn" title="Swap random harmonious photo" onclick="swapPhotoInSavedSet(${sIdx}, ${imgIdx})">🎲</button>
            <button class="action-icon-btn" title="Choose specific photo from gallery" onclick="openPickerForSavedSet(${sIdx}, ${imgIdx})">🖼️</button>
            <button class="action-icon-btn" title="Delete photo from set" onclick="removePhotoFromSavedSet(${sIdx}, ${imgIdx})">✕</button>
          </div>
          <div class="photo-meta-bar"><span>${img.file_name}</span><span>${img.color_bucket}</span></div>
        </div>
      `;
    });
    photosHtml += `</div>`;

    card.innerHTML = headerHtml + photosHtml;
    container.appendChild(card);
  });
}

async function duplicateSavedSet(idx) {
  const original = savedSets[idx];
  if (!original) return;

  const duplicate = {
    ...JSON.parse(JSON.stringify(original)),
    id: Date.now(),
    name: `${original.name} (Copy)`,
    saved_at: new Date().toISOString()
  };

  savedSets.splice(idx + 1, 0, duplicate);

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderStats();
  renderSavedSetsUI();
}

async function swapPhotoInSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set) return;

  let pool = catalogData.filter(d => !set.images.some(img => img.file_name === d.file_name));
  if (set.strategy === "monochrome") {
    pool = pool.filter(d => d.is_monochrome);
  } else if (set.strategy === "chromatic") {
    pool = pool.filter(d => !d.is_monochrome);
  }
  if (!pool.length) pool = catalogData;

  const newImg = pool[Math.floor(Math.random() * pool.length)];
  set.images[imgIdx] = newImg;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

function openPickerForSavedSet(setIdx, imgIdx) {
  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");

  let pickerHtml = `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Select Photo for Position ${imgIdx + 1}</h3>
        <input type="text" id="modalPickerSearch" placeholder="Search filenames/colors..." style="background:rgba(0,0,0,0.4);border:1px solid var(--border-subtle);color:#fff;padding:0.4rem 0.8rem;border-radius:4px;" oninput="filterModalPicker(${setIdx}, ${imgIdx})" />
      </div>
      <div id="modalPickerGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.75rem;max-height:60vh;overflow-y:auto;padding:0.5rem 0;">
  `;

  catalogData.slice(0, 150).forEach(d => {
    pickerHtml += `
      <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSavedSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
        <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
        <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
      </div>
    `;
  });

  pickerHtml += `</div></div>`;
  body.innerHTML = pickerHtml;
  modal.classList.add("active");
}

function filterModalPicker(setIdx, imgIdx) {
  const q = document.getElementById("modalPickerSearch").value.toLowerCase();
  const grid = document.getElementById("modalPickerGrid");
  const filtered = catalogData.filter(d => d.file_name.toLowerCase().includes(q) || d.color_bucket.toLowerCase().includes(q));

  grid.innerHTML = filtered.slice(0, 150).map(d => `
    <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSavedSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
      <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
      <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
    </div>
  `).join("");
}

async function selectPhotoForSavedSet(setIdx, imgIdx, fileName) {
  const targetImg = catalogData.find(d => d.file_name === fileName);
  if (targetImg && savedSets[setIdx]) {
    savedSets[setIdx].images[imgIdx] = targetImg;
    await fetch("/api/saved_sets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedSets, null, 2)
    });
    closeModal();
    renderSavedSetsUI();
  }
}

async function removeSavedSet(idx) {
  savedSets.splice(idx, 1);
  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });
  renderStats();
  renderSavedSetsUI();
  renderSetsUI();
}

async function exportSavedSetsFolders() {
  try {
    await fetch("/api/export_saved_sets_folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sets: savedSets })
    });
    alert("Saved sets exported to folders under 'output/saved_exhibition_sets/'!");
  } catch (err) {
    alert("Export error: " + err);
  }
}

function exportSavedSetsJson() {
  const blob = new Blob([JSON.stringify(savedSets, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "curated_saved_sets.json";
  a.click();
}

function excludePhoto(filename) {
  excludedFilenames.add(filename);
  generateSets();
}

function clearExcluded() {
  excludedFilenames.clear();
  generateSets();
}

function updateExcludedBanner() {
  const banner = document.getElementById("excludedBanner");
  const countSpan = document.getElementById("excludedCount");
  if (excludedFilenames.size > 0) {
    banner.style.display = "flex";
    countSpan.textContent = excludedFilenames.size;
  } else {
    banner.style.display = "none";
  }
}

function swapPhotoInSet(setIndex, imgIdx) {
  const pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  const newImg = pool[Math.floor(Math.random() * pool.length)];
  currentSets[setIndex].images[imgIdx] = newImg;
  renderSetsUI();
}

function replaceSingleSet(setIndex) {
  const pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  const shuffled = [...pool].sort(() => 0.5 - Math.random());
  currentSets[setIndex].images = shuffled.slice(0, currentGroupSize);
  renderSetsUI();
}

// ==========================================================
// CHARTS & ANALYTICS
// ==========================================================
function initCharts() {
  const buckets = ["red", "orange", "yellow", "green", "blue", "purple", "monochrome"];
  const bucketCounts = buckets.map(b => catalogData.filter(d => d.color_bucket === b).length);
  const bucketColors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7", "#71717a"];

  new Chart(document.getElementById("colorWheelChart"), {
    type: "polarArea",
    data: {
      labels: ["Red", "Orange", "Yellow", "Green", "Blue", "Purple", "Monochrome"],
      datasets: [{ data: bucketCounts, backgroundColor: bucketColors, borderWidth: 1, borderColor: "#18191e" }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "right", labels: { color: "#e5e7eb" } } },
      scales: { r: { grid: { color: "rgba(255,255,255,0.08)" }, ticks: { display: false } } }
    }
  });

  const shapeCategories = ["minimal / smooth", "moderate / structured", "dense / intricate"];
  const shapeCounts = shapeCategories.map(sc => catalogData.filter(d => d.shape_category === sc).length);

  new Chart(document.getElementById("shapeComplexityChart"), {
    type: "bar",
    data: {
      labels: ["Minimal / Smooth", "Moderate / Structured", "Dense / Intricate"],
      datasets: [{ label: "Images", data: shapeCounts, backgroundColor: ["#10b981", "#3b82f6", "#f59e0b"], borderRadius: 6 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#9ca3af" }, grid: { display: false } },
        y: { ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.08)" } }
      }
    }
  });

  const orientations = ["landscape", "portrait", "square"];
  const orientCounts = orientations.map(o => catalogData.filter(d => d.orientation === o).length);

  new Chart(document.getElementById("orientationChart"), {
    type: "doughnut",
    data: {
      labels: ["Landscape", "Portrait", "Square"],
      datasets: [{ data: orientCounts, backgroundColor: ["#6366f1", "#ec4899", "#8b5cf6"], borderWidth: 0 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { color: "#e5e7eb" } } }
    }
  });

  const tagList = ["filtered", "selection", "fidel", "mini"];
  const tagCounts = tagList.map(t => catalogData.filter(d => d.tags && d.tags.includes(t)).length);

  new Chart(document.getElementById("tagsChart"), {
    type: "bar",
    data: {
      labels: ["Filtered", "Selection", "Fidel", "Mini"],
      datasets: [{ label: "Tagged Photos", data: tagCounts, backgroundColor: "#f59e0b", borderRadius: 6 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#9ca3af" }, grid: { display: false } },
        y: { ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.08)" } }
      }
    }
  });
}

// ==========================================================
// CATALOG GALLERY
// ==========================================================
function renderGallery(items = catalogData) {
  const container = document.getElementById("galleryContainer");
  container.innerHTML = "";

  items.slice(0, 100).forEach(img => {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.onclick = () => openModal(img.file_name);

    const tagsHtml = (img.tags || []).map(t => `<span class="micro-tag">${t}</span>`).join("");
    item.innerHTML = `
      <img src="/image/${encodeURIComponent(img.file_name)}" alt="${img.file_name}" loading="lazy" />
      <div class="gallery-caption">
        <div class="fn">${img.file_name}</div>
        <div style="color:var(--text-dim);font-size:0.7rem;margin-top:2px;">${img.color_bucket} • ${img.orientation}</div>
        <div class="gallery-tags-row">${tagsHtml}</div>
      </div>
    `;
    container.appendChild(item);
  });
}

function filterGallery() {
  const q = document.getElementById("gallerySearch").value.toLowerCase();
  const bucket = document.getElementById("galleryBucketFilter").value;
  const shape = document.getElementById("galleryShapeFilter").value;

  let filtered = catalogData.filter(d => {
    const matchesQ = d.file_name.toLowerCase().includes(q) || (d.tags && d.tags.some(t => t.toLowerCase().includes(q)));
    const matchesBucket = bucket === "all" || d.color_bucket === bucket;
    const matchesShape = shape === "all" || d.shape_category === shape;
    return matchesQ && matchesBucket && matchesShape;
  });

  renderGallery(filtered);
}

function sortGallery() {
  const sort = document.getElementById("gallerySort").value;
  if (sort === "hue") catalogData.sort((a, b) => a.dominant_hue - b.dominant_hue);
  else if (sort === "complexity") catalogData.sort((a, b) => a.shape_complexity - b.shape_complexity);
  else if (sort === "brightness") catalogData.sort((a, b) => a.dominant_value - b.dominant_value);
  else catalogData.sort((a, b) => a.book_sequence_index - b.book_sequence_index);
  filterGallery();
}

function openModal(filename) {
  const item = catalogData.find(d => d.file_name === filename);
  if (!item) return;

  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");
  const rgb = item.dominant_rgb ? `rgb(${item.dominant_rgb.join(',')})` : '#555';

  body.innerHTML = `
    <div class="modal-grid">
      <div class="modal-img-wrap"><img src="/image/${encodeURIComponent(item.file_name)}" alt="${item.file_name}" /></div>
      <div class="modal-info-list">
        <h2>${item.file_name}</h2>
        <div class="modal-info-row"><span>Book Sequence #</span><strong>${item.book_sequence_index}</strong></div>
        <div class="modal-info-row"><span>Color Category</span><strong>${item.color_bucket.toUpperCase()}</strong></div>
        <div class="modal-info-row"><span>Dominant Hue</span><strong>${item.dominant_hue}°</strong></div>
        <div class="modal-info-row"><span>Orientation</span><strong>${item.orientation} (${item.aspect_ratio})</strong></div>
        <div class="modal-info-row"><span>Shape Complexity</span><strong>${item.shape_complexity}</strong></div>
        <div class="modal-info-row"><span>Shape Category</span><strong>${item.shape_category}</strong></div>
        <div class="modal-info-row"><span>Contour Count</span><strong>${item.num_contours}</strong></div>
        <div class="modal-info-row"><span>Tags</span><strong>${(item.tags || []).join(', ')}</strong></div>
      </div>
    </div>
  `;
  modal.classList.add("active");
}

function closeModal(event) {
  document.getElementById("detailModal").classList.remove("active");
}

// ==========================================================
// EXHIBITION WALL STUDIO (WHITEBOARD)
// ==========================================================
let activeWallConfig = {
  id: null,
  setName: "",
  bgColor: "#E8E5DF",
  wallWidth: 2400,
  wallHeight: 1200,
  items: []
};

let selectedWallItemIdx = null;
let wallInteractionMode = 'crop'; // 'crop' or 'move'

function setWallInteractionMode(mode) {
  wallInteractionMode = mode;
  const moveBtn = document.getElementById("wallModeMoveBtn");
  const cropBtn = document.getElementById("wallModeCropBtn");
  const viewport = document.getElementById("exhibitionWallViewport");

  if (moveBtn) moveBtn.classList.toggle("active", mode === 'move');
  if (cropBtn) cropBtn.classList.toggle("active", mode === 'crop');
  if (viewport) viewport.classList.toggle("wall-mode-move", mode === 'move');
}

// Global listener for Ctrl key to show move cursor and enable instant move
window.addEventListener("keydown", (e) => {
  if (e.key === "Control") {
    const viewport = document.getElementById("exhibitionWallViewport");
    if (viewport) viewport.classList.add("wall-ctrl-held");
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "Control") {
    const viewport = document.getElementById("exhibitionWallViewport");
    if (viewport) viewport.classList.remove("wall-ctrl-held");
  }
});

function openExhibitionWallForSet(sourceType, index) {
  const set = sourceType === 'saved' ? savedSets[index] : currentSets[index];
  if (!set || !set.images || !set.images.length) return;

  const setName = set.name || set.suggestedName || `Set_${index + 1}`;
  selectedWallItemIdx = null;
  
  // Check if we have an existing saved wall layout for this set
  const existingWall = savedWalls.find(w => w.setName === setName);

  if (existingWall) {
    activeWallConfig = JSON.parse(JSON.stringify(existingWall));
    // Ensure all items have crop framing and color properties
    activeWallConfig.items.forEach((item, idx) => {
      if (item.cropZoom == null) item.cropZoom = 1.0;
      if (item.cropX == null) item.cropX = 0;
      if (item.cropY == null) item.cropY = 0;
      if (item.colorConfig) {
        updateSvgCurveFilter(idx, item.colorConfig);
      }
    });
  } else {
    // Generate fresh default exhibition layout with full natural proportions
    const count = set.images.length;
    let totalSpan = 0;
    const items = set.images.map((img, idx) => {
      const catItem = catalogData.find(c => c.file_name === img.file_name);
      const isPortrait = catItem ? catItem.orientation === "portrait" : false;
      const baseW = isPortrait ? 280 : 420;
      const baseH = isPortrait ? 420 : 280;
      totalSpan += (baseW + 50);

      return {
        file_name: img.file_name,
        width: baseW,
        height: baseH,
        shape: "rectangle",
        rotation: img.rotation || 0,
        cropZoom: 1.0,
        cropX: 0,
        cropY: 0
      };
    });

    totalSpan -= 40;
    // Compute container viewport bounds or fallback to standard 1400x700
    const vp = document.getElementById("exhibitionWallViewport");
    const boardW = vp && vp.clientWidth > 400 ? vp.clientWidth : 1400;
    const boardH = vp && vp.clientHeight > 300 ? vp.clientHeight : 720;

    // Scale down photos if totalSpan exceeds 85% of board width
    const maxAvailableWidth = boardW * 0.85;
    let scaleRatio = 1.0;
    if (totalSpan > maxAvailableWidth) {
      scaleRatio = maxAvailableWidth / totalSpan;
    }

    let adjustedTotalSpan = 0;
    items.forEach(item => {
      item.width = Math.round(item.width * scaleRatio);
      item.height = Math.round(item.height * scaleRatio);
      adjustedTotalSpan += item.width + Math.round(40 * scaleRatio);
    });
    adjustedTotalSpan -= Math.round(40 * scaleRatio);

    let curX = Math.max(40, Math.round((boardW - adjustedTotalSpan) / 2));
    items.forEach((item) => {
      item.x = curX;
      item.y = Math.round((boardH - item.height) / 2);
      curX += item.width + Math.round(40 * scaleRatio);
    });

    activeWallConfig = {
      id: "wall_" + Date.now(),
      setName: setName,
      bgColor: "#E8E5DF",
      wallWidth: boardW,
      wallHeight: boardH,
      items: items
    };
  }

  // Update UI Elements
  document.getElementById("wallSetName").textContent = activeWallConfig.setName;
  document.getElementById("wallBgColor").value = activeWallConfig.bgColor;
  document.getElementById("exhibitionWallViewport").style.backgroundColor = activeWallConfig.bgColor;
  document.getElementById("wallModal").style.display = "flex";

  // Select first item by default
  selectWallItem(0);
  renderWallBoard();
}

function closeWallModal() {
  document.getElementById("wallModal").style.display = "none";
  selectedWallItemIdx = null;
}

function updateWallBg(color) {
  activeWallConfig.bgColor = color;
  document.getElementById("wallBgColor").value = color;
  document.getElementById("exhibitionWallViewport").style.backgroundColor = color;
}

function selectWallItem(idx) {
  selectedWallItemIdx = idx;
  const item = activeWallConfig.items[idx];
  const controlsEl = document.getElementById("selectedImageControls");
  const hintEl = document.getElementById("noImageSelectedHint");

  if (item && controlsEl) {
    controlsEl.style.display = "flex";
    if (hintEl) hintEl.style.display = "none";
    document.getElementById("selectedImageLabel").textContent = `PHOTO #${idx + 1}`;
    if (document.getElementById("selectedImageShape")) {
      document.getElementById("selectedImageShape").value = item.shape || "rectangle";
    }
  } else if (controlsEl) {
    controlsEl.style.display = "none";
    if (hintEl) hintEl.style.display = "block";
  }

  // Highlight on board
  document.querySelectorAll(".wall-photo-node").forEach((node, nIdx) => {
    node.classList.toggle("is-selected", nIdx === idx);
  });
}

function applyShapeToSelected(shape) {
  if (selectedWallItemIdx !== null && activeWallConfig.items[selectedWallItemIdx]) {
    activeWallConfig.items[selectedWallItemIdx].shape = shape;
    renderWallBoard();
  }
}

function applyStandardSizeToSelected(sizeKey) {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  const catItem = catalogData.find(c => c.file_name === item.file_name);
  const isPortrait = catItem ? catItem.orientation === "portrait" : false;

  // Proportional standard sizes fitted cleanly to wall
  const sizeMap = {
    "natural": isPortrait ? { w: 200, h: 300 } : { w: 300, h: 200 },
    "20x20": { w: 220, h: 220 },
    "30x20": isPortrait ? { w: 180, h: 270 } : { w: 270, h: 180 },
    "40x30": isPortrait ? { w: 210, h: 280 } : { w: 280, h: 210 },
    "50x40": isPortrait ? { w: 220, h: 275 } : { w: 275, h: 220 },
    "60x45": isPortrait ? { w: 240, h: 320 } : { w: 320, h: 240 },
    "70x50": isPortrait ? { w: 250, h: 350 } : { w: 350, h: 250 },
    "60x30": isPortrait ? { w: 160, h: 320 } : { w: 320, h: 160 },
    "90x30": isPortrait ? { w: 130, h: 390 } : { w: 390, h: 130 }
  };

  const dim = sizeMap[sizeKey] || sizeMap["natural"];
  item.width = dim.w;
  item.height = dim.h;
  item.cropZoom = 1.0;
  item.cropX = 0;
  item.cropY = 0;
  renderWallBoard();
}

function resetSelectedToNaturalSize() {
  applyStandardSizeToSelected("natural");
}

function applyCropZoomToSelected(delta) {
  if (selectedWallItemIdx !== null && activeWallConfig.items[selectedWallItemIdx]) {
    const item = activeWallConfig.items[selectedWallItemIdx];
    item.cropZoom = Math.max(1.0, Math.min(4.0, Math.round(((item.cropZoom || 1.0) + delta) * 100) / 100));
    renderWallBoard();
  }
}

function resetCropOnSelected() {
  if (selectedWallItemIdx !== null && activeWallConfig.items[selectedWallItemIdx]) {
    const item = activeWallConfig.items[selectedWallItemIdx];
    item.cropZoom = 1.0;
    item.cropX = 0;
    item.cropY = 0;
    renderWallBoard();
  }
}

function resetWallArrangement() {
  if (!activeWallConfig.items.length) return;
  const count = activeWallConfig.items.length;
  let totalSpan = 0;

  activeWallConfig.items.forEach(item => {
    const catItem = catalogData.find(c => c.file_name === item.file_name);
    const isPortrait = catItem ? catItem.orientation === "portrait" : false;
    item.width = isPortrait ? 220 : 330;
    item.height = isPortrait ? 330 : 220;
    item.shape = "rectangle";
    item.rotation = 0;
    item.cropZoom = 1.0;
    item.cropX = 0;
    item.cropY = 0;
    totalSpan += item.width + 40;
  });

  totalSpan -= 40;
  const vp = document.getElementById("exhibitionWallViewport");
  const boardW = vp && vp.clientWidth > 400 ? vp.clientWidth : 1400;
  const boardH = vp && vp.clientHeight > 300 ? vp.clientHeight : 720;

  const maxAvailableWidth = boardW * 0.85;
  let scaleRatio = 1.0;
  if (totalSpan > maxAvailableWidth) {
    scaleRatio = maxAvailableWidth / totalSpan;
  }

  let adjustedTotalSpan = 0;
  activeWallConfig.items.forEach(item => {
    item.width = Math.round(item.width * scaleRatio);
    item.height = Math.round(item.height * scaleRatio);
    adjustedTotalSpan += item.width + Math.round(40 * scaleRatio);
  });
  adjustedTotalSpan -= Math.round(40 * scaleRatio);

  let curX = Math.max(40, Math.round((boardW - adjustedTotalSpan) / 2));
  activeWallConfig.items.forEach((item) => {
    item.x = curX;
    item.y = Math.round((boardH - item.height) / 2);
    curX += item.width + Math.round(40 * scaleRatio);
  });

  renderWallBoard();
}

function renderWallBoard() {
  const board = document.getElementById("wallCanvasBoard");
  board.innerHTML = "";

  activeWallConfig.items.forEach((item, idx) => {
    const node = document.createElement("div");
    node.className = `wall-photo-node ${idx === selectedWallItemIdx ? 'is-selected' : ''}`;
    node.style.left = `${item.x}px`;
    node.style.top = `${item.y}px`;
    node.style.width = `${item.width}px`;
    node.style.height = `${item.height}px`;
    node.dataset.idx = idx;

    const maskClass = `mask-${item.shape || 'rectangle'}`;
    const rot = item.rotation || 0;
    const zoom = Math.max(1.0, item.cropZoom || 1.0);
    const cropX = item.cropX || 0;
    const cropY = item.cropY || 0;

    // Constrain crop to frame bounds
    clampCropItem(item);
    const filterStyle = getColorFilterCss(item.colorConfig);
    const imgTransform = `transform: translate(${item.cropX}px, ${item.cropY}px) rotate(${rot}deg) scale(${zoom}); filter: ${filterStyle};`;

    node.innerHTML = `
      <div class="wall-photo-inner ${maskClass}">
        <img 
          src="/image/${encodeURIComponent(item.file_name)}" 
          alt="${item.file_name}" 
          class="wall-draggable-crop"
          style="${imgTransform}" 
          title="Drag to crop/pan • Double-click for Fullscreen RGB Curves Studio"
        />
      </div>
      <div class="wall-resize-handle handle-se" title="Crop & resize corner" onmousedown="initResizeWallItem(event, ${idx}, 'se')"></div>
      <div class="wall-resize-handle handle-sw" title="Crop & resize corner" onmousedown="initResizeWallItem(event, ${idx}, 'sw')"></div>
      <div class="wall-resize-handle handle-ne" title="Crop & resize corner" onmousedown="initResizeWallItem(event, ${idx}, 'ne')"></div>
      <div class="wall-resize-handle handle-nw" title="Crop & resize corner" onmousedown="initResizeWallItem(event, ${idx}, 'nw')"></div>
    `;

    // Click to select
    node.onclick = (e) => {
      e.stopPropagation();
      selectWallItem(idx);
    };

    // Double-click to open almost full-screen RGB Curve editor
    node.ondblclick = (e) => {
      e.stopPropagation();
      selectWallItem(idx);
      openColorCurvesModalForSelected();
    };

    // Attach Free Move on Frame Box or Internal Crop Pan
    node.onmousedown = (e) => {
      if (e.target.classList.contains('wall-resize-handle')) return;
      selectWallItem(idx);
      // Move whole frame across wall if:
      // 1. Ctrl / Cmd key is pressed, OR
      // 2. Alt / Shift key is pressed, OR
      // 3. Move mode is active on top toolbar, OR
      // 4. Clicked on frame container directly
      const shouldMoveFrame = e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
                              wallInteractionMode === 'move' ||
                              e.target.classList.contains('wall-photo-inner') ||
                              e.target.classList.contains('wall-photo-node');

      if (shouldMoveFrame) {
        initDragWallItem(e, idx, node);
      } else {
        // Drag photo inside frame for cropping pan
        initCropPanWallItem(e, idx, node);
      }
    };

    // Wheel zoom crop inside frame
    node.onwheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectWallItem(idx);
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      item.cropZoom = Math.max(1.0, Math.min(5.0, Math.round(((item.cropZoom || 1.0) + delta) * 100) / 100));
      clampCropItem(item);
      const imgEl = node.querySelector('img.wall-draggable-crop');
      if (imgEl) {
        imgEl.style.transform = `translate(${item.cropX}px, ${item.cropY}px) rotate(${item.rotation || 0}deg) scale(${item.cropZoom})`;
      }
    };

    board.appendChild(node);
  });
}

// Ensure photo covers frame completely: no empty border/background exposed
function clampCropItem(item) {
  const zoom = Math.max(1.0, item.cropZoom || 1.0);
  // Maximum pan allowable so image edges never pull inward past frame
  const maxPanX = Math.max(0, Math.round(((zoom - 1.0) * item.width) / 2));
  const maxPanY = Math.max(0, Math.round(((zoom - 1.0) * item.height) / 2));

  item.cropX = Math.max(-maxPanX, Math.min(maxPanX, item.cropX || 0));
  item.cropY = Math.max(-maxPanY, Math.min(maxPanY, item.cropY || 0));
}

// Drag entire picture frame across exhibition wall
function initDragWallItem(e, idx, node) {
  if (e.button !== 0) return;
  e.preventDefault();

  node.classList.add("is-dragging");
  const item = activeWallConfig.items[idx];
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const startX = item.x;
  const startY = item.y;

  function onMouseMove(moveEvent) {
    const dx = moveEvent.clientX - startMouseX;
    const dy = moveEvent.clientY - startMouseY;
    const maxW = (activeWallConfig.wallWidth || 1400) - item.width;
    const maxH = (activeWallConfig.wallHeight || 720) - item.height;
    item.x = Math.max(0, Math.min(Math.max(0, maxW), Math.round(startX + dx)));
    item.y = Math.max(0, Math.min(Math.max(0, maxH), Math.round(startY + dy)));
    node.style.left = `${item.x}px`;
    node.style.top = `${item.y}px`;
  }

  function onMouseUp() {
    node.classList.remove("is-dragging");
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

// Pan & crop photo strictly within frame boundaries
function initCropPanWallItem(e, idx, node) {
  if (e.button !== 0) return;
  e.preventDefault();

  const item = activeWallConfig.items[idx];
  const imgEl = node.querySelector('img.wall-draggable-crop');
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const startCropX = item.cropX || 0;
  const startCropY = item.cropY || 0;

  function onMouseMove(moveEvent) {
    const dx = moveEvent.clientX - startMouseX;
    const dy = moveEvent.clientY - startMouseY;
    item.cropX = Math.round(startCropX + dx);
    item.cropY = Math.round(startCropY + dy);
    clampCropItem(item);
    if (imgEl) {
      imgEl.style.transform = `translate(${item.cropX}px, ${item.cropY}px) rotate(${item.rotation || 0}deg) scale(${item.cropZoom || 1.0})`;
    }
  }

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

// Free-form corner crop/resize: grab any corner and crop freely regardless of original shape
function initResizeWallItem(e, idx, corner = 'se') {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();

  selectWallItem(idx);
  const item = activeWallConfig.items[idx];
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const startX = item.x;
  const startY = item.y;
  const startW = item.width;
  const startH = item.height;

  const node = document.querySelector(`.wall-photo-node[data-idx="${idx}"]`);

  function onMouseMove(moveEvent) {
    const dx = moveEvent.clientX - startMouseX;
    const dy = moveEvent.clientY - startMouseY;

    let newX = startX;
    let newY = startY;
    let newW = startW;
    let newH = startH;

    if (corner === 'se') {
      newW = Math.max(120, Math.min(1800, startW + dx));
      newH = Math.max(120, Math.min(1100, startH + dy));
    } else if (corner === 'sw') {
      newW = Math.max(120, Math.min(1800, startW - dx));
      newH = Math.max(120, Math.min(1100, startH + dy));
      newX = startX + (startW - newW);
    } else if (corner === 'ne') {
      newW = Math.max(120, Math.min(1800, startW + dx));
      newH = Math.max(120, Math.min(1100, startH - dy));
      newY = startY + (startH - newH);
    } else if (corner === 'nw') {
      newW = Math.max(120, Math.min(1800, startW - dx));
      newH = Math.max(120, Math.min(1100, startH - dy));
      newX = startX + (startW - newW);
      newY = startY + (startH - newH);
    }

    item.x = Math.round(newX);
    item.y = Math.round(newY);
    item.width = Math.round(newW);
    item.height = Math.round(newH);
    clampCropItem(item);

    if (node) {
      node.style.left = `${item.x}px`;
      node.style.top = `${item.y}px`;
      node.style.width = `${item.width}px`;
      node.style.height = `${item.height}px`;
      const imgEl = node.querySelector('img.wall-draggable-crop');
      if (imgEl) {
        imgEl.style.transform = `translate(${item.cropX}px, ${item.cropY}px) rotate(${item.rotation || 0}deg) scale(${item.cropZoom || 1.0})`;
      }
    }
  }

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    renderWallBoard();
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

async function saveExhibitionWall() {
  activeWallConfig.saved_at = new Date().toISOString();

  // Find or insert in savedWalls
  const existingIdx = savedWalls.findIndex(w => w.setName === activeWallConfig.setName);
  if (existingIdx >= 0) {
    savedWalls[existingIdx] = JSON.parse(JSON.stringify(activeWallConfig));
  } else {
    savedWalls.push(JSON.parse(JSON.stringify(activeWallConfig)));
  }

  try {
    const res = await fetch("/api/saved_exhibition_walls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedWalls, null, 2)
    });
    const data = await res.json();
    alert(`Exhibition Wall arrangement saved successfully for "${activeWallConfig.setName}"! Synchronized to disk.`);
  } catch (err) {
    alert("Error saving exhibition wall: " + err);
  }
}

// ==========================================================
// COLOR & RGB CURVES STUDIO (FULLSCREEN MODAL + REAL-TIME)
// ==========================================================
let activeCurveChannel = 'master'; // 'master', 'red', 'green', 'blue'
let activeCurveDragPoint = null;

function getDefaultColorConfig() {
  return {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    tint: 0,
    gamma: 1.0,
    curves: {
      master: [
        { x: 0, y: 0 },
        { x: 0.25, y: 0.25 },
        { x: 0.5, y: 0.5 },
        { x: 0.75, y: 0.75 },
        { x: 1, y: 1 }
      ],
      red: [
        { x: 0, y: 0 },
        { x: 0.25, y: 0.25 },
        { x: 0.5, y: 0.5 },
        { x: 0.75, y: 0.75 },
        { x: 1, y: 1 }
      ],
      green: [
        { x: 0, y: 0 },
        { x: 0.25, y: 0.25 },
        { x: 0.5, y: 0.5 },
        { x: 0.75, y: 0.75 },
        { x: 1, y: 1 }
      ],
      blue: [
        { x: 0, y: 0 },
        { x: 0.25, y: 0.25 },
        { x: 0.5, y: 0.5 },
        { x: 0.75, y: 0.75 },
        { x: 1, y: 1 }
      ]
    }
  };
}

function isCurveIdentity(pts) {
  if (!pts || !pts.length) return true;
  for (let i = 0; i < pts.length; i++) {
    if (Math.abs(pts[i].x - pts[i].y) > 0.005) return false;
  }
  return true;
}

function isColorConfigIdentity(cfg) {
  if (!cfg) return true;
  if (cfg.brightness !== 100 || cfg.contrast !== 100 || cfg.saturation !== 100) return false;
  if (cfg.warmth !== 0 || cfg.tint !== 0 || (cfg.gamma && cfg.gamma !== 1.0)) return false;
  if (!cfg.curves) return true;
  return isCurveIdentity(cfg.curves.master) &&
         isCurveIdentity(cfg.curves.red) &&
         isCurveIdentity(cfg.curves.green) &&
         isCurveIdentity(cfg.curves.blue);
}

function getColorFilterCss(cfg) {
  if (!cfg || isColorConfigIdentity(cfg)) return "none";
  let filterStr = "";
  if (cfg.brightness !== 100) filterStr += `brightness(${cfg.brightness}%) `;
  if (cfg.contrast !== 100) filterStr += `contrast(${cfg.contrast}%) `;
  if (cfg.saturation !== 100) filterStr += `saturate(${cfg.saturation}%) `;
  if (cfg.warmth && cfg.warmth !== 0) {
    if (cfg.warmth > 0) {
      filterStr += `sepia(${cfg.warmth * 0.45}%) `;
    } else {
      filterStr += `hue-rotate(${cfg.warmth * 0.4}deg) `;
    }
  }
  if (cfg.tint && cfg.tint !== 0) {
    filterStr += `hue-rotate(${cfg.tint * 0.6}deg) `;
  }
  
  // Only attach SVG filter if curves or gamma actually deviate from identity
  const needsCurveFilter = (cfg.gamma && cfg.gamma !== 1.0) ||
    !isCurveIdentity(cfg.curves.master) ||
    !isCurveIdentity(cfg.curves.red) ||
    !isCurveIdentity(cfg.curves.green) ||
    !isCurveIdentity(cfg.curves.blue);

  if (needsCurveFilter && cfg.filterId) {
    filterStr += `url(#${cfg.filterId}) `;
  }
  return filterStr.trim() || "none";
}

function updateSvgCurveFilter(idx, cfg) {
  const svgEl = document.getElementById("wallFiltersSvg");
  if (!svgEl || !cfg) return;

  const filterId = `wall_curve_filter_${idx}`;
  cfg.filterId = filterId;

  let existing = document.getElementById(filterId);
  if (!existing) {
    existing = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    existing.id = filterId;
    svgEl.appendChild(existing);
  }

  // Build feComponentTransfer lookup tables
  const masterTable = buildInterpolatedCurveTable(cfg.curves.master, cfg.gamma || 1.0);
  const redTable = buildInterpolatedCurveTable(cfg.curves.red, 1.0);
  const greenTable = buildInterpolatedCurveTable(cfg.curves.green, 1.0);
  const blueTable = buildInterpolatedCurveTable(cfg.curves.blue, 1.0);

  // Combine master with individual channels
  const combinedR = masterTable.map((v, i) => Math.min(1, Math.max(0, v * (redTable[i] || 1))));
  const combinedG = masterTable.map((v, i) => Math.min(1, Math.max(0, v * (greenTable[i] || 1))));
  const combinedB = masterTable.map((v, i) => Math.min(1, Math.max(0, v * (blueTable[i] || 1))));

  existing.innerHTML = `
    <feComponentTransfer color-interpolation-filters="sRGB">
      <feFuncR type="table" tableValues="${combinedR.map(v => v.toFixed(4)).join(' ')}" />
      <feFuncG type="table" tableValues="${combinedG.map(v => v.toFixed(4)).join(' ')}" />
      <feFuncB type="table" tableValues="${combinedB.map(v => v.toFixed(4)).join(' ')}" />
    </feComponentTransfer>
  `;
}

// Monotone Cubic Spline Interpolation (Fritsch-Carlson)
function createMonotoneCubicSpline(pts) {
  const n = pts.length;
  if (n === 0) return (x) => x;
  if (n === 1) return () => pts[0].y;
  
  // Sort points
  const sorted = [...pts].sort((a, b) => a.x - b.x);
  const xs = sorted.map(p => p.x);
  const ys = sorted.map(p => p.y);

  // Consecutive slopes
  const dxs = [];
  const ms = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    const dy = ys[i + 1] - ys[i];
    dxs.push(dx);
    ms.push(dx === 0 ? 0 : dy / dx);
  }

  // Tangents at control points
  const c1s = [ms[0]];
  for (let i = 0; i < dxs.length - 1; i++) {
    const m = ms[i];
    const mNext = ms[i + 1];
    if (m * mNext <= 0) {
      c1s.push(0);
    } else {
      const dx_ = dxs[i];
      const dxNext = dxs[i + 1];
      const common = dx_ + dxNext;
      c1s.push(3 * common / ((common + dxNext) / m + (common + dx_) / mNext));
    }
  }
  c1s.push(ms[ms.length - 1]);

  // Quadratic/cubic coefficients
  const c2s = [];
  const c3s = [];
  for (let i = 0; i < c1s.length - 1; i++) {
    const c1 = c1s[i];
    const m = ms[i];
    const invDx = 1 / dxs[i];
    const common = c1 + c1s[i + 1] - 2 * m;
    c2s.push((m - c1 - common) * invDx);
    c3s.push(common * invDx * invDx);
  }

  return function evaluate(x) {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];

    let i = 0;
    while (i < xs.length - 2 && x > xs[i + 1]) {
      i++;
    }

    const diff = x - xs[i];
    const yVal = ys[i] + c1s[i] * diff + c2s[i] * diff * diff + c3s[i] * diff * diff * diff;
    return Math.max(0, Math.min(1, yVal));
  };
}

function buildInterpolatedCurveTable(pts, gamma = 1.0) {
  const spline = createMonotoneCubicSpline(pts);
  const table = [];
  const SAMPLES = 64;

  for (let i = 0; i < SAMPLES; i++) {
    const x = i / (SAMPLES - 1);
    let y = spline(x);
    if (gamma !== 1.0 && y > 0) {
      y = Math.pow(Math.max(0, Math.min(1, y)), 1 / gamma);
    }
    table.push(Math.max(0, Math.min(1, y)));
  }
  return table;
}

function openColorCurvesModalForSelected() {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;

  const item = activeWallConfig.items[selectedWallItemIdx];
  if (!item.colorConfig) {
    item.colorConfig = getDefaultColorConfig();
  }

  document.getElementById("colorCurvesPhotoLabel").textContent = `PHOTO #${selectedWallItemIdx + 1} (${item.file_name})`;
  const previewImg = document.getElementById("curveModalPreviewImg");
  previewImg.src = `/image/${encodeURIComponent(item.file_name)}`;

  // Populate slider values
  syncSlidersFromConfig(item.colorConfig);

  // Switch to Master channel tab by default
  switchCurveChannel('master');

  // Update SVG curve filter & real-time preview
  updateSvgCurveFilter(selectedWallItemIdx, item.colorConfig);
  applyCurrentColorToPreview();

  document.getElementById("colorCurvesModal").style.display = "flex";
  initCurveCanvas();
}

function closeColorCurvesModal() {
  document.getElementById("colorCurvesModal").style.display = "none";
  // Re-render exhibition wall node with updated filter
  renderWallBoard();
}

function syncSlidersFromConfig(cfg) {
  if (!cfg) return;
  const updateSlider = (id, val, textVal) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
    const txt = document.getElementById("val" + id.replace("slider", ""));
    if (txt) txt.textContent = textVal;
  };
  updateSlider("sliderBrightness", cfg.brightness, `${cfg.brightness}%`);
  updateSlider("sliderContrast", cfg.contrast, `${cfg.contrast}%`);
  updateSlider("sliderSaturation", cfg.saturation, `${cfg.saturation}%`);
  updateSlider("sliderWarmth", cfg.warmth, cfg.warmth);
  updateSlider("sliderTint", cfg.tint, cfg.tint);
  updateSlider("sliderGamma", cfg.gamma, Number(cfg.gamma).toFixed(2));
}

function onColorSliderChange(key, val) {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  if (!item.colorConfig) item.colorConfig = getDefaultColorConfig();

  const num = parseFloat(val);
  item.colorConfig[key] = num;

  if (key === 'brightness') document.getElementById("valBrightness").textContent = `${num}%`;
  if (key === 'contrast') document.getElementById("valContrast").textContent = `${num}%`;
  if (key === 'saturation') document.getElementById("valSaturation").textContent = `${num}%`;
  if (key === 'warmth') document.getElementById("valWarmth").textContent = num;
  if (key === 'tint') document.getElementById("valTint").textContent = num;
  if (key === 'gamma') document.getElementById("valGamma").textContent = num.toFixed(2);

  updateSvgCurveFilter(selectedWallItemIdx, item.colorConfig);
  applyCurrentColorToPreview();
  drawCurveCanvas();
}

function switchCurveChannel(channel) {
  activeCurveChannel = channel;
  document.querySelectorAll(".curve-tab-btn").forEach(btn => btn.classList.remove("active"));
  const tabEl = document.getElementById(`tabCurve${channel.charAt(0).toUpperCase() + channel.slice(1)}`);
  if (tabEl) tabEl.classList.add("active");
  drawCurveCanvas();
}

function resetActiveChannelCurve() {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  if (!item.colorConfig) item.colorConfig = getDefaultColorConfig();
  
  item.colorConfig.curves[activeCurveChannel] = [
    { x: 0, y: 0 },
    { x: 0.25, y: 0.25 },
    { x: 0.5, y: 0.5 },
    { x: 0.75, y: 0.75 },
    { x: 1, y: 1 }
  ];

  updateSvgCurveFilter(selectedWallItemIdx, item.colorConfig);
  applyCurrentColorToPreview();
  drawCurveCanvas();
}

function resetAllPhotoColor() {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  item.colorConfig = getDefaultColorConfig();
  syncSlidersFromConfig(item.colorConfig);
  updateSvgCurveFilter(selectedWallItemIdx, item.colorConfig);
  applyCurrentColorToPreview();
  drawCurveCanvas();
}

function resetSelectedPhotoColor() {
  resetActiveChannelCurve();
}

function applyCurrentColorToPreview() {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  const previewImg = document.getElementById("curveModalPreviewImg");
  if (previewImg) {
    previewImg.style.filter = getColorFilterCss(item.colorConfig);
  }
}

// Curve Canvas Drawing and Interactive Dragging
function initCurveCanvas() {
  const canvas = document.getElementById("rgbCurveCanvas");
  if (!canvas) return;

  canvas.onmousedown = (e) => {
    if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
    const item = activeWallConfig.items[selectedWallItemIdx];
    const pts = item.colorConfig.curves[activeCurveChannel];

    const rect = canvas.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / canvas.width;
    const mouseY = 1.0 - ((e.clientY - rect.top) / canvas.height);

    // Find closest point within threshold (or create a new point if clicking along the curve line)
    let closestIdx = -1;
    let minDist = 0.08;
    pts.forEach((pt, pIdx) => {
      const dist = Math.hypot(pt.x - mouseX, pt.y - mouseY);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = pIdx;
      }
    });

    if (closestIdx >= 0) {
      activeCurveDragPoint = closestIdx;
    } else {
      // User clicked directly on the line or canvas to bend it: insert new point
      const newPt = { x: Math.max(0.02, Math.min(0.98, mouseX)), y: Math.max(0, Math.min(1, mouseY)) };
      pts.push(newPt);
      pts.sort((a, b) => a.x - b.x);
      activeCurveDragPoint = pts.indexOf(newPt);
    }

    function onMouseMove(moveEvent) {
      if (activeCurveDragPoint === null) return;
      const mX = Math.max(0, Math.min(1, (moveEvent.clientX - rect.left) / canvas.width));
      const mY = Math.max(0, Math.min(1, 1.0 - ((moveEvent.clientY - rect.top) / canvas.height)));

      // First point (x=0) and last point (x=1) lock horizontal axis
      if (activeCurveDragPoint === 0) {
        pts[0].y = mY;
      } else if (activeCurveDragPoint === pts.length - 1) {
        pts[pts.length - 1].y = mY;
      } else {
        pts[activeCurveDragPoint].x = mX;
        pts[activeCurveDragPoint].y = mY;
      }

      pts.sort((a, b) => a.x - b.x);
      updateSvgCurveFilter(selectedWallItemIdx, item.colorConfig);
      applyCurrentColorToPreview();
      drawCurveCanvas();
    }

    function onMouseUp() {
      activeCurveDragPoint = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  drawCurveCanvas();
}

function drawCurveCanvas() {
  const canvas = document.getElementById("rgbCurveCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  // 1. Draw Grid lines (4x4)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const p = (W / 4) * i;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, H);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(W, p);
    ctx.stroke();
  }

  // 2. Draw Diagonal reference line
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(W, 0);
  ctx.stroke();
  ctx.setLineDash([]);

  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  if (!item.colorConfig) item.colorConfig = getDefaultColorConfig();

  const pts = item.colorConfig.curves[activeCurveChannel];

  // Channel color
  let strokeColor = "#ffffff";
  if (activeCurveChannel === 'red') strokeColor = "#ef4444";
  if (activeCurveChannel === 'green') strokeColor = "#22c55e";
  if (activeCurveChannel === 'blue') strokeColor = "#3b82f6";

  // 3. Draw Smooth Monotone Spline Curve (120 fine steps)
  const spline = createMonotoneCubicSpline(pts);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const STEPS = 120;
  for (let s = 0; s <= STEPS; s++) {
    const xNorm = s / STEPS;
    const yNorm = spline(xNorm);
    const px = xNorm * W;
    const py = (1.0 - yNorm) * H;
    if (s === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 4. Draw Interactive Control Points
  pts.forEach((pt) => {
    const cx = pt.x * W;
    const cy = (1.0 - pt.y) * H;

    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

window.addEventListener("DOMContentLoaded", initApp);

