// ==========================================================
// COLOR & RGB CURVES STUDIO (FULLSCREEN MODAL + REAL-TIME)
// ==========================================================
let activeCurveChannel = 'master'; // 'master', 'red', 'green', 'blue'
let activeCurveDragPoint = null;

function getDefaultColorConfig() {
  return {
    sourceEngine: "jpeg",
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
  const SAMPLES = 256;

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

let activeColorTarget = null; // null (wall) or { type: 'wall', idx: number } or { type: 'canvas', canvasIdx: number, imgPosIdx: number, isSaved: boolean }

function getActiveColorItem() {
  if (activeColorTarget && activeColorTarget.type === 'canvas') {
    const list = activeColorTarget.isSaved ? savedCanvases : activeCanvases;
    const canvas = list[activeColorTarget.canvasIdx];
    if (!canvas) return null;
    const fKey = `img_${activeColorTarget.imgPosIdx}`;
    if (!canvas.framing) canvas.framing = {};
    if (!canvas.framing[fKey]) {
      canvas.framing[fKey] = { x: 0, y: 0, scale: 1.0, rotation: 0 };
    }
    const fData = canvas.framing[fKey];
    if (!fData.colorConfig) {
      fData.colorConfig = getDefaultColorConfig();
    }
    const fileName = (canvas.images && canvas.images[activeColorTarget.imgPosIdx]) || "";
    return {
      file_name: fileName,
      colorConfig: fData.colorConfig,
      filterId: `canvas_curve_filter_${activeColorTarget.canvasIdx}_${activeColorTarget.imgPosIdx}${activeColorTarget.isSaved ? '_saved' : ''}`
    };
  }

  // Fallback to wall item
  if (selectedWallItemIdx === null || !activeWallConfig || !activeWallConfig.items[selectedWallItemIdx]) return null;
  const item = activeWallConfig.items[selectedWallItemIdx];
  if (!item.colorConfig) {
    item.colorConfig = getDefaultColorConfig();
  }
  return item;
}

function updateActiveItemSvgFilter() {
  const item = getActiveColorItem();
  if (!item || !item.colorConfig) return;
  const filterId = item.filterId || `wall_curve_filter_${selectedWallItemIdx}`;
  updateSvgCurveFilterById(filterId, item.colorConfig);
}

function updateSvgCurveFilterById(filterId, cfg) {
  const svgEl = document.getElementById("wallFiltersSvg");
  if (!svgEl || !cfg) return;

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

function openColorCurvesModalForSelected() {
  activeColorTarget = { type: 'wall', idx: selectedWallItemIdx };
  const item = getActiveColorItem();
  if (!item) return;

  setupAndShowColorCurvesModal(`PHOTO #${selectedWallItemIdx + 1} (${item.file_name})`, item.file_name, item.colorConfig);
}

function openColorCurvesModalForCanvasPhoto(canvasIdx, imgPosIdx, isSaved = false) {
  activeColorTarget = { type: 'canvas', canvasIdx, imgPosIdx, isSaved };
  const item = getActiveColorItem();
  if (!item || !item.file_name) return;

  const targetLabel = isSaved ? `SAVED CANVAS #${canvasIdx + 1} • PHOTO #${imgPosIdx + 1}` : `CANVAS #${canvasIdx + 1} • PHOTO #${imgPosIdx + 1}`;
  setupAndShowColorCurvesModal(`${targetLabel} (${item.file_name})`, item.file_name, item.colorConfig);
}

let currentActivePhotoFileName = "";
let currentActiveSourceEngine = "jpeg"; // 'jpeg' or 'raw'
let activePhotoRawMetadata = null;

async function checkAndConfigureRawEngine(fileName, configuredEngine = "jpeg") {
  const container = document.getElementById("rawEngineSwitchContainer");
  const btnJpeg = document.getElementById("btnSourceJpeg");
  const btnRaw = document.getElementById("btnSourceRaw");

  currentActiveSourceEngine = "jpeg";
  activePhotoRawMetadata = null;
  if (!container) return;

  container.style.display = "none";
  if (btnJpeg) {
    btnJpeg.classList.add("active");
  }
  if (btnRaw) {
    btnRaw.classList.remove("active");
    btnRaw.textContent = "RAW";
  }

  try {
    const res = await fetch(`/api/raw_info/${encodeURIComponent(fileName)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.has_raw) {
        activePhotoRawMetadata = data;
        container.style.display = "flex";
        if (configuredEngine === "raw") {
          switchToneSourceEngine("raw");
        }
      }
    }
  } catch (e) {
    console.debug("Could not verify RAW companion:", e);
  }
}

let currentActivePhotoBaseLabel = "";

async function switchToneSourceEngine(engine) {
  if (currentActiveSourceEngine === engine && document.getElementById("curveModalPreviewImg")?.src.includes("raw_preview")) return;
  const btnJpeg = document.getElementById("btnSourceJpeg");
  const btnRaw = document.getElementById("btnSourceRaw");
  const previewImg = document.getElementById("curveModalPreviewImg");
  const labelEl = document.getElementById("colorCurvesPhotoLabel");
  if (!previewImg) return;

  if (engine === "raw" && activePhotoRawMetadata && activePhotoRawMetadata.raw_engine_available === false) {
    alert("RAW engine could not be initialized for this companion RAW file.");
    return;
  }

  currentActiveSourceEngine = engine;
  const item = getActiveColorItem();
  if (item) {
    if (item.colorConfig) item.colorConfig.sourceEngine = engine;
    item.sourceEngine = engine;
  }

  if (engine === "raw") {
    if (btnRaw) {
      btnRaw.classList.add("active");
      btnRaw.textContent = "⏳ Developing...";
    }
    if (btnJpeg) {
      btnJpeg.classList.remove("active");
    }

    // Request high-dynamic range RAW develop
    const rawUrl = `/api/raw_preview/${encodeURIComponent(currentActivePhotoFileName)}?half=1`;
    const tempImg = new Image();
    tempImg.onload = () => {
      previewImg.src = rawUrl;
      if (btnRaw) btnRaw.textContent = "RAW";
      if (labelEl && activePhotoRawMetadata && activePhotoRawMetadata.raw_file_name) {
        labelEl.textContent = currentActivePhotoBaseLabel.replace(currentActivePhotoFileName, activePhotoRawMetadata.raw_file_name);
      }
      computeImageHistogram(previewImg);
      applyCurrentColorToPreview();
    };
    tempImg.onerror = () => {
      alert("Failed to decode companion RAW file.");
      switchToneSourceEngine("jpeg");
    };
    tempImg.src = rawUrl;
  } else {
    if (btnJpeg) {
      btnJpeg.classList.add("active");
    }
    if (btnRaw) {
      btnRaw.classList.remove("active");
      btnRaw.textContent = "RAW";
    }
    if (labelEl) {
      labelEl.textContent = currentActivePhotoBaseLabel;
    }
    previewImg.src = `/image/${encodeURIComponent(currentActivePhotoFileName)}`;
    computeImageHistogram(previewImg);
    applyCurrentColorToPreview();
  }
}

function setupAndShowColorCurvesModal(label, fileName, colorConfig) {
  currentActivePhotoFileName = fileName;
  currentActivePhotoBaseLabel = label;
  document.getElementById("colorCurvesPhotoLabel").textContent = label;
  const previewImg = document.getElementById("curveModalPreviewImg");
  previewImg.src = `/image/${encodeURIComponent(fileName)}`;

  // Check if companion RAW camera file exists and restore sticky preference
  const targetEngine = (colorConfig && colorConfig.sourceEngine) || "jpeg";
  checkAndConfigureRawEngine(fileName, targetEngine);

  // Compute luminance and color distribution histogram
  const triggerHist = () => {
    computeImageHistogram(previewImg);
  };
  previewImg.onload = triggerHist;
  if (previewImg.complete && previewImg.naturalWidth) {
    triggerHist();
  } else if (previewImg.decode) {
    previewImg.decode().then(triggerHist).catch(triggerHist);
  }

  // Populate slider values
  syncSlidersFromConfig(colorConfig);

  // Switch to Master channel tab by default
  switchCurveChannel('master');

  // Update SVG curve filter & real-time preview
  updateActiveItemSvgFilter();
  applyCurrentColorToPreview();

  document.getElementById("colorCurvesModal").style.display = "flex";
  initCurveCanvas();
  drawHistogram();
  populateCustomPresetsMenu();
}

function closeColorCurvesModal() {
  document.getElementById("colorCurvesModal").style.display = "none";
  if (activeColorTarget && activeColorTarget.type === 'canvas') {
    if (activeColorTarget.isSaved) {
      if (typeof renderSavedCanvasesUI === "function") renderSavedCanvasesUI();
    } else {
      if (typeof renderCanvasesUI === "function") renderCanvasesUI();
    }
  } else {
    // Re-render exhibition wall node with updated filter
    if (typeof renderWallBoard === "function") renderWallBoard();
  }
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
  const item = getActiveColorItem();
  if (!item) return;

  const num = parseFloat(val);
  item.colorConfig[key] = num;

  if (key === 'brightness') document.getElementById("valBrightness").textContent = `${num}%`;
  if (key === 'contrast') document.getElementById("valContrast").textContent = `${num}%`;
  if (key === 'saturation') document.getElementById("valSaturation").textContent = `${num}%`;
  if (key === 'warmth') document.getElementById("valWarmth").textContent = num;
  if (key === 'tint') document.getElementById("valTint").textContent = num;
  if (key === 'gamma') document.getElementById("valGamma").textContent = num.toFixed(2);

  updateActiveItemSvgFilter();
  applyCurrentColorToPreview();
  drawCurveCanvas();
  drawHistogram();
}

function switchCurveChannel(channel) {
  activeCurveChannel = channel;
  document.querySelectorAll(".curve-tab-btn").forEach(btn => btn.classList.remove("active"));
  const tabEl = document.getElementById(`tabCurve${channel.charAt(0).toUpperCase() + channel.slice(1)}`);
  if (tabEl) tabEl.classList.add("active");
  drawCurveCanvas();
  drawHistogram();
}

function resetActiveChannelCurve() {
  const item = getActiveColorItem();
  if (!item) return;
  
  item.colorConfig.curves[activeCurveChannel] = [
    { x: 0, y: 0 },
    { x: 0.25, y: 0.25 },
    { x: 0.5, y: 0.5 },
    { x: 0.75, y: 0.75 },
    { x: 1, y: 1 }
  ];

  updateActiveItemSvgFilter();
  applyCurrentColorToPreview();
  drawCurveCanvas();
  drawHistogram();
}

function resetAllPhotoColor() {
  const item = getActiveColorItem();
  if (!item) return;
  item.colorConfig = getDefaultColorConfig();
  syncSlidersFromConfig(item.colorConfig);
  updateActiveItemSvgFilter();
  applyCurrentColorToPreview();
  drawCurveCanvas();
  drawHistogram();
}

function resetSelectedPhotoColor() {
  resetActiveChannelCurve();
}

function applyCurrentColorToPreview() {
  const item = getActiveColorItem();
  if (!item) return;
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
    const item = getActiveColorItem();
    if (!item) return;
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
      updateActiveItemSvgFilter();
      applyCurrentColorToPreview();
      drawCurveCanvas();
      drawHistogram();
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

  const item = getActiveColorItem();
  if (!item) return;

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

// ==========================================================
// COLOR / LIGHT / EXPOSURE HISTOGRAM & AUTO-CORRECT
// ==========================================================
let cachedHistogramData = null; // { r: [256], g: [256], b: [256], luma: [256], totalPixels: N }

function computeImageHistogram(imgEl) {
  if (!imgEl || !imgEl.complete || !imgEl.naturalWidth || !imgEl.naturalHeight) {
    cachedHistogramData = null;
    drawHistogram();
    return;
  }

  try {
    const offCanvas = document.createElement("canvas");
    // Sample at 180px thumbnail width for instant sub-5ms histogram computation
    const aspect = imgEl.naturalWidth / imgEl.naturalHeight;
    const sampleW = 180;
    const sampleH = Math.max(1, Math.round(sampleW / aspect));
    offCanvas.width = sampleW;
    offCanvas.height = sampleH;

    const ctx = offCanvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0, sampleW, sampleH);
    const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data;

    const rHist = new Array(256).fill(0);
    const gHist = new Array(256).fill(0);
    const bHist = new Array(256).fill(0);
    const lumaHist = new Array(256).fill(0);

    const total = sampleW * sampleH;
    for (let i = 0; i < imgData.length; i += 4) {
      const r = imgData[i];
      const g = imgData[i + 1];
      const b = imgData[i + 2];
      const luma = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

      rHist[r]++;
      gHist[g]++;
      bHist[b]++;
      lumaHist[luma]++;
    }

    cachedHistogramData = {
      r: rHist,
      g: gHist,
      b: bHist,
      luma: lumaHist,
      totalPixels: total
    };
    drawHistogram();
  } catch (err) {
    console.warn("Histogram computation skipped (e.g. cross-origin):", err);
    cachedHistogramData = null;
    drawHistogram();
  }
}

// Helper: compute transformed histogram from raw baseline through current colorConfig
function getTransformedHistogram(cfg) {
  if (!cachedHistogramData) return null;
  const raw = cachedHistogramData;

  const tR = new Array(256).fill(0);
  const tG = new Array(256).fill(0);
  const tB = new Array(256).fill(0);
  const tLuma = new Array(256).fill(0);

  // Build lookup tables for curves (256 entries each)
  const masterTable = buildInterpolatedCurveTable((cfg.curves && cfg.curves.master) || [], cfg.gamma || 1.0);
  const redTable = buildInterpolatedCurveTable((cfg.curves && cfg.curves.red) || [], 1.0);
  const greenTable = buildInterpolatedCurveTable((cfg.curves && cfg.curves.green) || [], 1.0);
  const blueTable = buildInterpolatedCurveTable((cfg.curves && cfg.curves.blue) || [], 1.0);

  // Brightness factor (100% is baseline 1.0)
  const brightMult = (cfg.brightness !== undefined ? cfg.brightness : 100) / 100;
  // Contrast factor (100% is baseline 1.0)
  const contMult = (cfg.contrast !== undefined ? cfg.contrast : 100) / 100;

  // Warmth & Tint shifts (warmth boosts red / suppresses blue; tint boosts green / suppresses magenta)
  const warmthShift = (cfg.warmth || 0) * 0.4;
  const tintShift = (cfg.tint || 0) * 0.4;

  for (let inVal = 0; inVal < 256; inVal++) {
    const mVal = masterTable[inVal] * 255;

    // Apply brightness & contrast
    let baseVal = (mVal - 128) * contMult + 128;
    baseVal = baseVal * brightMult;

    // Apply individual channel transfer curves with warmth & tint
    const outR = Math.max(0, Math.min(255, (redTable[inVal] * baseVal) + warmthShift));
    const outG = Math.max(0, Math.min(255, (greenTable[inVal] * baseVal) + tintShift));
    const outB = Math.max(0, Math.min(255, (blueTable[inVal] * baseVal) - warmthShift));
    const outLuma = Math.max(0, Math.min(255, 0.299 * outR + 0.587 * outG + 0.114 * outB));

    // Bilinear splatting to spread intensity continuously across adjacent fractional bins
    function splat(arr, centerVal, count) {
      if (count <= 0) return;
      const i0 = Math.floor(centerVal);
      const i1 = Math.min(255, i0 + 1);
      const frac = centerVal - i0;
      arr[i0] += count * (1 - frac);
      arr[i1] += count * frac;
    }

    splat(tR, outR, raw.r[inVal]);
    splat(tG, outG, raw.g[inVal]);
    splat(tB, outB, raw.b[inVal]);
    splat(tLuma, outLuma, raw.luma[inVal]);
  }

  // Gaussian smooth (radius 4) to ensure a silky continuous envelope without any bin comb teeth
  function smoothHist(arr) {
    const res = new Array(256).fill(0);
    const kernel = [0.03, 0.08, 0.17, 0.24, 0.28, 0.24, 0.17, 0.08, 0.03]; // radius 4 normalized Gaussian
    const r = 4;
    for (let i = 0; i < 256; i++) {
      let sum = 0;
      let wSum = 0;
      for (let k = -r; k <= r; k++) {
        const idx = i + k;
        if (idx >= 0 && idx < 256) {
          const w = kernel[k + r];
          sum += arr[idx] * w;
          wSum += w;
        }
      }
      res[i] = wSum > 0 ? sum / wSum : arr[i];
    }
    return res;
  }

  return {
    r: smoothHist(tR),
    g: smoothHist(tG),
    b: smoothHist(tB),
    luma: smoothHist(tLuma)
  };
}

function drawHistogram() {
  const canvas = document.getElementById("histogramCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  // Background grid lines (quarters)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const x = (W / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  if (!cachedHistogramData) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Loading distribution...", W / 2, H / 2 + 3);
    return;
  }

  // Get live active transformed histogram
  let hist = cachedHistogramData;
  const activeItem = getActiveColorItem();
  if (activeItem && activeItem.colorConfig) {
    hist = getTransformedHistogram(activeItem.colorConfig) || cachedHistogramData;
  }

  const badge = document.getElementById("histogramChannelBadge");
  if (badge) {
    badge.textContent = activeCurveChannel.toUpperCase() + (activeCurveChannel === 'master' ? ' / LUMA' : '');
  }

  // Draw curves depending on activeCurveChannel
  function drawHistCurve(histArray, strokeColor, fillColor, maxVal) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * W;
      const count = histArray[i] || 0;
      const norm = Math.min(1.0, count / maxVal);
      const y = H - (norm * (H - 4));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();

    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Find max peak excluding extreme specular highlights/outliers for nice visual scaling
  const maxLuma = Math.max(...hist.luma.slice(2, 254), 1) * 1.15;
  const maxR = Math.max(...hist.r.slice(2, 254), 1) * 1.15;
  const maxG = Math.max(...hist.g.slice(2, 254), 1) * 1.15;
  const maxB = Math.max(...hist.b.slice(2, 254), 1) * 1.15;

  if (activeCurveChannel === 'master') {
    // RGB multi-layer composite overlay + Luma curve
    drawHistCurve(hist.r, "rgba(239, 68, 68, 0.7)", "rgba(239, 68, 68, 0.15)", maxR);
    drawHistCurve(hist.g, "rgba(34, 197, 94, 0.7)", "rgba(34, 197, 94, 0.15)", maxG);
    drawHistCurve(hist.b, "rgba(59, 130, 246, 0.7)", "rgba(59, 130, 246, 0.15)", maxB);
    drawHistCurve(hist.luma, "#ffffff", "rgba(255, 255, 255, 0.1)", maxLuma);
  } else if (activeCurveChannel === 'red') {
    drawHistCurve(hist.r, "#ef4444", "rgba(239, 68, 68, 0.25)", maxR);
  } else if (activeCurveChannel === 'green') {
    drawHistCurve(hist.g, "#22c55e", "rgba(34, 197, 94, 0.25)", maxG);
  } else if (activeCurveChannel === 'blue') {
    drawHistCurve(hist.b, "#3b82f6", "rgba(59, 130, 246, 0.25)", maxB);
  }
}

// Helper: Calculate percentile value from 256-bin histogram
function getPercentileFromHist(hist, total, pct) {
  let accum = 0;
  const target = total * pct;
  for (let i = 0; i < 256; i++) {
    accum += hist[i];
    if (accum >= target) return i;
  }
  return 255;
}

// ----------------------------------------------------------
// PRESETS & INTELLIGENT AUTO-CORRECTION (DRIVEN BY presets/color_presets.json)
// ----------------------------------------------------------
let loadedColorPresets = null;

async function fetchColorPresets() {
  try {
    const res = await fetch("/api/color_presets");
    if (res.ok) {
      loadedColorPresets = await res.json();
    }
  } catch (err) {
    console.warn("Could not load presets from disk:", err);
  }
}

async function populateCustomPresetsMenu() {
  if (!loadedColorPresets) await fetchColorPresets();
  const select = document.getElementById("customPresetSelect");
  if (!select) return;

  select.innerHTML = "";
  const keys = Object.keys(loadedColorPresets || {}).filter(k => k.startsWith("custom_") || k === "personal");
  
  if (keys.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No Custom Presets";
    select.appendChild(opt);
    return;
  }

  keys.forEach(k => {
    const p = loadedColorPresets[k];
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = p.name || k;
    select.appendChild(opt);
  });
}

async function saveCurrentLookAsPreset() {
  const item = getActiveColorItem();
  if (!item || !item.colorConfig) return;

  if (!loadedColorPresets) await fetchColorPresets();
  if (!loadedColorPresets) loadedColorPresets = {};

  const select = document.getElementById("customPresetSelect");
  let presetKey = select ? select.value : "custom_1";
  if (!presetKey || !presetKey.startsWith("custom_")) {
    const existing = Object.keys(loadedColorPresets).filter(k => k.startsWith("custom_"));
    presetKey = `custom_${existing.length + 1}`;
  }

  const customNum = presetKey.replace("custom_", "");
  const presetName = prompt(`Save preset as:`, loadedColorPresets[presetKey]?.name || `Custom ${customNum}`);
  if (!presetName) return;

  // Clone current configuration into selected custom slot
  loadedColorPresets[presetKey] = {
    name: presetName,
    description: "User saved look",
    saved_at: new Date().toISOString(),
    ...JSON.parse(JSON.stringify(item.colorConfig))
  };

  try {
    const res = await fetch("/api/color_presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loadedColorPresets, null, 2)
    });
    if (res.ok) {
      await populateCustomPresetsMenu();
      if (select) select.value = presetKey;
      alert(`Current look saved as "${presetName}" in images/presets/color_presets.json!`);
    } else {
      alert("Failed saving preset to disk.");
    }
  } catch (err) {
    alert("Error saving preset: " + err);
  }
}

function resetAutoCorrection() {
  // Revert curves and sliders to neutral original
  resetAllPhotoColor();
}

async function applySelectedCustomPreset() {
  const select = document.getElementById("customPresetSelect");
  const key = select ? select.value : "custom_1";
  if (!key) return;
  await applyAutoCorrect(key);
}

async function applyAutoCorrect(type) {
  const item = getActiveColorItem();
  if (!item || !item.colorConfig) return;

  if (!loadedColorPresets) {
    await fetchColorPresets();
  }

  if (!cachedHistogramData) {
    const previewImg = document.getElementById("curveModalPreviewImg");
    computeImageHistogram(previewImg);
  }
  const hist = cachedHistogramData;
  if (!hist) return;
  const total = hist.totalPixels;

  const presetDef = (loadedColorPresets && loadedColorPresets[type]) || null;

  if (type === 'tone') {
    // 1. Aggressive Dynamic Range Stretch (2% black, 98% white)
    const bpPercent = (presetDef && presetDef.black_percentile) || 0.02;
    const wpPercent = (presetDef && presetDef.white_percentile) || 0.98;
    const bp = getPercentileFromHist(hist.luma, total, bpPercent) / 255;
    const wp = getPercentileFromHist(hist.luma, total, wpPercent) / 255;
    const mp = getPercentileFromHist(hist.luma, total, 0.50) / 255;

    // Firm S-expansion on Master
    item.colorConfig.curves.master = [
      { x: 0, y: 0 },
      { x: Math.max(0.04, bp), y: 0.02 },
      { x: 0.5, y: Math.max(0.30, Math.min(0.70, 0.5 + (0.5 - mp) * 0.75)) },
      { x: Math.min(0.96, wp), y: 0.98 },
      { x: 1, y: 1 }
    ];
    item.colorConfig.contrast = (presetDef && presetDef.contrast) || 118;
    item.colorConfig.saturation = (presetDef && presetDef.saturation) || 108;
    syncSlidersFromConfig(item.colorConfig);
  } else if (type === 'color') {
    // 2. Aggressive Gray-World Neutralizer (strong 85% correction)
    const strength = (presetDef && presetDef.strength) || 0.85;
    const medR = getPercentileFromHist(hist.r, total, 0.50) / 255;
    const medG = getPercentileFromHist(hist.g, total, 0.50) / 255;
    const medB = getPercentileFromHist(hist.b, total, 0.50) / 255;

    const diffR = medG - medR;
    const diffB = medG - medB;

    item.colorConfig.curves.red = [
      { x: 0, y: 0 },
      { x: 0.25, y: Math.max(0, Math.min(1, 0.25 + diffR * strength * 0.7)) },
      { x: 0.5, y: Math.max(0, Math.min(1, 0.5 + diffR * strength)) },
      { x: 0.75, y: Math.max(0, Math.min(1, 0.75 + diffR * strength * 0.7)) },
      { x: 1, y: 1 }
    ];

    item.colorConfig.curves.blue = [
      { x: 0, y: 0 },
      { x: 0.25, y: Math.max(0, Math.min(1, 0.25 + diffB * strength * 0.7)) },
      { x: 0.5, y: Math.max(0, Math.min(1, 0.5 + diffB * strength)) },
      { x: 0.75, y: Math.max(0, Math.min(1, 0.75 + diffB * strength * 0.7)) },
      { x: 1, y: 1 }
    ];
    item.colorConfig.saturation = (presetDef && presetDef.saturation) || 110;
    syncSlidersFromConfig(item.colorConfig);
  } else if (type === 'punch') {
    // 3. Film S-Curve: Rich deep shadows, lifted highlights, punchy contrast
    if (presetDef && presetDef.curves && presetDef.curves.master) {
      item.colorConfig.curves.master = JSON.parse(JSON.stringify(presetDef.curves.master));
    } else {
      item.colorConfig.curves.master = [
        { x: 0, y: 0.02 },
        { x: 0.22, y: 0.12 },
        { x: 0.50, y: 0.50 },
        { x: 0.78, y: 0.90 },
        { x: 1, y: 0.99 }
      ];
    }
    item.colorConfig.contrast = (presetDef && presetDef.contrast) || 125;
    item.colorConfig.saturation = (presetDef && presetDef.saturation) || 118;
    item.colorConfig.gamma = (presetDef && presetDef.gamma) || 0.94;
    syncSlidersFromConfig(item.colorConfig);
  } else if (presetDef) {
    // 4. Custom preset (Custom 1, Custom 2, etc.) loaded from presets/color_presets.json
    if (presetDef.brightness !== undefined) item.colorConfig.brightness = presetDef.brightness;
    if (presetDef.contrast !== undefined) item.colorConfig.contrast = presetDef.contrast;
    if (presetDef.saturation !== undefined) item.colorConfig.saturation = presetDef.saturation;
    if (presetDef.warmth !== undefined) item.colorConfig.warmth = presetDef.warmth;
    if (presetDef.tint !== undefined) item.colorConfig.tint = presetDef.tint;
    if (presetDef.gamma !== undefined) item.colorConfig.gamma = presetDef.gamma;
    if (presetDef.curves) item.colorConfig.curves = JSON.parse(JSON.stringify(presetDef.curves));
    syncSlidersFromConfig(item.colorConfig);
  }

  updateActiveItemSvgFilter();
  applyCurrentColorToPreview();
  drawCurveCanvas();
  drawHistogram();
}
