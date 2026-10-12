// ==========================================================
// 2-PAGE CANVAS STUDIO LOGIC (SIMPLIFIED & ROBUST)
// ==========================================================

// Helper: check if a background hex is perceptually dark
function isColorDark(hexColor) {
  if (!hexColor || !hexColor.startsWith("#")) return false;
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substr(0, 2), 16) || 0;
  const g = parseInt(hex.substr(2, 2), 16) || 0;
  const b = parseInt(hex.substr(4, 2), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b);
  return lum < 128;
}

// Generous Layout Options (20 diverse layouts for 1, 2, 3, 4, and 5 photos)
const CANVAS_LAYOUT_OPTIONS = [
  // 1-Photo Options
  { id: "bleed-single", label: "1 Photo • Full-Bleed Double Page", minPhotos: 1 },
  { id: "center-single", label: "1 Photo • Centered Architectural Hero", minPhotos: 1 },
  { id: "single-horizon", label: "1 Photo • Wide Horizon Negative Space", minPhotos: 1 },

  // 2-Photo Options
  { id: "diptych-equal", label: "2 Photos • Vertical Diptych Columns", minPhotos: 2 },
  { id: "diptych-asym", label: "2 Photos • Feature Hero + Offset Portrait", minPhotos: 2 },
  { id: "diptych-split-pages", label: "2 Photos • Solitary Page Duo (1 Left, 1 Right)", minPhotos: 2 },
  { id: "diptych-stepped", label: "2 Photos • Stepped Curatorial Hierarchy", minPhotos: 2 },

  // 3-Photo Options
  { id: "triptych-classic", label: "3 Photos • Classic 3-Column Spread", minPhotos: 3 },
  { id: "triptych-overlap", label: "3 Photos • Overlapping Tri-Fold Spread", minPhotos: 3 },
  { id: "triptych-hero-left", label: "3 Photos • Hero Left + 2-Stack Right", minPhotos: 3 },
  { id: "triptych-hero-right", label: "3 Photos • 2-Stack Left + Hero Right", minPhotos: 3 },
  { id: "triptych-flanked", label: "3 Photos • Center Hero with Flanking Duo", minPhotos: 3 },

  // 4-Photo Options
  { id: "quad-grid", label: "4 Photos • Balanced 2×2 Matrix", minPhotos: 4 },
  { id: "quad-duo-stacks", label: "4 Photos • Dual Column Stacks", minPhotos: 4 },
  { id: "quad-staggered", label: "4 Photos • Alternating Editorial Rhythm", minPhotos: 4 },

  // 5-Photo Options
  { id: "penta-magazine", label: "5 Photos • Magazine Lead + 4-Grid", minPhotos: 5 },
  { id: "penta-mosaic", label: "5 Photos • 3-Column Balanced Mosaic", minPhotos: 5 },
  { id: "penta-salon", label: "5 Photos • Salon Feature + 4 Satellite Corners", minPhotos: 5 },
  { id: "penta-cinematic", label: "5 Photos • Cinematic Lead + Panorama Strip", minPhotos: 5 },
  { id: "penta-strip", label: "5 Photos • 5 Vertical Rhythm Columns", minPhotos: 5 }
];

// Normalize legacy layout identifiers
function normalizeLayoutMode(mode, photoCount) {
  if (!mode) {
    return photoCount >= 5 ? "penta-magazine" : (photoCount === 4 ? "quad-grid" : (photoCount === 3 ? "triptych-classic" : (photoCount === 2 ? "diptych-equal" : "bleed-single")));
  }
  if (mode === "hero-duo" || mode === "triptych-story") return "triptych-hero-left";
  if (mode === "bleed-double") return "bleed-single";
  if (mode === "grid-four") return "quad-grid";
  if (mode === "diptych-vertical") return "diptych-equal";
  if (mode === "panoramic-quad") return "penta-magazine";
  if (mode === "mosaic-six") return "penta-mosaic";
  if (mode === "hero-arch") return "triptych-hero-left";
  return mode;
}

// Global booklet configuration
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

// Initialize activeCanvases from savedCanvases or from savedSets
function initInitialCanvases() {
  activeCanvases = [];

  if (savedCanvases && savedCanvases.length > 0) {
    activeCanvases = JSON.parse(JSON.stringify(savedCanvases.slice().reverse()));
    activeCanvases.forEach(c => {
      c.bgColor = c.bgColor || "#FFFFFF";
      c.shapeMask = c.shapeMask || "rectangle";
      c.layoutMode = normalizeLayoutMode(c.layoutMode, (c.images || []).length);
    });
    return;
  }

  generateNewFullBookletSet();
}

