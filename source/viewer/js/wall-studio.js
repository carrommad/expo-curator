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

// Wall physical reference: 2.00m (200 cm) wall height
const WALL_PHYSICAL_HEIGHT_CM = 200.0;

function getPhysicalPxPerCm() {
  const board = document.getElementById("wallCanvasBoard");
  if (board && board.clientHeight > 100) {
    return board.clientHeight / WALL_PHYSICAL_HEIGHT_CM;
  }
  const vp = document.getElementById("exhibitionWallViewport");
  const boardH = vp && vp.clientHeight > 300 ? vp.clientHeight - 28 : 692;
  return boardH / WALL_PHYSICAL_HEIGHT_CM;
}

// Exact Physical Metric Sizes in Centimeters [width_cm, height_cm] (landscape orientation)
const STANDARD_SIZES_CM = {
  // Classic 3:2 Photo Prints
  "15x10": { w: 15, h: 10, group: "photo" },
  "18x13": { w: 18, h: 13, group: "photo" },
  "30x20": { w: 30, h: 20, group: "photo" },
  "45x30": { w: 45, h: 30, group: "photo" },
  "60x40": { w: 60, h: 40, group: "photo" },
  "90x60": { w: 90, h: 60, group: "photo" },
  "120x80": { w: 120, h: 80, group: "photo" },

  // Medium & Gallery Formats (4:3 and 5:4)
  "40x30": { w: 40, h: 30, group: "gallery" },
  "50x40": { w: 50, h: 40, group: "gallery" },
  "60x45": { w: 60, h: 45, group: "gallery" },
  "70x50": { w: 70, h: 50, group: "gallery" },
  "80x60": { w: 80, h: 60, group: "gallery" },
  "100x70": { w: 100, h: 70, group: "gallery" },
  "100x80": { w: 100, h: 80, group: "gallery" },

  // International Standard (ISO A-Series: 1:√2 ≈ 1:1.414)
  "iso_a4": { w: 29.7, h: 21.0, group: "iso" },
  "iso_a3": { w: 42.0, h: 29.7, group: "iso" },
  "iso_a2": { w: 59.4, h: 42.0, group: "iso" },
  "iso_a1": { w: 84.1, h: 59.4, group: "iso" },

  // Squares (1:1)
  "20x20": { w: 20, h: 20, isSquare: true, group: "square" },
  "30x30": { w: 30, h: 30, isSquare: true, group: "square" },
  "40x40": { w: 40, h: 40, isSquare: true, group: "square" },
  "50x50": { w: 50, h: 50, isSquare: true, group: "square" },
  "60x60": { w: 60, h: 60, isSquare: true, group: "square" },
  "80x80": { w: 80, h: 80, isSquare: true, group: "square" },

  // Panoramas & Banners (16:9, 2:1, 3:1)
  "53x30": { w: 53.3, h: 30, group: "pano" }, // 16:9
  "60x30": { w: 60, h: 30, group: "pano" },   // 2:1
  "80x40": { w: 80, h: 40, group: "pano" },   // 2:1
  "90x30": { w: 90, h: 30, group: "pano" },   // 3:1
  "120x40": { w: 120, h: 40, group: "pano" }, // 3:1
  "120x60": { w: 120, h: 60, group: "pano" }  // 2:1
};

function getDimensionsInPixels(sizeKey, isPortrait = false, fileName = null) {
  const pxPerCm = getPhysicalPxPerCm();

  if (sizeKey === "natural" || !STANDARD_SIZES_CM[sizeKey]) {
    // Natural uncropped 1:1 aspect ratio with standard 45cm long edge (e.g. 45x30cm landscape or 30x45cm portrait)
    let aspect = 1.5;
    if (fileName) {
      const catItem = catalogData.find(c => c.file_name === fileName);
      if (catItem && catItem.aspect_ratio) {
        aspect = catItem.aspect_ratio;
      } else if (isPortrait) {
        aspect = 2 / 3;
      }
    } else if (isPortrait) {
      aspect = 2 / 3;
    }

    let wCm = 45;
    let hCm = 30;

    if (aspect >= 1.0) {
      // Landscape or square: Long edge is width (45cm)
      wCm = 45;
      hCm = Math.round(45 / aspect);
    } else {
      // Portrait: Long edge is height (45cm), width scales with aspect ratio (w = 45 * aspect = 30cm for 2:3)
      hCm = 45;
      wCm = Math.round(45 * aspect);
    }

    return {
      w: Math.round(wCm * pxPerCm),
      h: Math.round(hCm * pxPerCm)
    };
  }

  const spec = STANDARD_SIZES_CM[sizeKey];
  let wCm = spec.w;
  let hCm = spec.h;

  if (isPortrait && !spec.isSquare) {
    wCm = spec.h;
    hCm = spec.w;
  }

  return {
    w: Math.round(wCm * pxPerCm),
    h: Math.round(hCm * pxPerCm)
  };
}

