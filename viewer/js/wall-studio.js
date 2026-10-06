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
  item.rotation = ((item.rotation || 0) + 90) % 360;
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
    const base = getWallImgBaseDims(item);
    const imgTransform = `position:absolute; left:${base.left}px; top:${base.top}px; width:${base.w}px; height:${base.h}px; max-width:none; object-fit:fill; transform: translate(${item.cropX}px, ${item.cropY}px) rotate(${rot}deg) scale(${zoom}); filter: ${filterStyle};`;

    node.innerHTML = `
      <div class="wall-photo-inner ${maskClass}">
        <img 
          src="/image/${encodeURIComponent(item.file_name)}" 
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
  if (item._natAspect && Math.abs(item._natAspect - nat) < 0.01) return;
  item._natAspect = nat;
  clampCropItem(item);
  const base = getWallImgBaseDims(item);
  imgEl.style.left = `${base.left}px`;
  imgEl.style.top = `${base.top}px`;
  imgEl.style.width = `${base.w}px`;
  imgEl.style.height = `${base.h}px`;
  imgEl.style.transform = `translate(${item.cropX}px, ${item.cropY}px) rotate(${item.rotation || 0}deg) scale(${Math.max(1.0, item.cropZoom || 1.0)})`;
}

// Base (zoom=1) cover dimensions of the image inside its frame
function getWallImgBaseDims(item) {
  const frameW = item.width || 300;
  const frameH = item.height || 200;
  const frameAspect = frameW / Math.max(1, frameH);
  const catItem = catalogData.find(c => c.file_name === item.file_name);
  let imgAspect = 1.5;
  if (item._natAspect) {
    imgAspect = item._natAspect;
  } else if (catItem) {
    if (catItem.aspect_ratio) imgAspect = catItem.aspect_ratio;
    else if (catItem.orientation === "portrait") imgAspect = 2 / 3;
  }
  let w = frameW, h = frameH;
  if (imgAspect > frameAspect) {
    h = frameH;
    w = frameH * imgAspect;
  } else {
    w = frameW;
    h = frameW / Math.max(0.01, imgAspect);
  }
  // Allow an inherent padding factor (1.15x) so user can always pan vertically & horizontally even when zoom is 1.0
  const panSlack = 1.25;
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