// Generate canvases from existing savedSets (newest set first)
function generateNewFullBookletSet() {
  activeCanvases = [];

  if (savedSets && savedSets.length > 0) {
    savedSets.slice().reverse().forEach((set, sIdx) => {
      const pCount = (set.images || []).length;
      const defaultLayout = pCount === 5 ? "penta-magazine" : "triptych-classic";
      const canvasId = "canvas_" + (sIdx + 1) + "_" + Date.now();

      const newCanvas = {
        id: canvasId,
        sourceSetId: set.id,
        sourceSetName: set.name || `Saved Set #${sIdx + 1}`,
        title: set.name || `Canvas ${(sIdx + 1).toString().padStart(2, "0")}`,
        layoutMode: defaultLayout,
        shapeMask: "rectangle",
        bgColor: "#FFFFFF",
        images: (set.images || []).map(img => (typeof img === 'string' ? img : img.file_name)),
        framing: {},
        permutationIndex: 0,
        originalImages: (set.images || []).map(img => (typeof img === 'string' ? img : img.file_name)),
        originalColorConfigs: (set.images || []).map(img => ((typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null))
      };

      (set.images || []).forEach((img, iIdx) => {
        const fKey = `img_${iIdx}`;
        newCanvas.framing[fKey] = {
          x: 0,
          y: 0,
          scale: 1.0,
          rotation: (typeof img === 'object' && img.rotation) ? img.rotation : 0,
          colorConfig: (typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null
        };
      });

      activeCanvases.push(newCanvas);
    });
  } else {
    addNewBlankCanvas();
  }

  renderCanvasesUI();
}

function addNewBlankCanvas() {
  const nextIdx = activeCanvases.length + 1;
  let chosenSet = null;

  if (savedSets && savedSets.length > 0) {
    const reversedSets = savedSets.slice().reverse();
    chosenSet = reversedSets[(nextIdx - 1) % reversedSets.length];
  }

  const imgs = chosenSet
    ? chosenSet.images.map(img => (typeof img === 'string' ? img : img.file_name))
    : catalogData.slice(0, 3).map(c => c.file_name);

  const pCount = imgs.length;
  const defaultLayout = pCount >= 5 ? "penta-magazine" : "triptych-classic";

  const newCanvas = {
    id: "canvas_" + Date.now(),
    sourceSetId: chosenSet ? chosenSet.id : null,
    sourceSetName: chosenSet ? (chosenSet.name || `Set #${chosenSet.id}`) : "Catalog Set",
    title: chosenSet ? (chosenSet.name || `Canvas ${nextIdx.toString().padStart(2, "0")}`) : `Canvas ${nextIdx.toString().padStart(2, "0")}`,
    layoutMode: defaultLayout,
    shapeMask: "rectangle",
    bgColor: "#FFFFFF",
    images: imgs,
    framing: {},
    permutationIndex: 0,
    originalImages: [...imgs],
    originalColorConfigs: chosenSet && chosenSet.images
      ? chosenSet.images.map(img => ((typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null))
      : []
  };

  if (chosenSet && chosenSet.images) {
    chosenSet.images.forEach((img, iIdx) => {
      const fKey = `img_${iIdx}`;
      newCanvas.framing[fKey] = {
        x: 0,
        y: 0,
        scale: 1.0,
        rotation: (typeof img === 'object' && img.rotation) ? img.rotation : 0,
        colorConfig: (typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null
      };
    });
  }

  activeCanvases.unshift(newCanvas);
  renderCanvasesUI();
}

// Helper: Ensure canvas is a detached editable copy if it matches a saved canvas
function prepareCanvasForModification(canvasIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return false;

  const isSaved = savedCanvases && savedCanvases.some(sc => sc.id === canvas.id);
  if (isSaved) {
    const confirmCopy = confirm("Do you want to modify this \"Saved Canvas\"? This will create a new modified canvas (the original saved version will remain unchanged).");
    if (!confirmCopy) {
      return false;
    }
    // Detach as a new unsaved copy
    canvas.id = "canvas_" + Date.now();
  } else if (!canvas.id || String(canvas.id).startsWith("canvas_") === false) {
    canvas.id = "canvas_" + Date.now();
  }
  return true;
}

// Associate canvas with a different saved set and inherit photos + RGB configs
function selectSavedSetForCanvas(canvasIdx, setId) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;

  if (!prepareCanvasForModification(canvasIdx)) {
    renderCanvasesUI();
    return;
  }

  const targetSet = savedSets.find(s => String(s.id) === String(setId));
  if (!targetSet) return;

  canvas.sourceSetId = targetSet.id;
  canvas.sourceSetName = targetSet.name || `Set #${targetSet.id}`;
  canvas.title = targetSet.name || `Spread ${(canvasIdx + 1).toString().padStart(2, "0")}`;
  canvas.images = (targetSet.images || []).map(img => (typeof img === 'string' ? img : img.file_name));
  canvas.originalImages = [...canvas.images];
  canvas.originalColorConfigs = (targetSet.images || []).map(img => ((typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null));
  canvas.permutationIndex = 0;

  canvas.framing = {};
  (targetSet.images || []).forEach((img, iIdx) => {
    const fKey = `img_${iIdx}`;
    canvas.framing[fKey] = {
      x: 0,
      y: 0,
      scale: 1.0,
      rotation: (typeof img === 'object' && img.rotation) ? img.rotation : 0,
      colorConfig: (typeof img === 'object' && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null
    };
  });

  const pCount = canvas.images.length;
  const currentOption = CANVAS_LAYOUT_OPTIONS.find(o => o.id === canvas.layoutMode);
  if (!currentOption || currentOption.minPhotos > pCount) {
    canvas.layoutMode = pCount >= 5 ? "penta-magazine" : "triptych-classic";
  }

  canvas.id = "canvas_" + Date.now();
  renderCanvasesUI();
}

// Helper: Generate all unique permutations of an array
function getPermutations(arr) {
  if (arr.length <= 1) return [arr];
  const perms = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    const subPerms = getPermutations(rest);
    for (const p of subPerms) {
      perms.push([arr[i], ...p]);
    }
  }
  return perms;
}

// Cycle permutations of photos in the canvas (Complete Combinations)
function cycleSwapCanvasPhotos(canvasIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.images || canvas.images.length <= 1) return;

  if (!prepareCanvasForModification(canvasIdx)) {
    return;
  }

  if (!canvas.originalImages || canvas.originalImages.length !== canvas.images.length) {
    canvas.originalImages = [...canvas.images];
    canvas.originalColorConfigs = canvas.images.map((img, i) => {
      const fKey = `img_${i}`;
      return (canvas.framing && canvas.framing[fKey] && canvas.framing[fKey].colorConfig)
        ? JSON.parse(JSON.stringify(canvas.framing[fKey].colorConfig))
        : null;
    });
  }

  const n = canvas.originalImages.length;
  // Generate all permutations of indices 0..(n-1)
  const indices = Array.from({ length: n }, (_, i) => i);
  const allPerms = getPermutations(indices);

  canvas.permutationIndex = ((canvas.permutationIndex || 0) + 1) % allPerms.length;
  const chosenPerm = allPerms[canvas.permutationIndex];

  // Reorder photos and attach original corresponding color configurations
  const newImages = [];
  const newFraming = {};

  chosenPerm.forEach((origIdx, slotIdx) => {
    newImages.push(canvas.originalImages[origIdx]);
    const oldConfig = canvas.originalColorConfigs ? canvas.originalColorConfigs[origIdx] : null;
    newFraming[`img_${slotIdx}`] = {
      x: 0,
      y: 0,
      scale: 1.0,
      rotation: 0,
      colorConfig: oldConfig ? JSON.parse(JSON.stringify(oldConfig)) : null
    };
  });

  canvas.images = newImages;
  canvas.framing = newFraming;
  canvas.id = "canvas_" + Date.now();
  renderCanvasesUI();
}

function updateCanvasField(idx, field, val) {
  if (activeCanvases[idx]) {
    if (!prepareCanvasForModification(idx)) {
      renderCanvasesUI();
      return;
    }
    activeCanvases[idx][field] = val;
    activeCanvases[idx].id = "canvas_" + Date.now();
    renderCanvasesUI();
  }
}

function duplicateActiveCanvas(idx) {
  const original = activeCanvases[idx];
  if (!original) return;

  const duplicate = {
    ...JSON.parse(JSON.stringify(original)),
    id: "canvas_" + Date.now(),
    title: `${original.title || `Canvas #${idx + 1}`} (Copy)`
  };

  activeCanvases.splice(idx + 1, 0, duplicate);
  renderCanvasesUI();
}

// ==========================================================
// RENDER CANVASES UI
// ==========================================================
function renderCanvasesUI() {
  const container = document.getElementById("canvasesContainer");
  if (!container) return;
  container.innerHTML = "";

  activeCanvases.forEach((canvas, idx) => {
    const card = document.createElement("div");
    card.className = `canvas-card format-${globalBookletFormat}`;
    card.id = `canvas_card_${idx}`;
    card.dataset.idx = idx;
    card.draggable = true;

    // Drag and drop reordering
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
    card.ondrop = (e) => {
      e.preventDefault();
      card.classList.remove("drag-over-top", "drag-over-bottom");
      const srcIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);
      if (isNaN(srcIdx) || srcIdx === idx) return;

      const rect = card.getBoundingClientRect();
      const insertBefore = e.clientY < (rect.top + rect.height / 2);
      const movedItem = activeCanvases.splice(srcIdx, 1)[0];
      let targetIdx = idx;
      if (srcIdx < idx) targetIdx--;
      if (!insertBefore) targetIdx++;
      activeCanvases.splice(Math.max(0, targetIdx), 0, movedItem);
      renderCanvasesUI();
    };

    const isSaved = savedCanvases.some(sc => sc.id === canvas.id);

    const photoCount = (canvas.images || []).length;
    const currentMode = normalizeLayoutMode(canvas.layoutMode, photoCount);
    canvas.layoutMode = currentMode;

    const availableLayouts = CANVAS_LAYOUT_OPTIONS.filter(opt => opt.minPhotos <= Math.max(photoCount, 1));

    // Build Saved Sets Dropdown options
    let setOptionsHtml = `<option value="">-- Choose Saved Set --</option>`;
    if (savedSets && savedSets.length > 0) {
      savedSets.forEach(s => {
        const isSelected = String(s.id) === String(canvas.sourceSetId);
        const sSize = (s.images || []).length;
        setOptionsHtml += `<option value="${s.id}" ${isSelected ? 'selected' : ''}>${s.name || `Set #${s.id}`} (${sSize} photos)</option>`;
      });
    }

    // Build Layout Options Dropdown
    let layoutOptionsHtml = "";
    availableLayouts.forEach(opt => {
      const isSelected = opt.id === currentMode;
      layoutOptionsHtml += `<option value="${opt.id}" ${isSelected ? 'selected' : ''}>${opt.label}</option>`;
    });

    // Flexible, Non-Truncated Editorial Toolbar
    const permText = (canvas.permutationIndex !== undefined && canvas.images && canvas.images.length > 1)
      ? ` • #${(canvas.permutationIndex + 1)}`
      : "";

    const ctrlBarHtml = `
      <div class="canvas-ctrl-bar">
        <!-- ROW 1: Drag Handle, Spread Title, View in Large button & Save Button -->
        <div class="canvas-ctrl-row-1">
          <div style="display:flex;align-items:center;gap:0.6rem;flex:1;">
            <span class="canvas-drag-handle" title="Drag to reorder canvas">⠿</span>
            <input type="text" class="canvas-title-edit" value="${canvas.title}" onchange="updateCanvasField(${idx}, 'title', this.value)" title="Spread Title (editable)" placeholder="Enter Canvas Name..." style="flex:1;" />
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;">
            <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveIndividualCanvas(${idx})">
              ${isSaved ? '✓ Saved' : '⭐ Save'}
            </button>
            <button class="btn btn-ghost" style="padding:0.35rem 0.75rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="duplicateActiveCanvas(${idx})" title="Duplicate this canvas into an editable copy">
              📋 Duplicate
            </button>
            <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.75rem;font-size:0.8rem;border:1px solid rgba(239,68,68,0.25);" onclick="removeActiveCanvas(${idx})" title="Remove this canvas">
              ✕ Remove
            </button>
            <button class="btn btn-ghost btn-view-large" style="padding:0.35rem 0.75rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="scrollToItemInLargeView('booklet', 'canvas_card_${idx}')" title="Open and inspect this canvas in full Large mode">
              👁️ View
            </button>
          </div>
        </div>

        <!-- ROW 2: Set Selector (Left) + ID Badge + Layout + Shape + Background + Swap (Right) -->
        <div class="canvas-ctrl-row-2">
          <!-- Left: Set Selector with full name visibility -->
          <div style="display:flex;align-items:center;gap:0.5rem;flex:1;min-width:280px;">
            <span style="font-size:0.75rem;color:var(--text-muted);font-weight:600;white-space:nowrap;">Set:</span>
            <select style="font-weight:600;width:100%;max-width:420px;" onchange="selectSavedSetForCanvas(${idx}, this.value)" title="Select saved 3 or 5 photo set for this canvas">
              ${setOptionsHtml}
            </select>
            <span class="canvas-id-badge" style="font-family:'Courier Prime',monospace;font-size:0.72rem;background:rgba(255,255,255,0.08);padding:3px 8px;border-radius:4px;letter-spacing:0.05em;color:var(--text-muted);white-space:nowrap;" title="Unique Canvas Identifier">ID: ${canvas.id || `canvas_${idx + 1}`}</span>
          </div>

          <!-- Right: Spread Controls -->
          <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
            <!-- Layout Menu -->
            <select onchange="updateCanvasField(${idx}, 'layoutMode', this.value)" title="Choose spread layout">
              ${layoutOptionsHtml}
            </select>

            <!-- Shape Cut -->
            <select onchange="updateCanvasField(${idx}, 'shapeMask', this.value)" title="Frame geometric shape">
              <option value="rectangle" ${canvas.shapeMask === 'rectangle' ? 'selected' : ''}>Shape: Rectangle</option>
              <option value="arch" ${canvas.shapeMask === 'arch' ? 'selected' : ''}>Shape: Arch</option>
              <option value="circle" ${canvas.shapeMask === 'circle' ? 'selected' : ''}>Shape: Circle</option>
              <option value="oval" ${canvas.shapeMask === 'oval' ? 'selected' : ''}>Shape: Oval</option>
              <option value="pill" ${canvas.shapeMask === 'pill' ? 'selected' : ''}>Shape: Pill</option>
              <option value="hexagon" ${canvas.shapeMask === 'hexagon' ? 'selected' : ''}>Shape: Hexagon</option>
              <option value="diagonal" ${canvas.shapeMask === 'diagonal' ? 'selected' : ''}>Shape: Diagonal</option>
              <option value="soft" ${canvas.shapeMask === 'soft' ? 'selected' : ''}>Shape: Soft Rounded</option>
            </select>

            <!-- Background Color Button -->
            <label class="canvas-bg-picker-badge" title="Spread Background Color">
              <input type="color" value="${canvas.bgColor || '#FFFFFF'}" oninput="updateCanvasField(${idx}, 'bgColor', this.value)" onchange="updateCanvasField(${idx}, 'bgColor', this.value)" />
              <span>Background</span>
            </label>

            <!-- Swap Photos Button (Complete Permutations) -->
            <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.78rem;" title="Cycle through all possible position permutations" onclick="cycleSwapCanvasPhotos(${idx})">
              ⇄ Swap Photos${permText}
            </button>
          </div>
        </div>
      </div>
    `;

    // Viewport Content
    const isCircle = canvas.shapeMask === 'circle';
    const maskClass = `mask-${canvas.shapeMask || 'rectangle'}`;
    const shapeClass = `shape-${canvas.shapeMask || 'rectangle'}`;
    const imgs = canvas.images || [];
    const isDarkBg = isColorDark(canvas.bgColor || '#FFFFFF');
    const spreadBg = canvas.bgColor || '#FFFFFF';

    // Top-Right Metadata Tag: strictly display canvas title
    const metaTagText = canvas.title || canvas.sourceSetName || `Spread #${idx + 1}`;
    const metaTagHtml = `<div class="canvas-spread-meta-tag" title="${metaTagText}">${metaTagText}</div>`;

    // Bottom-Right Unique Identifier Tag
    const canvasIdText = String(canvas.id || `canvas_${idx + 1}`);
    const idTagHtml = `<div class="canvas-spread-id-tag" title="Canvas ID: ${canvasIdText}">ID: ${canvasIdText}</div>`;

    // Helper: Render interactive photo with generous crop/pan freedom
    function renderMaskedImg(imgFileName, imgPosIdx, customClass = "", customHeight = "100%") {
      const heightStyle = isCircle ? "" : `height:${customHeight};`;
      if (!imgFileName) {
        return `<div class="masked-img-box ${maskClass} ${customClass}" style="${heightStyle}background:rgba(0,0,0,0.04);display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;">[Empty Frame]</div>`;
      }

      if (!canvas.framing) canvas.framing = {};
      const fKey = `img_${imgPosIdx}`;
      const fData = canvas.framing[fKey] || { x: 0, y: 0, scale: 1.0, rotation: 0 };
      const rot = fData.rotation || 0;
      const zoom = Math.max(1.0, fData.scale || 1.0);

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
        const filterId = `canvas_curve_filter_${idx}_${imgPosIdx}`;
        updateSvgCurveFilterById(filterId, activeColorCfg);
      }
      const filterCss = (typeof getColorFilterCss === 'function' && activeColorCfg) ? getColorFilterCss(activeColorCfg) : 'none';

      // Compute transform origin and object-position (default 50% 50%)
      const cropCenterX = fData.cropCenterX !== undefined ? fData.cropCenterX : (fData.objPosX !== undefined ? fData.objPosX : 50);
      const cropCenterY = fData.cropCenterY !== undefined ? fData.cropCenterY : (fData.objPosY !== undefined ? fData.objPosY : 50);
      const transformStyle = `transform: rotate(${rot}deg) scale(${zoom}); transform-origin: ${cropCenterX}% ${cropCenterY}%; filter: ${filterCss}; object-position: ${cropCenterX}% ${cropCenterY}%; pointer-events: none;`;

      const isRawEngine = (activeColorCfg && activeColorCfg.sourceEngine === "raw") || (activeSourceEngine === "raw");
      const canvasPhotoSrc = isRawEngine 
        ? `/api/raw_preview/${encodeURIComponent(imgFileName)}?half=1` 
        : `/image/${encodeURIComponent(imgFileName)}?v=rot1`;

      return `
        <div class="masked-img-box ${maskClass} ${customClass}" 
             style="${heightStyle}position:relative;cursor:pointer;" 
             data-canvas-idx="${idx}" 
             data-img-pos="${imgPosIdx}"
             ondblclick="openCropModalForCanvasPhoto(${idx}, ${imgPosIdx})"
             title="Double-click to open Crop & Framing Viewer">
          <img 
            src="${canvasPhotoSrc}" 
            alt="${imgFileName}" 
            class="draggable-frame"
            style="${transformStyle}" 
          />
          <div class="canvas-img-overlay-controls">
            <button class="canvas-ctrl-btn" title="Crop & Framing Viewer" onclick="event.stopPropagation(); openCropModalForCanvasPhoto(${idx}, ${imgPosIdx})">✂</button>
            <button class="canvas-ctrl-btn" title="Rotate 90°" onclick="rotatePhotoInCanvas(event, ${idx}, ${imgPosIdx})">↻</button>
          </div>
        </div>
      `;
    }

    let viewportHtml = "";

    // 1-Photo Layouts
    if (currentMode === "bleed-single") {
      viewportHtml = `
        <div class="spread-viewport layout-bleed-single ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="bleed-single-container">
            ${renderMaskedImg(imgs[0], 0, "bleed-img", "100%")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "center-single") {
      viewportHtml = `
        <div class="spread-viewport layout-center-single ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "center-single-frame", "440px")}
        </div>
      `;
    }
    else if (currentMode === "single-horizon") {
      viewportHtml = `
        <div class="spread-viewport layout-single-horizon ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "420px")}
        </div>
      `;
    }
    // 2-Photo Layouts
    else if (currentMode === "diptych-equal") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-equal ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "440px")}
          ${renderMaskedImg(imgs[1], 1, "", "440px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-asym") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-asym ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "440px")}
          ${renderMaskedImg(imgs[1], 1, "", "360px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-split-pages") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-split-pages ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "420px")}
          ${renderMaskedImg(imgs[1], 1, "", "420px")}
        </div>
      `;
    }
    else if (currentMode === "diptych-stepped") {
      viewportHtml = `
        <div class="spread-viewport layout-diptych-stepped ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "450px")}
          ${renderMaskedImg(imgs[1], 1, "", "290px")}
        </div>
      `;
    }
    // 3-Photo Layouts
    else if (currentMode === "triptych-overlap") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-overlap ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "360px")}
          ${renderMaskedImg(imgs[1], 1, "", "360px")}
          ${renderMaskedImg(imgs[2], 2, "", "360px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-classic") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-classic ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "430px")}
          ${renderMaskedImg(imgs[1], 1, "", "430px")}
          ${renderMaskedImg(imgs[2], 2, "", "430px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-flanked") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-flanked ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "340px")}
          ${renderMaskedImg(imgs[1], 1, "hero", "460px")}
          ${renderMaskedImg(imgs[2], 2, "", "340px")}
        </div>
      `;
    }
    else if (currentMode === "triptych-hero-left") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-hero-left ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "hero", "440px")}
          <div class="stack-col">
            ${renderMaskedImg(imgs[1], 1, "", "210px")}
            ${renderMaskedImg(imgs[2], 2, "", "210px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "triptych-hero-right") {
      viewportHtml = `
        <div class="spread-viewport layout-triptych-hero-right ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="stack-col">
            ${renderMaskedImg(imgs[0], 0, "", "210px")}
            ${renderMaskedImg(imgs[1], 1, "", "210px")}
          </div>
          ${renderMaskedImg(imgs[2], 2, "hero", "440px")}
        </div>
      `;
    }
    // 4-Photo Layouts
    else if (currentMode === "quad-grid") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-grid ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "215px")}
          ${renderMaskedImg(imgs[1], 1, "", "215px")}
          ${renderMaskedImg(imgs[2], 2, "", "215px")}
          ${renderMaskedImg(imgs[3], 3, "", "215px")}
        </div>
      `;
    }
    else if (currentMode === "quad-duo-stacks") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-duo-stacks ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="col-pair">
            ${renderMaskedImg(imgs[0], 0, "", "215px")}
            ${renderMaskedImg(imgs[1], 1, "", "215px")}
          </div>
          <div class="col-pair">
            ${renderMaskedImg(imgs[2], 2, "", "215px")}
            ${renderMaskedImg(imgs[3], 3, "", "215px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "quad-staggered") {
      viewportHtml = `
        <div class="spread-viewport layout-quad-staggered ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "420px")}
          ${renderMaskedImg(imgs[1], 1, "", "420px")}
          ${renderMaskedImg(imgs[2], 2, "", "420px")}
          ${renderMaskedImg(imgs[3], 3, "", "420px")}
        </div>
      `;
    }
    // 5-Photo Layouts
    else if (currentMode === "penta-mosaic") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-mosaic ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="penta-stack">
            ${renderMaskedImg(imgs[0], 0, "", "215px")}
            ${renderMaskedImg(imgs[1], 1, "", "215px")}
          </div>
          ${renderMaskedImg(imgs[2], 2, "penta-center-hero", "450px")}
          <div class="penta-stack">
            ${renderMaskedImg(imgs[3], 3, "", "215px")}
            ${renderMaskedImg(imgs[4], 4, "", "215px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "penta-salon") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-salon ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          <div class="penta-side-col">
            ${renderMaskedImg(imgs[0], 0, "", "205px")}
            ${renderMaskedImg(imgs[1], 1, "", "205px")}
          </div>
          ${renderMaskedImg(imgs[2], 2, "penta-main-feature", "450px")}
          <div class="penta-side-col">
            ${renderMaskedImg(imgs[3], 3, "", "205px")}
            ${renderMaskedImg(imgs[4], 4, "", "205px")}
          </div>
        </div>
      `;
    }
    else if (currentMode === "penta-cinematic") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-cinematic ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "450px")}
          ${renderMaskedImg(imgs[1], 1, "", "410px")}
          ${renderMaskedImg(imgs[2], 2, "", "410px")}
          ${renderMaskedImg(imgs[3], 3, "", "410px")}
          ${renderMaskedImg(imgs[4], 4, "", "410px")}
        </div>
      `;
    }
    else if (currentMode === "penta-strip") {
      viewportHtml = `
        <div class="spread-viewport layout-penta-strip ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "", "430px")}
          ${renderMaskedImg(imgs[1], 1, "", "430px")}
          ${renderMaskedImg(imgs[2], 2, "", "430px")}
          ${renderMaskedImg(imgs[3], 3, "", "430px")}
          ${renderMaskedImg(imgs[4], 4, "", "430px")}
        </div>
      `;
    }
    else {
      // Default: penta-magazine
      viewportHtml = `
        <div class="spread-viewport layout-penta-magazine ${shapeClass} ${isDarkBg ? 'is-dark' : ''}" style="background-color: ${spreadBg};">
          ${metaTagHtml}
          ${idTagHtml}
          ${renderMaskedImg(imgs[0], 0, "penta-hero", "450px")}
          <div class="penta-subgrid">
            ${renderMaskedImg(imgs[1], 1, "", "215px")}
            ${renderMaskedImg(imgs[2], 2, "", "215px")}
            ${renderMaskedImg(imgs[3], 3, "", "215px")}
            ${renderMaskedImg(imgs[4], 4, "", "215px")}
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

// ==========================================================
// DRAG FRAMING PANNING & BOUNDARY CLAMPING ONLY (FIXED FRAMES)
// ==========================================================
function clampCanvasFraming(imgEl, fData) {
  if (!imgEl || !imgEl.parentElement) return;
  const box = imgEl.parentElement;
  const boxW = box.clientWidth || 300;
  const boxH = box.clientHeight || 200;
  const zoom = Math.max(1.0, fData.scale || 1.0);

  // When min-width: 100% and min-height: 100% are applied, the rendered size covers the box
  let renderedW = boxW * zoom;
  let renderedH = boxH * zoom;

  const natW = imgEl.naturalWidth || 1;
  const natH = imgEl.naturalHeight || 1;
  const imgAspect = natW / natH;
  const boxAspect = boxW / Math.max(1, boxH);

  if (imgAspect > boxAspect) {
    // Image is wider than frame: height is 100% (boxH), width exceeds frame (boxH * imgAspect)
    renderedH = boxH * zoom;
    renderedW = boxH * imgAspect * zoom;
  } else {
    // Image is taller than frame: width is 100% (boxW), height exceeds frame (boxW / imgAspect)
    renderedW = boxW * zoom;
    renderedH = (boxW / imgAspect) * zoom;
  }

  // Maximum pan allowed while keeping the image strictly covering the box edges (zero white space)
  const maxPanX = Math.max(0, Math.floor((renderedW - boxW) / 2));
  const maxPanY = Math.max(0, Math.floor((renderedH - boxH) / 2));

  fData.x = Math.max(-maxPanX, Math.min(maxPanX, fData.x || 0));
  fData.y = Math.max(-maxPanY, Math.min(maxPanY, fData.y || 0));
}

function startDragFraming(e, canvasIdx, imgPosIdx) {
  if (e.button !== 0) return;
  e.preventDefault();

  const canvas = activeCanvases[canvasIdx];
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
  const initialX = fData.x || 0;
  const initialY = fData.y || 0;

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

  function onMouseUp() {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    syncCanvasFraming(canvasIdx);
  }

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
}

let zoomSyncTimer = null;
function handleWheelZoom(e, canvasIdx, imgPosIdx) {
  e.preventDefault();
  e.stopPropagation();

  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];

  const delta = e.deltaY < 0 ? 0.12 : -0.12;
  fData.scale = Math.max(1.0, Math.min(5.0, Math.round(((fData.scale || 1.0) + delta) * 100) / 100));

  const imgEl = e.currentTarget;
  clampCanvasFraming(imgEl, fData);
  const rot = fData.rotation || 0;
  const zoom = Math.max(1.0, fData.scale || 1.0);
  imgEl.style.transform = `translate(${fData.x}px, ${fData.y}px) rotate(${rot}deg) scale(${zoom})`;

  clearTimeout(zoomSyncTimer);
  zoomSyncTimer = setTimeout(() => {
    syncCanvasFraming(canvasIdx);
  }, 300);
}

function rotatePhotoInCanvas(e, canvasIdx, imgPosIdx) {
  e.stopPropagation();
  const canvas = activeCanvases[canvasIdx];
  if (!canvas) return;

  if (!prepareCanvasForModification(canvasIdx)) {
    return;
  }

  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];
  fData.rotation = ((fData.rotation || 0) + 90) % 360;
  canvas.id = "canvas_" + Date.now();
  renderCanvasesUI();
}

async function syncCanvasFraming(canvasIdx) {
  // Saved canvases are immutable; edits only affect active un-saved canvas
}

// ==========================================================
// DEDICATED CROP & FRAMING VIEWER MODAL CONTROLLER (FULL IMAGE OVERLAY)
// ==========================================================
let activeCropTarget = null; // { canvasIdx, imgPosIdx, fileName, shapeMask, boxW, boxH, cropRect: { x, y, w, h }, imgW, imgH }

function openCropModalForCanvasPhoto(canvasIdx, imgPosIdx) {
  const canvas = activeCanvases[canvasIdx];
  if (!canvas || !canvas.images || !canvas.images[imgPosIdx]) return;

  const fileName = canvas.images[imgPosIdx];
  if (!canvas.framing) canvas.framing = {};
  const fKey = `img_${imgPosIdx}`;
  if (!canvas.framing[fKey]) {
    canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
  }
  const fData = canvas.framing[fKey];

  // Retrieve rendered slot dimensions from the canvas DOM element
  const slotEl = document.querySelector(`.masked-img-box[data-canvas-idx="${canvasIdx}"][data-img-pos="${imgPosIdx}"]`);
  const slotW = (slotEl && slotEl.clientWidth) || 360;
  const slotH = (slotEl && slotEl.clientHeight) || 400;

  activeCropTarget = {
    canvasIdx,
    imgPosIdx,
    fileName,
    shapeMask: canvas.shapeMask || 'rectangle',
    slotW,
    slotH,
    fData: JSON.parse(JSON.stringify(fData)),
    scale: Math.max(0.5, fData.userScale || (fData.scale ? Math.min(4.0, fData.scale) : 1.0)),
    rotation: fData.rotation || 0,
    cropPos: { x: 0, y: 0, w: 0, h: 0 }
  };

  const modal = document.getElementById("cropModal");
  const modalTitle = document.getElementById("cropModalTitle");
  const fullImg = document.getElementById("cropFullImg");
  const cropWin = document.getElementById("cropWindow");
  const zoomSlider = document.getElementById("cropZoomSlider");
  const zoomVal = document.getElementById("cropZoomVal");

  if (!modal || !fullImg || !cropWin) return;

  modalTitle.textContent = `Crop & Framing • Slot #${imgPosIdx + 1} (${fileName})`;
  fullImg.src = `/image/${encodeURIComponent(fileName)}`;

  // Set crop window shape
  if (activeCropTarget.shapeMask === 'circle') {
    cropWin.style.borderRadius = "50%";
  } else if (activeCropTarget.shapeMask === 'arch') {
    cropWin.style.borderRadius = "140px 140px 4px 4px";
  } else if (activeCropTarget.shapeMask === 'oval') {
    cropWin.style.borderRadius = "50%";
  } else {
    cropWin.style.borderRadius = "4px";
  }

  zoomSlider.value = activeCropTarget.scale;
  zoomVal.textContent = `${activeCropTarget.scale.toFixed(2)}×`;

  fullImg.onload = () => {
    initCropWindowPlacement();
  };
  if (fullImg.complete && fullImg.naturalWidth) {
    initCropWindowPlacement();
  }

  modal.style.display = "flex";
  modal.classList.add("active");
  setupCropWindowDrag();
}

function initCropWindowPlacement() {
  if (!activeCropTarget) return;
  const fullImg = document.getElementById("cropFullImg");
  const cropWin = document.getElementById("cropWindow");
  if (!fullImg || !cropWin) return;

  const dispW = fullImg.clientWidth || 600;
  const dispH = fullImg.clientHeight || 450;
  const slotAspect = activeCropTarget.slotW / Math.max(1, activeCropTarget.slotH);

  // Maximum crop window dimension that fits within the displayed photo
  let winW, winH;
  if (dispW / dispH > slotAspect) {
    winH = Math.floor(dispH * 0.88);
    winW = Math.floor(winH * slotAspect);
  } else {
    winW = Math.floor(dispW * 0.88);
    winH = Math.floor(winW / slotAspect);
  }

  // Adjust crop window size by the inverse zoom factor (zoom in = smaller crop window, zoom out = larger)
  const zoom = Math.max(0.5, activeCropTarget.scale || 1.0);
  winW = Math.max(40, Math.min(dispW, Math.floor(winW / zoom)));
  winH = Math.max(40, Math.min(dispH, Math.floor(winH / zoom)));

  // Center or restore previous position from framing metadata
  const fData = activeCropTarget.fData || {};
  let posX, posY;

  if (fData.cropCenterX !== undefined && fData.cropCenterY !== undefined) {
    const centerX = (fData.cropCenterX / 100) * dispW;
    const centerY = (fData.cropCenterY / 100) * dispH;
    posX = Math.round(centerX - winW / 2);
    posY = Math.round(centerY - winH / 2);
  } else {
    const pctX = (fData.objPosX !== undefined ? fData.objPosX : 50) / 100;
    const pctY = (fData.objPosY !== undefined ? fData.objPosY : 50) / 100;
    const maxShiftX = Math.max(0, dispW - winW);
    const maxShiftY = Math.max(0, dispH - winH);
    posX = maxShiftX > 0 ? Math.round(pctX * maxShiftX) : 0;
    posY = maxShiftY > 0 ? Math.round(pctY * maxShiftY) : 0;
  }

  activeCropTarget.cropPos = { 
    x: Math.max(0, Math.min(dispW - winW, posX)), 
    y: Math.max(0, Math.min(dispH - winH, posY)), 
    w: winW, 
    h: winH 
  };
  renderCropWindow();
}

function renderCropWindow() {
  if (!activeCropTarget) return;
  const cropWin = document.getElementById("cropWindow");
  if (!cropWin) return;
  const { x, y, w, h } = activeCropTarget.cropPos;
  cropWin.style.left = `${x}px`;
  cropWin.style.top = `${y}px`;
  cropWin.style.width = `${w}px`;
  cropWin.style.height = `${h}px`;
}

function onCropZoomSliderChange(val) {
  if (!activeCropTarget) return;
  const num = parseFloat(val);
  activeCropTarget.scale = num;
  document.getElementById("cropZoomVal").textContent = `${num.toFixed(2)}×`;
  
  // Re-scale crop window maintaining its center position
  const fullImg = document.getElementById("cropFullImg");
  if (!fullImg) return;
  const dispW = fullImg.clientWidth;
  const dispH = fullImg.clientHeight;
  const slotAspect = activeCropTarget.slotW / Math.max(1, activeCropTarget.slotH);

  let baseW, baseH;
  if (dispW / dispH > slotAspect) {
    baseH = Math.floor(dispH * 0.88);
    baseW = Math.floor(baseH * slotAspect);
  } else {
    baseW = Math.floor(dispW * 0.88);
    baseH = Math.floor(baseW / slotAspect);
  }

  // Inverse zoom scaling: at 1.0x it occupies full base proportion; < 1.0x expands wider up to full image
  let newW = Math.max(40, Math.min(dispW, Math.floor(baseW / Math.max(0.5, num))));
  let newH = Math.max(40, Math.min(dispH, Math.floor(baseH / Math.max(0.5, num))));

  const curCenter = {
    x: activeCropTarget.cropPos.x + activeCropTarget.cropPos.w / 2,
    y: activeCropTarget.cropPos.y + activeCropTarget.cropPos.h / 2
  };

  let newX = Math.round(curCenter.x - newW / 2);
  let newY = Math.round(curCenter.y - newH / 2);

  newX = Math.max(0, Math.min(dispW - newW, newX));
  newY = Math.max(0, Math.min(dispH - newH, newY));

  activeCropTarget.cropPos = { x: newX, y: newY, w: newW, h: newH };
  renderCropWindow();
}

function rotateCropModalPhoto() {
  if (!activeCropTarget) return;
  activeCropTarget.rotation = ((activeCropTarget.rotation || 0) + 90) % 360;
  const fullImg = document.getElementById("cropFullImg");
  if (fullImg) {
    fullImg.style.transform = `rotate(${activeCropTarget.rotation}deg)`;
  }
}

function resetCropModalFraming() {
  if (!activeCropTarget) return;
  activeCropTarget.scale = 1.0;
  activeCropTarget.rotation = 0;
  if (activeCropTarget.fData) {
    activeCropTarget.fData.cropCenterX = 50;
    activeCropTarget.fData.cropCenterY = 50;
    activeCropTarget.fData.objPosX = 50;
    activeCropTarget.fData.objPosY = 50;
    activeCropTarget.fData.scale = 1.0;
  }
  document.getElementById("cropZoomSlider").value = 1.0;
  document.getElementById("cropZoomVal").textContent = "1.00×";
  const fullImg = document.getElementById("cropFullImg");
  if (fullImg) fullImg.style.transform = "none";
  initCropWindowPlacement();
}

function setupCropWindowDrag() {
  const cropWin = document.getElementById("cropWindow");
  const fullImg = document.getElementById("cropFullImg");
  if (!cropWin || !fullImg || cropWin._dragInit) return;
  cropWin._dragInit = true;

  let isDragging = false;
  let startMouseX = 0, startMouseY = 0;
  let startX = 0, startY = 0;

  cropWin.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || !activeCropTarget) return;
    e.preventDefault();
    isDragging = true;
    startMouseX = e.clientX;
    startMouseY = e.clientY;
    startX = activeCropTarget.cropPos.x;
    startY = activeCropTarget.cropPos.y;
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDragging || !activeCropTarget) return;
    const dx = e.clientX - startMouseX;
    const dy = e.clientY - startMouseY;
    const dispW = fullImg.clientWidth;
    const dispH = fullImg.clientHeight;
    const winW = activeCropTarget.cropPos.w;
    const winH = activeCropTarget.cropPos.h;

    let targetX = startX + dx;
    let targetY = startY + dy;

    // Keep crop window strictly inside the full photo boundaries
    targetX = Math.max(0, Math.min(dispW - winW, targetX));
    targetY = Math.max(0, Math.min(dispH - winH, targetY));

    activeCropTarget.cropPos.x = targetX;
    activeCropTarget.cropPos.y = targetY;
    renderCropWindow();
  });

  window.addEventListener("mouseup", () => {
    isDragging = false;
  });

  // Wheel zoom adjusts crop size smoothly
  cropWin.addEventListener("wheel", (e) => {
    if (!activeCropTarget) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const nextScale = Math.max(0.5, Math.min(4.0, Math.round((activeCropTarget.scale + delta) * 100) / 100));
    document.getElementById("cropZoomSlider").value = nextScale;
    onCropZoomSliderChange(nextScale);
  });
}

