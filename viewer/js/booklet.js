// ==========================================================
// 2-PAGE CANVAS STUDIO LOGIC
// ==========================================================
let canvasInteractionMode = 'crop'; // 'crop' or 'move'

function setCanvasInteractionMode(mode) {
  canvasInteractionMode = mode;
  renderCanvasesUI();
}

function updateShapeType(canvasIdx, sIdx, val) {
  const canvas = activeCanvases[canvasIdx];
  if (canvas && canvas.shapes && canvas.shapes[sIdx]) {
    canvas.shapes[sIdx].type = val;
    renderCanvasesUI();
  }
}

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

    // A canvas is ONLY considered saved if an entry in savedCanvases has matching id and matching content
    const isSaved = savedCanvases.some(sc => {
      if (sc.id !== canvas.id) return false;
      if (!sc.images || !canvas.images || sc.images.length !== canvas.images.length) return false;
      const sameImgs = sc.images.every((img, i) => img === canvas.images[i]);
      const sameShapes = JSON.stringify(sc.shapes || []) === JSON.stringify(canvas.shapes || []);
      const sameBg = (sc.bgColor || '#F4F1EA') === (canvas.bgColor || '#F4F1EA');
      const sameLayout = sc.layoutMode === canvas.layoutMode;
      return sameImgs && sameShapes && sameBg && sameLayout;
    });

    // Toolbar Header for Canvas (2-Line Editorial Studio Toolbar)
    const ctrlBarHtml = `
      <div class="canvas-ctrl-bar" style="flex-direction:column;align-items:stretch;gap:0.65rem;padding:0.75rem 1rem;">
        <!-- LINE 1: Title, Pages, Layout, Frame Shape, and Save Canvas -->
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
          <div style="display:flex;align-items:center;gap:0.75rem;">
            <input type="text" class="canvas-title-edit" value="${canvas.title}" onchange="updateCanvasField(${idx}, 'title', this.value)" />
            <span style="font-size:0.75rem;color:var(--text-muted);">Pages ${canvas.pageNumberLeft}-${canvas.pageNumberRight}</span>
          </div>

          <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
            <!-- Layout Selector -->
            <select onchange="updateCanvasField(${idx}, 'layoutMode', this.value)">
              <option value="hero-duo" ${canvas.layoutMode === 'hero-duo' ? 'selected' : ''}>Layout: 3-Photo Hero & Duo</option>
              <option value="bleed-double" ${canvas.layoutMode === 'bleed-double' ? 'selected' : ''}>Layout: 1 Full-Bleed 2-Page Image</option>
              <option value="grid-four" ${canvas.layoutMode === 'grid-four' ? 'selected' : ''}>Layout: 4-Photo Balanced Grid</option>
              <option value="triptych-story" ${canvas.layoutMode === 'triptych-story' ? 'selected' : ''}>Layout: Triptych Story (1 Full + 2 Stack)</option>
              <option value="diptych-vertical" ${canvas.layoutMode === 'diptych-vertical' ? 'selected' : ''}>Layout: Vertical Diptych Columns</option>
              <option value="mosaic-six" ${canvas.layoutMode === 'mosaic-six' ? 'selected' : ''}>Layout: 6-Photo Gallery Mosaic</option>
              <option value="hero-arch" ${canvas.layoutMode === 'hero-arch' ? 'selected' : ''}>Layout: Hero Feature + Story Panel</option>
              <option value="panoramic-quad" ${canvas.layoutMode === 'panoramic-quad' ? 'selected' : ''}>Layout: 5-Photo Magazine Showcase</option>
            </select>

            <!-- Frame Shape Cut -->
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

            <!-- SAVE THIS CANVAS BUTTON -->
            <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveIndividualCanvas(${idx})">
              ${isSaved ? '✓ Canvas Saved' : '⭐ Save Canvas'}
            </button>
          </div>
        </div>

        <!-- LINE 2: All Editing Tools -->
        <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;padding-top:0.4rem;border-top:1px solid rgba(255,255,255,0.06);">
          <!-- Move vs Crop Mode Toggle -->
          <div class="wall-mode-toggle">
            <button class="btn-mode-toggle ${canvasInteractionMode === 'move' ? 'active' : ''}" 
              title="Move frame boxes across the canvas" 
              onclick="setCanvasInteractionMode('move')">
              <span class="mode-icon">✋</span> Move
            </button>
            <button class="btn-mode-toggle ${canvasInteractionMode === 'crop' ? 'active' : ''}" 
              title="Crop and pan photo inside frame" 
              onclick="setCanvasInteractionMode('crop')">
              <span class="mode-icon">✂️</span> Crop
            </button>
          </div>

          <!-- Add / Toggle Text Block -->
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.75rem;" onclick="toggleCanvasText(${idx})">
            📝 Text: ${canvas.showText !== false ? 'On' : 'Off'}
          </button>

          <!-- Editorial Font Selector -->
          <select style="font-size:0.75rem;padding:0.3rem 0.5rem;" onchange="updateCanvasField(${idx}, 'titleFont', this.value)">
            <option value="var(--font-serif)" ${canvas.titleFont === 'var(--font-serif)' ? 'selected' : ''}>Font: Playfair Display</option>
            <option value="var(--font-display)" ${canvas.titleFont === 'var(--font-display)' ? 'selected' : ''}>Font: Space Grotesk</option>
            <option value="var(--font-sans)" ${canvas.titleFont === 'var(--font-sans)' ? 'selected' : ''}>Font: Inter Neutral</option>
          </select>

          <!-- Background Color Badge -->
          <div class="color-input-badge" title="Canvas Page Background Color" style="display:flex;align-items:center;gap:5px;background:rgba(255,255,255,0.08);padding:3px 8px;border-radius:4px;border:1px solid rgba(255,255,255,0.18);cursor:pointer;">
            <input type="color" value="${canvas.bgColor || '#F4F1EA'}" onchange="updateCanvasField(${idx}, 'bgColor', this.value)" style="width:18px;height:18px;border:none;border-radius:50%;cursor:pointer;padding:0;background:none;" />
            <span style="font-size:0.75rem;font-weight:600;">Background</span>
          </div>

          <!-- Add New Frame Button -->
          <button class="btn btn-secondary" style="padding:0.35rem 0.65rem;font-size:0.75rem;background:var(--accent-primary);color:#fff;" onclick="addFrameToCanvas(${idx})">
            ＋ Add Frame
          </button>

          <!-- Add Decorative Solid Accent -->
          <button class="btn btn-secondary" style="padding:0.35rem 0.65rem;font-size:0.75rem;background:rgba(255,255,255,0.12);color:#fff;" onclick="addShapeToCanvas(${idx})">
            🔶 Add Solid
          </button>

          <!-- Solid Shape Preset Type Selector -->
          <select id="solidDefaultType_${idx}" title="Choose geometry for newly added solids" style="font-size:0.75rem;padding:0.3rem 0.5rem;" onchange="updateCanvasField(${idx}, 'defaultSolidShape', this.value)">
            <option value="arch" ${canvas.defaultSolidShape === 'arch' ? 'selected' : ''}>Solid: Arch</option>
            <option value="circle" ${canvas.defaultSolidShape === 'circle' ? 'selected' : ''}>Solid: Circle</option>
            <option value="pill" ${canvas.defaultSolidShape === 'pill' ? 'selected' : ''}>Solid: Pill</option>
            <option value="rectangle" ${canvas.defaultSolidShape === 'rectangle' ? 'selected' : ''}>Solid: Rectangle</option>
            <option value="soft" ${canvas.defaultSolidShape === 'soft' ? 'selected' : ''}>Solid: Soft Rounded</option>
            <option value="hexagon" ${canvas.defaultSolidShape === 'hexagon' ? 'selected' : ''}>Solid: Hexagon</option>
            <option value="diagonal" ${canvas.defaultSolidShape === 'diagonal' ? 'selected' : ''}>Solid: Diagonal</option>
          </select>

          <!-- Reset Moved / Resized Frames to Grid -->
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.75rem;" title="Reset all custom moved frames back to grid alignment" onclick="resetCanvasFrames(${idx})">
            🔄 Reset Frames
          </button>

          <!-- Swap Photos in this canvas -->
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.75rem;" onclick="shuffleCanvasPhotos(${idx})">
            ⇄ Swap Photos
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

      // Color filter & curves
      if (fData.colorConfig && typeof updateSvgCurveFilterById === 'function') {
        const filterId = `canvas_curve_filter_${idx}_${imgPosIdx}`;
        updateSvgCurveFilterById(filterId, fData.colorConfig);
      }
      const filterCss = (typeof getColorFilterCss === 'function' && fData.colorConfig) ? getColorFilterCss(fData.colorConfig) : 'none';

      const transformStyle = `transform: translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${safeScale}); filter: ${filterCss};`;

      const boxTransform = (fData.boxX || fData.boxY) ? `transform: translate(${fData.boxX || 0}px, ${fData.boxY || 0}px);` : '';

      return `
        <div class="masked-img-box ${maskClass}" style="height:${fData.customH || customHeight};position:relative;${boxTransform}" data-canvas-idx="${idx}" data-img-pos="${imgPosIdx}">
          <img 
            src="/image/${encodeURIComponent(imgFileName)}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
            onmousedown="startDragFraming(event, ${idx}, ${imgPosIdx})"
            onwheel="handleWheelZoom(event, ${idx}, ${imgPosIdx})"
            ondblclick="openColorCurvesModalForCanvasPhoto(${idx}, ${imgPosIdx}, false)"
            title="Drag with mouse to frame • Scroll wheel to zoom • Click ↻ to rotate • Double click for RGB Curves & Color Panel"
          />
          <div class="canvas-resize-handle handle-se" title="Drag to reshape frame" onmousedown="initResizeCanvasBox(event, ${idx}, ${imgPosIdx})"></div>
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

    // Helper to render decorative shape layers
    function renderCanvasShapes() {
      if (!canvas.shapes || !canvas.shapes.length) return "";
      return canvas.shapes.map((sh, sIdx) => {
        const z = sh.layer === "front" ? 15 : 2;
        const mask = `mask-${sh.type || 'arch'}`;
        return `
          <div class="canvas-decorative-shape ${mask}" 
            style="position:absolute;left:${sh.x}px;top:${sh.y}px;width:${sh.w}px;height:${sh.h}px;background:${sh.color};z-index:${z};opacity:${sh.opacity || 0.85};box-shadow:0 8px 24px rgba(0,0,0,0.12);"
            onmousedown="startDragShape(event, ${idx}, ${sIdx})">
            <div class="shape-controls-bar">
              <select onchange="updateShapeType(${idx}, ${sIdx}, this.value)" title="Choose Shape Cut" style="background:rgba(0,0,0,0.6);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:4px;font-size:0.7rem;padding:2px 4px;outline:none;">
                <option value="arch" ${sh.type === 'arch' ? 'selected' : ''}>Arch</option>
                <option value="circle" ${sh.type === 'circle' ? 'selected' : ''}>Circle</option>
                <option value="oval" ${sh.type === 'oval' ? 'selected' : ''}>Oval</option>
                <option value="pill" ${sh.type === 'pill' ? 'selected' : ''}>Pill</option>
                <option value="rectangle" ${sh.type === 'rectangle' ? 'selected' : ''}>Rectangle</option>
                <option value="soft" ${sh.type === 'soft' ? 'selected' : ''}>Soft (24px)</option>
                <option value="hexagon" ${sh.type === 'hexagon' ? 'selected' : ''}>Hexagon</option>
                <option value="diagonal" ${sh.type === 'diagonal' ? 'selected' : ''}>Diagonal</option>
              </select>
              <input type="color" value="${sh.color}" onchange="updateShapeColor(${idx}, ${sIdx}, this.value)" title="Shape Fill Color" />
              <button title="Bring to Foreground" onclick="toggleShapeLayer(${idx}, ${sIdx}, 'front')">⏫</button>
              <button title="Send to Background" onclick="toggleShapeLayer(${idx}, ${sIdx}, 'back')">⏬</button>
              <button title="Remove Shape" class="btn-del" onclick="removeShapeFromCanvas(${idx}, ${sIdx})">✕</button>
            </div>
          </div>
        `;
      }).join("");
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
    else if (canvas.layoutMode === "triptych-story") {
      viewportHtml = `
        <div class="spread-viewport ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${canvas.bgColor};">
          <div class="page-half left">
            ${renderMaskedImg(imgs[0], 0, "430px")}
            <div class="page-folio">${canvas.pageNumberLeft} — TRIPTYCH LEAD</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${renderMaskedImg(imgs[1], 1, "205px")}
              ${renderMaskedImg(imgs[2], 2, "205px")}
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
            ${renderMaskedImg(imgs[0], 0, "440px")}
            <div class="page-folio">${canvas.pageNumberLeft} — DIPTYCH 1</div>
          </div>
          <div class="page-half right">
            ${renderMaskedImg(imgs[1], 1, "440px")}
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
              ${renderMaskedImg(imgs[0], 0, "135px")}
              ${renderMaskedImg(imgs[1], 1, "135px")}
              ${renderMaskedImg(imgs[2], 2, "135px")}
            </div>
            <div class="page-folio">${canvas.pageNumberLeft} — MOSAIC</div>
          </div>
          <div class="page-half right">
            <div class="layout-grid-mosaic">
              ${renderMaskedImg(imgs[3], 3, "135px")}
              ${renderMaskedImg(imgs[4], 4, "135px")}
              ${renderMaskedImg(imgs[5], 5, "135px")}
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
            ${canvas.showText !== false ? `
              <div class="editorial-text-block">
                <input type="text" class="editorial-title-input" style="font-family:${titleFont};" value="${canvas.titleText}" onchange="updateCanvasField(${idx}, 'titleText', this.value)" />
                <textarea class="editorial-desc-input" onchange="updateCanvasField(${idx}, 'descText', this.value)">${canvas.descText}</textarea>
              </div>
            ` : ''}
            ${renderMaskedImg(imgs[0], 0, canvas.showText !== false ? "230px" : "420px")}
            <div class="page-folio">${canvas.pageNumberLeft} — EXPO COLLECTION</div>
          </div>
          <div class="page-half right">
            <div class="layout-stack-2">
              ${imgs.slice(1).map((imgName, pIdx) => renderMaskedImg(imgName, pIdx + 1, imgs.length > 3 ? "140px" : "185px")).join("")}
            </div>
            <div class="page-folio">${canvas.pageNumberRight}</div>
          </div>
        </div>
      `;
    }

    card.innerHTML = ctrlBarHtml + viewportHtml;
    // Inject shapes into spread-viewport so they overlay correctly
    const vpEl = card.querySelector('.spread-viewport');
    if (vpEl && canvas.shapes && canvas.shapes.length) {
      vpEl.insertAdjacentHTML('beforeend', renderCanvasShapes());
    }
    container.appendChild(card);
  });
}