function openExhibitionWallForSet(sourceTypeOrSet, index = 0) {
  let set = null;
  if (typeof sourceTypeOrSet === "object" && sourceTypeOrSet !== null) {
    set = sourceTypeOrSet;
  } else if (sourceTypeOrSet === "saved") {
    set = savedSets[index];
  } else {
    set = currentSets[index];
  }

  if (!set || !set.images || !set.images.length) return;

  const setName = set.name || set.suggestedName || (typeof set.id === "string" ? set.id : `Set_${index + 1}`);
  selectedWallItemIdx = null;
  
  // Check if we have an existing saved wall layout for this set (must not be a canvas-specific wall)
  const existingWall = savedWalls.find(w => !w.sourceCanvasId && (
    (set.id && String(w.sourceSetId) === String(set.id)) ||
    w.setName === setName
  ));

  if (existingWall) {
    activeWallConfig = JSON.parse(JSON.stringify(existingWall));
    activeWallConfig.sourceSetId = set.id;
    activeWallConfig.sourceCanvasId = null;
    activeWallConfig.isDraftCanvas = false;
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
    // Display modal first so the board DOM elements have accurate clientWidth and clientHeight
    document.getElementById("wallSetName").textContent = activeWallConfig ? activeWallConfig.setName : setName;
    document.getElementById("wallBgColor").value = "#E8E5DF";
    document.getElementById("exhibitionWallViewport").style.backgroundColor = "#E8E5DF";
    document.getElementById("wallModal").style.display = "flex";

    const vp = document.getElementById("exhibitionWallViewport");
    const board = document.getElementById("wallCanvasBoard");
    const boardW = (board && board.clientWidth > 100) ? board.clientWidth : (vp && vp.clientWidth > 400 ? vp.clientWidth - 42 : 1400);
    const boardH = (board && board.clientHeight > 100) ? board.clientHeight : (vp && vp.clientHeight > 300 ? vp.clientHeight - 28 : 720);

    const items = set.images.map((img, idx) => {
      const fileName = typeof img === "object" ? img.file_name : img;
      const catItem = (typeof catalogData !== "undefined" && catalogData) ? catalogData.find(c => c.file_name === fileName) : null;
      let isPortrait = false;
      if (catItem) {
        if (catItem.orientation) isPortrait = catItem.orientation.toLowerCase().includes("portrait") || catItem.orientation.toLowerCase().includes("vertical");
        else if (catItem.aspect_ratio) isPortrait = catItem.aspect_ratio < 0.95;
      } else if (typeof img === "object" && img.aspect_ratio) {
        isPortrait = img.aspect_ratio < 0.95;
      }
      
      const sizeKey = "natural";
      const dims = getDimensionsInPixels(sizeKey, isPortrait, fileName);

      return {
        file_name: fileName,
        standardSize: sizeKey,
        width: dims.w,
        height: dims.h,
        shape: "rectangle",
        rotation: (typeof img === "object" ? img.rotation : 0) || 0,
        cropZoom: 1.0,
        cropX: 0,
        cropY: 0,
        colorConfig: (typeof img === "object" && img.colorConfig) ? JSON.parse(JSON.stringify(img.colorConfig)) : null,
        sourceEngine: (typeof img === "object" && img.sourceEngine) ? img.sourceEngine : null
      };
    });

    items.forEach((item, idx) => {
      if (item.colorConfig) {
        updateSvgCurveFilter(idx, item.colorConfig);
      }
    });

    // Clean horizontal centering with 60px equal gap
    const gap = 60;
    const totalW = items.reduce((acc, it) => acc + it.width, 0) + Math.max(0, items.length - 1) * gap;
    let startX = Math.max(40, Math.round((boardW - totalW) / 2));

    items.forEach((item) => {
      item.x = startX;
      item.y = Math.round((boardH - item.height) / 2);
      startX += item.width + gap;
    });

    activeWallConfig = {
      id: "wall_set_" + (set.id || Date.now()),
      sourceSetId: set.id,
      sourceCanvasId: null,
      isDraftCanvas: false,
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

  try {
    localStorage.setItem("curator_active_wall_set", activeWallConfig.setName);
    if (history.replaceState) {
      history.replaceState(null, null, "#wall:" + encodeURIComponent(activeWallConfig.setName));
    }
  } catch (e) {}

  // Select first item by default
  selectWallItem(0);
  renderWallBoard();
}

function openExhibitionWallForCanvas(canvasIdx, isDraft = false) {
  const canvasList = isDraft ? activeCanvases : savedCanvases;
  const canvas = canvasList ? canvasList[canvasIdx] : null;
  if (!canvas || !canvas.images || !canvas.images.length) return;

  selectedWallItemIdx = null;

  // 1. Check if an independent wall layout ALREADY exists for this canvas
  const existingCanvasWall = savedWalls.find(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(canvas.id));

  if (existingCanvasWall) {
    activeWallConfig = JSON.parse(JSON.stringify(existingCanvasWall));
    activeWallConfig.sourceCanvasId = canvas.id;
    activeWallConfig.isDraftCanvas = isDraft;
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
    // 2. First time opening wall for this canvas: Branch off parent set's wall (inherit initial conditions)
    const parentWall = savedWalls.find(w => !w.sourceCanvasId && (
      (canvas.sourceSetId && String(w.sourceSetId) === String(canvas.sourceSetId)) ||
      (canvas.sourceSetName && w.setName === canvas.sourceSetName) ||
      (canvas.title && w.setName === canvas.title)
    ));

    if (parentWall) {
      // Inherit the exact positions, frames, background color, and curves of the set's wall
      activeWallConfig = JSON.parse(JSON.stringify(parentWall));
      activeWallConfig.id = "wall_canvas_" + canvas.id;
      activeWallConfig.sourceCanvasId = canvas.id;
      activeWallConfig.isDraftCanvas = isDraft;
      activeWallConfig.setName = canvas.title || parentWall.setName || "Canvas Wall";

      // Apply any canvas-specific framing color/rotation adjustments on top
      (activeWallConfig.items || []).forEach((item, i) => {
        const cIdx = (canvas.images || []).indexOf(item.file_name);
        const fKey = cIdx >= 0 ? `img_${cIdx}` : `img_${i}`;
        const fData = (canvas.framing && canvas.framing[fKey]) ? canvas.framing[fKey] : null;
        if (fData) {
          if (fData.rotation !== undefined && fData.rotation !== 0) item.rotation = fData.rotation;
          // Only override inherited wall curves if canvas framing has its own explicit colorConfig
          if (fData.colorConfig) {
            item.colorConfig = JSON.parse(JSON.stringify(fData.colorConfig));
          }
          if (fData.sourceEngine) item.sourceEngine = fData.sourceEngine;
        }
        if (item.colorConfig) {
          updateSvgCurveFilter(i, item.colorConfig);
        }
      });
    } else {
      // 3. Fallback: Generate a fresh natural wall layout from canvas images and framing
      document.getElementById("wallSetName").textContent = canvas.title || `Canvas ${canvasIdx + 1}`;
      document.getElementById("wallBgColor").value = canvas.bgColor || "#E8E5DF";
      document.getElementById("exhibitionWallViewport").style.backgroundColor = canvas.bgColor || "#E8E5DF";
      document.getElementById("wallModal").style.display = "flex";

      const vp = document.getElementById("exhibitionWallViewport");
      const board = document.getElementById("wallCanvasBoard");
      const boardW = (board && board.clientWidth > 100) ? board.clientWidth : (vp && vp.clientWidth > 400 ? vp.clientWidth - 42 : 1400);
      const boardH = (board && board.clientHeight > 100) ? board.clientHeight : (vp && vp.clientHeight > 300 ? vp.clientHeight - 28 : 720);

      const items = canvas.images.map((fileName, idx) => {
        const catItem = (typeof catalogData !== "undefined" && catalogData) ? catalogData.find(c => c.file_name === fileName) : null;
        let isPortrait = false;
        if (catItem) {
          if (catItem.orientation) isPortrait = catItem.orientation.toLowerCase().includes("portrait") || catItem.orientation.toLowerCase().includes("vertical");
          else if (catItem.aspect_ratio) isPortrait = catItem.aspect_ratio < 0.95;
        }
        const sizeKey = "natural";
        const dims = getDimensionsInPixels(sizeKey, isPortrait, fileName);
        const fKey = `img_${idx}`;
        const fData = (canvas.framing && canvas.framing[fKey]) ? canvas.framing[fKey] : {};

        let activeColor = fData.colorConfig ? JSON.parse(JSON.stringify(fData.colorConfig)) : null;
        let activeEngine = fData.sourceEngine || (fData.colorConfig && fData.colorConfig.sourceEngine) || null;

        // If no framing color, inherit from matching savedSet
        if (!activeColor && typeof savedSets !== 'undefined' && Array.isArray(savedSets)) {
          const matchingSet = savedSets.find(s => 
            (canvas.sourceSetId && String(s.id) === String(canvas.sourceSetId)) ||
            (canvas.sourceSetName && s.name === canvas.sourceSetName)
          );
          if (matchingSet && Array.isArray(matchingSet.images)) {
            const sImg = matchingSet.images.find(img => (typeof img === 'object' ? img.file_name : img) === fileName);
            if (sImg && typeof sImg === 'object' && sImg.colorConfig) {
              activeColor = JSON.parse(JSON.stringify(sImg.colorConfig));
              if (sImg.sourceEngine) activeEngine = sImg.sourceEngine;
            }
          }
        }

        return {
          file_name: fileName,
          standardSize: sizeKey,
          width: dims.w,
          height: dims.h,
          shape: canvas.shapeMask || "rectangle",
          rotation: fData.rotation || 0,
          cropZoom: 1.0,
          cropX: 0,
          cropY: 0,
          colorConfig: activeColor,
          sourceEngine: activeEngine
        };
      });

      items.forEach((item, idx) => {
        if (item.colorConfig) {
          updateSvgCurveFilter(idx, item.colorConfig);
        }
      });

      const gap = 60;
      const totalW = items.reduce((acc, it) => acc + it.width, 0) + Math.max(0, items.length - 1) * gap;
      let startX = Math.max(40, Math.round((boardW - totalW) / 2));
      items.forEach((item) => {
        item.x = startX;
        item.y = Math.round((boardH - item.height) / 2);
        startX += item.width + gap;
      });

      activeWallConfig = {
        id: "wall_canvas_" + canvas.id,
        sourceCanvasId: canvas.id,
        isDraftCanvas: isDraft,
        setName: canvas.title || `Canvas ${canvasIdx + 1}`,
        bgColor: canvas.bgColor || "#E8E5DF",
        wallWidth: boardW,
        wallHeight: boardH,
        items: items
      };
    }
  }

  // Update UI Elements
  document.getElementById("wallSetName").textContent = activeWallConfig.setName;
  document.getElementById("wallBgColor").value = activeWallConfig.bgColor;
  document.getElementById("exhibitionWallViewport").style.backgroundColor = activeWallConfig.bgColor;
  document.getElementById("wallModal").style.display = "flex";

  try {
    localStorage.setItem("curator_active_wall_set", activeWallConfig.setName);
    if (history.replaceState) {
      history.replaceState(null, null, "#wall:" + encodeURIComponent(activeWallConfig.setName));
    }
  } catch (e) {}

  // Select first item by default
  selectWallItem(0);
  renderWallBoard();
}

function closeWallModal() {
  document.getElementById("wallModal").style.display = "none";
  selectedWallItemIdx = null;
  try {
    localStorage.removeItem("curator_active_wall_set");
    const activeTab = localStorage.getItem("curator_active_tab") || "museum";
    if (history.replaceState) {
      history.replaceState(null, null, "#" + activeTab);
    }
  } catch (e) {}
}

function updateWallBg(color) {
  activeWallConfig.bgColor = color;
  document.getElementById("wallBgColor").value = color;
  document.getElementById("exhibitionWallViewport").style.backgroundColor = color;
}

function isWallItemPortrait(item) {
  if (!item) return false;
  // If user has rotated photo 90 or 270 degrees, orientation flips
  const rot = (item.rotation || 0) % 180;
  const isRotated90 = (rot === 90 || rot === 270);

  const catItem = (typeof catalogData !== 'undefined' && catalogData) ? catalogData.find(c => c.file_name === item.file_name) : null;
  let basePortrait = false;
  if (item._natAspect != null) {
    basePortrait = item._natAspect < 0.95;
  } else if (catItem) {
    if (catItem.aspect_ratio != null) {
      basePortrait = catItem.aspect_ratio < 0.95;
    } else if (catItem.orientation) {
      basePortrait = catItem.orientation.toLowerCase().includes("portrait") || catItem.orientation.toLowerCase().includes("vertical");
    }
  } else if (item.width && item.height) {
    basePortrait = item.height > item.width;
  }

  return isRotated90 ? !basePortrait : basePortrait;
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

    const sizeSelect = document.getElementById("selectedImageStandardSize");
    if (sizeSelect) {
      const isPortrait = isWallItemPortrait(item);

      let optionsHtml = `<option value="natural">Original (Native 1:1 Aspect)</option>`;

      if (isPortrait) {
        optionsHtml += `
          <optgroup label="Classic Photo Prints (2:3)">
            <option value="15x10">10 × 15 cm (4 × 6 in)</option>
            <option value="18x13">13 × 18 cm (5 × 7 in)</option>
            <option value="30x20">20 × 30 cm (8 × 12 in)</option>
            <option value="45x30">30 × 45 cm (12 × 18 in)</option>
            <option value="60x40">40 × 60 cm (16 × 24 in)</option>
            <option value="90x60">60 × 90 cm (24 × 36 in)</option>
            <option value="120x80">80 × 120 cm (32 × 48 in)</option>
          </optgroup>
          <optgroup label="Gallery & Exhibition Formats (3:4 & 4:5)">
            <option value="40x30">30 × 40 cm (12 × 16 in)</option>
            <option value="50x40">40 × 50 cm (16 × 20 in)</option>
            <option value="60x45">45 × 60 cm (18 × 24 in)</option>
            <option value="70x50">50 × 70 cm (B2 / 20 × 28 in)</option>
            <option value="80x60">60 × 80 cm (24 × 32 in)</option>
            <option value="100x70">70 × 100 cm (B1 / 28 × 40 in)</option>
            <option value="100x80">80 × 100 cm (32 × 40 in)</option>
          </optgroup>
          <optgroup label="International Standard (ISO A-Series)">
            <option value="iso_a4">A4 (21.0 × 29.7 cm)</option>
            <option value="iso_a3">A3 (29.7 × 42.0 cm)</option>
            <option value="iso_a2">A2 (42.0 × 59.4 cm)</option>
            <option value="iso_a1">A1 (59.4 × 84.1 cm)</option>
          </optgroup>
          <optgroup label="Square Prints (1:1)">
            <option value="20x20">20 × 20 cm (8 × 8 in)</option>
            <option value="30x30">30 × 30 cm (12 × 12 in)</option>
            <option value="40x40">40 × 40 cm (16 × 16 in)</option>
            <option value="50x50">50 × 50 cm (20 × 20 in)</option>
            <option value="60x60">60 × 60 cm (24 × 24 in)</option>
            <option value="80x80">80 × 80 cm (32 × 32 in)</option>
          </optgroup>
          <optgroup label="Vertical Columns & Pillars (1:2 & 1:3)">
            <option value="53x30">30 × 53.3 cm (9:16 Story)</option>
            <option value="60x30">30 × 60 cm (1:2 Pillar)</option>
            <option value="80x40">40 × 80 cm (1:2 Large Pillar)</option>
            <option value="90x30">30 × 90 cm (1:3 Column)</option>
            <option value="120x40">40 × 120 cm (1:3 Totem)</option>
            <option value="120x60">60 × 120 cm (1:2 Monument)</option>
          </optgroup>
        `;
      } else {
        optionsHtml += `
          <optgroup label="Classic Photo Prints (3:2)">
            <option value="15x10">15 × 10 cm (6 × 4 in)</option>
            <option value="18x13">18 × 13 cm (7 × 5 in)</option>
            <option value="30x20">30 × 20 cm (12 × 8 in)</option>
            <option value="45x30">45 × 30 cm (18 × 12 in)</option>
            <option value="60x40">60 × 40 cm (24 × 16 in)</option>
            <option value="90x60">90 × 60 cm (36 × 24 in)</option>
            <option value="120x80">120 × 80 cm (48 × 32 in)</option>
          </optgroup>
          <optgroup label="Gallery & Exhibition Formats (4:3 & 5:4)">
            <option value="40x30">40 × 30 cm (16 × 12 in)</option>
            <option value="50x40">50 × 40 cm (20 × 16 in)</option>
            <option value="60x45">60 × 45 cm (24 × 18 in)</option>
            <option value="70x50">70 × 50 cm (B2 / 28 × 20 in)</option>
            <option value="80x60">80 × 60 cm (32 × 24 in)</option>
            <option value="100x70">100 × 70 cm (B1 / 40 × 28 in)</option>
            <option value="100x80">100 × 80 cm (40 × 32 in)</option>
          </optgroup>
          <optgroup label="International Standard (ISO A-Series)">
            <option value="iso_a4">A4 (29.7 × 21.0 cm)</option>
            <option value="iso_a3">A3 (42.0 × 29.7 cm)</option>
            <option value="iso_a2">A2 (59.4 × 42.0 cm)</option>
            <option value="iso_a1">A1 (84.1 × 59.4 cm)</option>
          </optgroup>
          <optgroup label="Square Prints (1:1)">
            <option value="20x20">20 × 20 cm (8 × 8 in)</option>
            <option value="30x30">30 × 30 cm (12 × 12 in)</option>
            <option value="40x40">40 × 40 cm (16 × 16 in)</option>
            <option value="50x50">50 × 50 cm (20 × 20 in)</option>
            <option value="60x60">60 × 60 cm (24 × 24 in)</option>
            <option value="80x80">80 × 80 cm (32 × 32 in)</option>
          </optgroup>
          <optgroup label="Panoramas & Wide Banners (16:9, 2:1, 3:1)">
            <option value="53x30">53.3 × 30 cm (16:9 Cinema)</option>
            <option value="60x30">60 × 30 cm (2:1 Panorama)</option>
            <option value="80x40">80 × 40 cm (2:1 Large Panorama)</option>
            <option value="90x30">90 × 30 cm (3:1 Ultra-Wide Strip)</option>
            <option value="120x40">120 × 40 cm (3:1 Grand Panorama)</option>
            <option value="120x60">120 × 60 cm (2:1 Monumental Wall)</option>
          </optgroup>
        `;
      }

      sizeSelect.innerHTML = optionsHtml;
      sizeSelect.value = item.standardSize || "natural";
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
  const isPortrait = isWallItemPortrait(item);

  const dim = getDimensionsInPixels(sizeKey, isPortrait, item.file_name);
  item.standardSize = sizeKey;
  item.width = dim.w;
  item.height = dim.h;
  item.cropZoom = 1.0;
  item.cropX = 0;
  item.cropY = 0;
  clampCropItem(item);
  renderWallBoard();
}

function resetSelectedToNaturalSize() {
  applyStandardSizeToSelected("natural");
}

function applyScaleToSelected(factor) {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  const newW = Math.max(80, Math.min(1800, Math.round(item.width * factor)));
  const newH = Math.max(80, Math.min(1200, Math.round(item.height * factor)));
  item.width = newW;
  item.height = newH;
  clampCropItem(item);
  renderWallBoard();
}

function applyRotateToSelected() {
  if (selectedWallItemIdx === null || !activeWallConfig.items[selectedWallItemIdx]) return;
  const item = activeWallConfig.items[selectedWallItemIdx];
  const oldW = item.width || 300;
  const oldH = item.height || 200;
  
  // Swap frame width and height so the frame rotates along with the photo
  const newW = oldH;
  const newH = oldW;
  
  // Keep frame centered around the same point
  const centerX = item.x + oldW / 2;
  const centerY = item.y + oldH / 2;
  item.x = Math.round(centerX - newW / 2);
  item.y = Math.round(centerY - newH / 2);
  item.width = newW;
  item.height = newH;
  
  // Advance rotation
  item.rotation = ((item.rotation || 0) + 90) % 360;
  
  // Reset crop pan offsets to center
  item.cropX = 0;
  item.cropY = 0;
  clampCropItem(item);
  
  selectWallItem(selectedWallItemIdx);
  renderWallBoard();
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
  if (!activeWallConfig || !activeWallConfig.items || !activeWallConfig.items.length) return;
  const vp = document.getElementById("exhibitionWallViewport");
  const board = document.getElementById("wallCanvasBoard");
  const boardW = (board && board.clientWidth > 100) ? board.clientWidth : (vp && vp.clientWidth > 400 ? vp.clientWidth - 42 : 1400);
  const boardH = (board && board.clientHeight > 100) ? board.clientHeight : (vp && vp.clientHeight > 300 ? vp.clientHeight - 28 : 720);

  activeWallConfig.items.forEach((item) => {
    const catItem = (typeof catalogData !== "undefined" && catalogData) ? catalogData.find(c => c.file_name === item.file_name) : null;
    let isPortrait = false;
    if (item._natAspect != null) {
      isPortrait = item._natAspect < 0.95;
    } else if (catItem) {
      if (catItem.orientation) isPortrait = catItem.orientation.toLowerCase().includes("portrait") || catItem.orientation.toLowerCase().includes("vertical");
      else if (catItem.aspect_ratio) isPortrait = catItem.aspect_ratio < 0.95;
    }
    const sizeKey = "natural";
    const dims = getDimensionsInPixels(sizeKey, isPortrait, item.file_name);
    item.standardSize = sizeKey;
    item.width = dims.w;
    item.height = dims.h;
    item.shape = "rectangle";
    item.rotation = 0;
    item.cropZoom = 1.0;
    item.cropX = 0;
    item.cropY = 0;
  });

  const gap = 60;
  const totalW = activeWallConfig.items.reduce((acc, it) => acc + it.width, 0) + Math.max(0, activeWallConfig.items.length - 1) * gap;
  let startX = Math.max(40, Math.round((boardW - totalW) / 2));

  activeWallConfig.items.forEach((item) => {
    item.x = startX;
    item.y = Math.round((boardH - item.height) / 2);
    startX += item.width + gap;
  });

  renderWallBoard();
}

function renderWallRulers() {
  const vRuler = document.getElementById("wallRulerVertical");
  const hRuler = document.getElementById("wallRulerHorizontal");
  if (!vRuler || !hRuler) return;

  const vp = document.getElementById("exhibitionWallViewport");
  const board = document.getElementById("wallCanvasBoard");
  const boardH = (board && board.clientHeight > 100) ? board.clientHeight : (vp ? vp.clientHeight - 28 : 720);
  const boardW = (board && board.clientWidth > 100) ? board.clientWidth : (vp ? vp.clientWidth - 42 : 1400);

  const pxPerCm = boardH / WALL_PHYSICAL_HEIGHT_CM; // boardH represents 200cm (2.00m)

  // 1. Render Vertical Ruler (from 0 at bottom to 2.00m at top)
  let vHtml = "";
  // Ticks every 10cm from 0 to 200cm
  for (let cm = 0; cm <= 200; cm += 10) {
    const bottomPx = cm * pxPerCm;
    const isMeter = (cm % 100 === 0);
    const isDeci = (cm % 50 === 0);
    const tickClass = isMeter ? "major" : (isDeci ? "major" : "minor");
    
    vHtml += `<div class="wall-ruler-tick ${tickClass}" style="bottom:${Math.round(bottomPx)}px;"></div>`;
    
    // Labels at 0.5m, 1.0m, 1.5m, 2.0m
    if (cm > 0 && (cm % 50 === 0)) {
      const mLabel = (cm / 100).toFixed(1) + "m";
      vHtml += `<div class="wall-ruler-label" style="bottom:${Math.round(bottomPx)}px;">${mLabel}</div>`;
    }
  }
  vRuler.innerHTML = vHtml;

  // 2. Render Horizontal Ruler (from 0 on left to wall width in cm/meters)
  let hHtml = "";
  const totalWidthCm = boardW / pxPerCm;
  for (let cm = 0; cm <= totalWidthCm; cm += 10) {
    const leftPx = cm * pxPerCm;
    const isMeter = (cm % 100 === 0);
    const isDeci = (cm % 50 === 0);
    const tickClass = isMeter ? "major" : (isDeci ? "major" : "minor");

    hHtml += `<div class="wall-ruler-tick ${tickClass}" style="left:${Math.round(leftPx)}px;"></div>`;

    if (cm > 0 && (cm % 50 === 0)) {
      const mLabel = (cm % 100 === 0) ? (cm / 100).toFixed(1) + "m" : (cm / 100).toFixed(1) + "m";
      hHtml += `<div class="wall-ruler-label" style="left:${Math.round(leftPx)}px;">${mLabel}</div>`;
    }
  }
  hRuler.innerHTML = hHtml;
}

// Window resize handler to keep rulers sharp & responsive
window.addEventListener("resize", () => {
  const modal = document.getElementById("wallModal");
  if (modal && modal.style.display !== "none") {
    renderWallRulers();
  }
});

function renderWallBoard() {
  renderWallRulers();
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
    if (item.colorConfig && typeof updateSvgCurveFilter === 'function') {
      updateSvgCurveFilter(idx, item.colorConfig);
    }
    const filterStyle = getColorFilterCss(item.colorConfig);
    const base = getWallImgBaseDims(item);
    const imgTransform = `position:absolute; left:${base.left}px; top:${base.top}px; width:${base.w}px; height:${base.h}px; max-width:none; object-fit:fill; transform: translate(${item.cropX}px, ${item.cropY}px) rotate(${rot}deg) scale(${zoom}); filter: ${filterStyle};`;

    const isRawEngine = (item.sourceEngine === "raw") || (item.colorConfig && item.colorConfig.sourceEngine === "raw");
    const photoSrc = isRawEngine 
      ? `/api/raw_preview/${encodeURIComponent(item.file_name)}?half=1` 
      : `/image/${encodeURIComponent(item.file_name)}?v=rot1`;

    node.innerHTML = `
      <div class="wall-photo-inner ${maskClass}">
        <img 
          src="${photoSrc}" 
          alt="${item.file_name}" 
          class="wall-draggable-crop"
          style="${imgTransform}" 
          onload="onWallImgLoad(this, ${idx})"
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
      // 1. Explicit Ctrl / Cmd key is pressed, OR
      // 2. Interaction mode is 'move', OR
      // 3. User clicked on the node border/handle area
      const isMoveMode = wallInteractionMode === 'move';
      const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
      const shouldMoveFrame = hasModifier || isMoveMode;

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

// Measure true pixel ratio once the photo loads; re-layout if it differs from metadata
function onWallImgLoad(imgEl, idx) {
  const item = activeWallConfig && activeWallConfig.items[idx];
  if (!item || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
  const nat = imgEl.naturalWidth / imgEl.naturalHeight;
  const aspectChanged = !item._natAspect || Math.abs(item._natAspect - nat) > 0.01;
  item._natAspect = nat;

  // If item is in natural mode and aspect ratio was measured, sync frame size to exact true image aspect ratio
  if ((!item.standardSize || item.standardSize === "natural") && aspectChanged) {
    const isPortrait = isWallItemPortrait(item);
    const pxPerCm = getPhysicalPxPerCm();
    let wCm = 45;
    let hCm = 30;
    if (nat >= 1.0) {
      wCm = 45;
      hCm = Math.round(45 / nat);
    } else {
      hCm = 45;
      wCm = Math.round(45 * nat);
    }
    item.width = Math.round(wCm * pxPerCm);
    item.height = Math.round(hCm * pxPerCm);
    const node = document.querySelector(`.wall-photo-node[data-idx="${idx}"]`);
    // If user hasn't manually moved items around, keep them nicely equi-separated and centered
    if (!activeWallConfig._userMovedItems) {
      const vp = document.getElementById("exhibitionWallViewport");
      const board = document.getElementById("wallCanvasBoard");
      const boardW = (board && board.clientWidth > 100) ? board.clientWidth : (vp && vp.clientWidth > 400 ? vp.clientWidth - 42 : 1400);
      const boardH = (board && board.clientHeight > 100) ? board.clientHeight : (vp && vp.clientHeight > 300 ? vp.clientHeight - 28 : 720);
      const gap = 60;
      const totalW = activeWallConfig.items.reduce((acc, it) => acc + it.width, 0) + Math.max(0, activeWallConfig.items.length - 1) * gap;
      let startX = Math.max(40, Math.round((boardW - totalW) / 2));

      activeWallConfig.items.forEach((it, i) => {
        it.x = startX;
        it.y = Math.round((boardH - it.height) / 2);
        startX += it.width + gap;
        const n = document.querySelector(`.wall-photo-node[data-idx="${i}"]`);
        if (n) {
          n.style.left = `${it.x}px`;
          n.style.top = `${it.y}px`;
        }
      });
    }
  }

  clampCropItem(item);
  const base = getWallImgBaseDims(item);
  imgEl.style.left = `${base.left}px`;
  imgEl.style.top = `${base.top}px`;
  imgEl.style.width = `${base.w}px`;
  imgEl.style.height = `${base.h}px`;
  imgEl.style.transform = `translate(${item.cropX}px, ${item.cropY}px) rotate(${item.rotation || 0}deg) scale(${Math.max(1.0, item.cropZoom || 1.0)})`;

  // If this item is currently selected, re-populate the size dropdown with accurate portrait/landscape options
  if (selectedWallItemIdx === idx) {
    selectWallItem(idx);
  }
}

// Base (zoom=1) cover dimensions of the image inside its frame
function getWallImgBaseDims(item) {
  const frameW = item.width || 300;
  const frameH = item.height || 200;
  const rot = (item.rotation || 0) % 360;
  const isRotated90 = (rot === 90 || rot === 270);
  
  // When rotated 90 or 270 deg, the CSS transform rotates the element around its center,
  // so the img element's width occupies the frame's height, and img element's height occupies frame's width.
  const targetW = isRotated90 ? frameH : frameW;
  const targetH = isRotated90 ? frameW : frameH;
  const targetAspect = targetW / Math.max(1, targetH);
  
  const catItem = catalogData.find(c => c.file_name === item.file_name);
  let imgAspect = 1.5;
  if (item._natAspect) {
    imgAspect = item._natAspect;
  } else if (catItem) {
    if (catItem.aspect_ratio) imgAspect = catItem.aspect_ratio;
    else if (catItem.orientation === "portrait") imgAspect = 2 / 3;
  }
  let w = targetW, h = targetH;
  if (imgAspect > targetAspect) {
    h = targetH;
    w = targetH * imgAspect;
  } else {
    w = targetW;
    h = targetW / Math.max(0.01, imgAspect);
  }
  
  // For standard preset crops, allow slight slack for flexible composition.
  // For 'natural' (Original 1:1), keep slack strictly at 1.0.
  const isNatural = (!item.standardSize || item.standardSize === "natural");
  const panSlack = isNatural ? 1.0 : 1.15;
  const finalW = Math.round(w * panSlack);
  const finalH = Math.round(h * panSlack);
  return { 
    w: finalW, 
    h: finalH, 
    left: Math.round((frameW - finalW) / 2), 
    top: Math.round((frameH - finalH) / 2) 
  };
}

// Clamp pan so the photo always covers the frame; allows panning across overflow in both X and Y
function clampCropItem(item) {
  const zoom = Math.max(1.0, item.cropZoom || 1.0);
  const base = getWallImgBaseDims(item);
  const maxPanX = Math.max(0, Math.floor((base.w * zoom - (item.width || 300)) / 2));
  const maxPanY = Math.max(0, Math.floor((base.h * zoom - (item.height || 200)) / 2));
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
    activeWallConfig._userMovedItems = true;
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

  if (activeWallConfig.sourceCanvasId) {
    // ==================================================================
    // 1. CANVAS EXHIBITION WALL (Independent from Set Wall)
    // ==================================================================
    const existingIdx = savedWalls.findIndex(w => w.sourceCanvasId && String(w.sourceCanvasId) === String(activeWallConfig.sourceCanvasId));
    if (existingIdx >= 0) {
      savedWalls[existingIdx] = JSON.parse(JSON.stringify(activeWallConfig));
    } else {
      savedWalls.push(JSON.parse(JSON.stringify(activeWallConfig)));
    }

    // Synchronize color modifications strictly to the targeted Canvas
    const targetCanvases = activeWallConfig.isDraftCanvas ? activeCanvases : savedCanvases;
    let canvasModified = false;

    if (targetCanvases && Array.isArray(targetCanvases)) {
      const canvas = targetCanvases.find(c => String(c.id) === String(activeWallConfig.sourceCanvasId));
      if (canvas) {
        if (!canvas.framing) canvas.framing = {};
        (canvas.images || []).forEach((cImg, cIdx) => {
          const wItem = activeWallConfig.items.find(i => i.file_name === cImg);
          if (wItem) {
            const fKey = `img_${cIdx}`;
            if (!canvas.framing[fKey]) canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
            canvas.framing[fKey].colorConfig = wItem.colorConfig ? JSON.parse(JSON.stringify(wItem.colorConfig)) : null;
            if (wItem.sourceEngine) {
              canvas.framing[fKey].sourceEngine = wItem.sourceEngine;
            }
            if (wItem.rotation !== undefined) {
              canvas.framing[fKey].rotation = wItem.rotation;
            }
            canvasModified = true;
          }
        });
      }
    }

    if (canvasModified) {
      if (!activeWallConfig.isDraftCanvas) {
        fetch("/api/saved_canvases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedCanvases, null, 2)
        }).catch(e => console.error("Could not sync saved canvases:", e));
        if (typeof renderSavedCanvasesUI === 'function') {
          renderSavedCanvasesUI();
        }
      } else {
        if (typeof renderCanvasesUI === 'function') {
          renderCanvasesUI();
        }
      }
    }
  } else {
    // ==================================================================
    // 2. PHOTO SET EXHIBITION WALL (Independent from Canvas Walls)
    // ==================================================================
    const existingIdx = savedWalls.findIndex(w => !w.sourceCanvasId && (
      (activeWallConfig.sourceSetId && String(w.sourceSetId) === String(activeWallConfig.sourceSetId)) ||
      w.setName === activeWallConfig.setName
    ));
    if (existingIdx >= 0) {
      savedWalls[existingIdx] = JSON.parse(JSON.stringify(activeWallConfig));
    } else {
      savedWalls.push(JSON.parse(JSON.stringify(activeWallConfig)));
    }

    // Synchronize color modifications strictly to the corresponding Saved Set
    const matchingSet = (typeof savedSets !== 'undefined') ? savedSets.find(s => 
      (activeWallConfig.sourceSetId && String(s.id) === String(activeWallConfig.sourceSetId)) ||
      s.name === activeWallConfig.setName
    ) : null;

    if (matchingSet && Array.isArray(matchingSet.images)) {
      activeWallConfig.items.forEach(wItem => {
        const sImg = matchingSet.images.find(img => (typeof img === 'object' ? img.file_name : img) === wItem.file_name);
        if (sImg && typeof sImg === 'object') {
          if (wItem.colorConfig) sImg.colorConfig = JSON.parse(JSON.stringify(wItem.colorConfig));
          if (wItem.sourceEngine) sImg.sourceEngine = wItem.sourceEngine;
        }
      });
      fetch("/api/saved_sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedSets, null, 2)
      }).catch(e => console.error("Could not sync saved sets:", e));
      if (typeof renderSavedSetsUI === 'function') renderSavedSetsUI();
    }
  }

  // Persist all walls to disk
  try {
    const res = await fetch("/api/saved_exhibition_walls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedWalls, null, 2)
    });
    alert(`Exhibition Wall arrangement saved successfully for "${activeWallConfig.setName}"! Synchronized to disk.`);
    closeWallModal();
  } catch (err) {
    alert("Error saving exhibition wall: " + err);
  }
}