function applyCropModal() {
  if (!activeCropTarget) return;
  const { canvasIdx, imgPosIdx, cropPos, scale, rotation } = activeCropTarget;
  const fullImg = document.getElementById("cropFullImg");
  const canvas = activeCanvases[canvasIdx];

  if (!prepareCanvasForModification(canvasIdx)) {
    closeCropModal();
    return;
  }

  if (canvas && fullImg && fullImg.clientWidth && fullImg.clientHeight) {
    const dispW = fullImg.clientWidth;
    const dispH = fullImg.clientHeight;

    // Center point of the selected crop box
    const centerX = cropPos.x + cropPos.w / 2;
    const centerY = cropPos.y + cropPos.h / 2;

    const cropCenterX = Math.max(0, Math.min(100, Math.round((centerX / dispW) * 1000) / 10));
    const cropCenterY = Math.max(0, Math.min(100, Math.round((centerY / dispH) * 1000) / 10));

    // Calculate effective zoom so the cropped rectangle fills the container
    // When object-fit: cover renders, the image fills the slot.
    // If the crop box covers (cropPos.w / dispW) horizontally or (cropPos.h / dispH) vertically,
    // the zoom factor needed to blow up that crop box to fill 100% of the frame is:
    const slotAspect = (activeCropTarget.slotW || 1) / Math.max(1, activeCropTarget.slotH || 1);
    const imgAspect = dispW / Math.max(1, dispH);
    let baseCoverRatio = 1.0;
    if (imgAspect > slotAspect) {
      // Image is wider than slot: height covers 100% (dispH), horizontal overflow
      baseCoverRatio = cropPos.h / dispH;
    } else {
      // Image is taller than slot: width covers 100% (dispW), vertical overflow
      baseCoverRatio = cropPos.w / dispW;
    }
    const effectiveZoom = Math.max(1.0, Math.round((1.0 / Math.max(0.05, baseCoverRatio)) * 100) / 100);

    const maxShiftX = Math.max(1, dispW - cropPos.w);
    const maxShiftY = Math.max(1, dispH - cropPos.h);
    const objPosX = Math.max(0, Math.min(100, Math.round((cropPos.x / maxShiftX) * 100)));
    const objPosY = Math.max(0, Math.min(100, Math.round((cropPos.y / maxShiftY) * 100)));

    if (!canvas.framing) canvas.framing = {};
    const fKey = `img_${imgPosIdx}`;
    canvas.framing[fKey] = {
      x: 0,
      y: 0,
      cropCenterX,
      cropCenterY,
      objPosX,
      objPosY,
      scale: effectiveZoom, // Precise zoom factor to display exactly the cropped window
      userScale: scale,    // Store slider position for reopening crop modal
      rotation: rotation,
      colorConfig: canvas.framing[fKey] ? canvas.framing[fKey].colorConfig : null
    };

    // Any framing change produces a new canvas ID
    canvas.id = "canvas_" + Date.now();
    renderCanvasesUI();
  }

  closeCropModal();
}

function closeCropModal() {
  const modal = document.getElementById("cropModal");
  if (modal) {
    modal.style.display = "none";
    modal.classList.remove("active");
  }
  activeCropTarget = null;
}