function toggleCanvasText(idx) {
  const canvas = activeCanvases[idx];
  if (canvas) {
    canvas.showText = canvas.showText === false ? true : false;
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function resetCanvasFrames(idx) {
  const canvas = activeCanvases[idx];
  if (canvas) {
    canvas.framing = {};
    canvas.shapes = [];
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function updateCanvasField(idx, field, val) {
  if (activeCanvases[idx]) {
    activeCanvases[idx][field] = val;
    activeCanvases[idx].id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function shuffleCanvasPhotos(idx) {
  if (activeCanvases[idx]) {
    const shuffled = [...catalogData].sort(() => 0.5 - Math.random());
    activeCanvases[idx].images = shuffled.slice(0, 5).map(c => c.file_name);
    activeCanvases[idx].id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function addShapeToCanvas(canvasIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.shapes) canvas.shapes = [];

  const types = ["arch", "circle", "pill", "rectangle", "soft"];
  const colors = ["#D97706", "#2563EB", "#059669", "#DC2626", "#7C3AED", "#1E293B"];
  const pickType = canvas.defaultSolidShape || types[canvas.shapes.length % types.length];
  const pickColor = colors[canvas.shapes.length % colors.length];

  canvas.shapes.push({
    type: pickType,
    color: pickColor,
    x: 80 + (canvas.shapes.length * 40),
    y: 60 + (canvas.shapes.length * 30),
    w: 220,
    h: 300,
    layer: "back" // "back" (z-index 2) or "front" (z-index 15)
  });
  canvas.id = "canvas_" + Date.now();
  renderCanvasesUI();
}

function updateShapeColor(canvasIdx, sIdx, val) {
  const canvas = activeCanvases[canvasIdx];
  if (canvas && canvas.shapes && canvas.shapes[sIdx]) {
    canvas.shapes[sIdx].color = val;
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function toggleShapeLayer(canvasIdx, sIdx, layer) {
  const canvas = activeCanvases[canvasIdx];
  if (canvas && canvas.shapes && canvas.shapes[sIdx]) {
    canvas.shapes[sIdx].layer = layer;
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function removeShapeFromCanvas(canvasIdx, sIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (canvas && canvas.shapes) {
    canvas.shapes.splice(sIdx, 1);
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function startDragShape(e, canvasIdx, sIdx) {
  if (e.button !== 0 || e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') return;
  e.preventDefault();

  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.shapes || !canvas.shapes[sIdx]) return;
  const sh = canvas.shapes[sIdx];

  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const initialX = sh.x;
  const initialY = sh.y;
  const node = e.currentTarget;

  function onMouseMove(moveEvent) {
    const dx = moveEvent.clientX - startMouseX;
    const dy = moveEvent.clientY - startMouseY;
    sh.x = Math.round(initialX + dx);
    sh.y = Math.round(initialY + dy);
    node.style.left = `${sh.x}px`;
    node.style.top = `${sh.y}px`;
    canvas.id = "canvas_" + Date.now();
  }

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    renderCanvasesUI();
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

function addFrameToCanvas(canvasIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.images) canvas.images = [];
  
  // Pick an unused photo from catalog or random
  const currentSet = new Set(canvas.images);
  const candidate = catalogData.find(c => !currentSet.has(c.file_name)) || catalogData[0];
  const nextPos = canvas.images.length;
  canvas.images.push(candidate ? candidate.file_name : "");
  canvas.id = "canvas_" + Date.now();
  if (!canvas.framing) canvas.framing = {};
  canvas.framing[`img_${nextPos}`] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  
  renderCanvasesUI();
}

function initResizeCanvasBox(e, canvasIdx, imgPosIdx) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();

  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  const fData = canvas.framing[fKey];

  const box = e.currentTarget.parentElement;
  const startMouseY = e.clientY;
  const initialH = box.clientHeight || 180;

  function onMouseMove(moveEvent) {
    const dy = moveEvent.clientY - startMouseY;
    const newH = Math.max(100, Math.min(520, initialH + dy));
    box.style.height = `${newH}px`;
    fData.customH = `${newH}px`;
    const imgEl = box.querySelector('img.draggable-frame');
    if (imgEl) clampCanvasFraming(imgEl, fData);
  }

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    syncCanvasFraming(canvasIdx);
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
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
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, boxX: 0, boxY: 0 };
  }
  const fData = canvas.framing[fKey];

  const imgEl = e.currentTarget;
  const box = imgEl.parentElement;
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;

  // Check if we are in 'move' mode or user holds Ctrl key
  const shouldMoveFrame = (canvasInteractionMode === 'move') || e.ctrlKey || e.metaKey || e.altKey;

  if (shouldMoveFrame) {
    const initialBoxX = fData.boxX || 0;
    const initialBoxY = fData.boxY || 0;

    function onBoxMouseMove(moveEvent) {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;
      fData.boxX = Math.round(initialBoxX + dx);
      fData.boxY = Math.round(initialBoxY + dy);
      box.style.transform = `translate(${fData.boxX}px, ${fData.boxY}px)`;
      canvas.id = "canvas_" + Date.now();
    }

    function onBoxMouseUp() {
      window.removeEventListener("mousemove", onBoxMouseMove);
      window.removeEventListener("mouseup", onBoxMouseUp);
      renderCanvasesUI();
    }

    window.addEventListener("mousemove", onBoxMouseMove);
    window.addEventListener("mouseup", onBoxMouseUp);
    return;
  }

  // Otherwise, default to Crop / Pan photo inside frame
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

