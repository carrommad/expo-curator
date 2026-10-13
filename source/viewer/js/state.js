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
  fontFamilyTitle: "'Courier Prime', monospace",
  fontFamilyBody: "'Courier Prime', monospace",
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
    populateDynamicTagDropdowns();
    generateSets();
    renderSavedSetsUI();
    renderSavedCanvasesUI();
    renderGallery();

    // Initialize initial 2-page canvases
    initInitialCanvases();
    renderCanvasesUI();

    // Restore panel display modes (Large, Small, List)
    loadSavedPanelDisplayModes();

    // Restore active tab or modal from URL query params, hash or localStorage
    const urlParams = new URLSearchParams(window.location.search);
    const paramTab = urlParams.get("tab");
    const paramMode = urlParams.get("mode");
    if (paramMode) {
      setGlobalDisplayMode(paramMode);
    }
    const hash = window.location.hash ? window.location.hash.replace("#", "") : "";
    let savedWallSet = localStorage.getItem("curator_active_wall_set");
    let activeTab = "museum";

    if (paramTab) {
      activeTab = paramTab;
    } else if (hash.startsWith("wall:")) {
      savedWallSet = decodeURIComponent(hash.substring(5));
      activeTab = localStorage.getItem("curator_active_tab") || "museum";
    } else if (hash === "saved" || hash === "savedSets") {
      activeTab = "savedSets";
    } else if (hash) {
      activeTab = hash;
    } else {
      activeTab = localStorage.getItem("curator_active_tab") || "museum";
    }

    if (activeTab === "saved") activeTab = "savedSets";

    if (activeTab) {
      switchTab(activeTab);
    }

    // Auto-restore Exhibition Wall Studio if user reloads while inside it
    if (savedWallSet) {
      setTimeout(() => {
        // 1. Search savedSets first
        let targetSet = savedSets && savedSets.find(s => s.name === savedWallSet || s.suggestedName === savedWallSet || s.id === savedWallSet);
        
        // 2. If saved wall layout exists with items, reconstruct set object
        if (!targetSet && savedWalls) {
          const wall = savedWalls.find(w => w.setName === savedWallSet || w.id === savedWallSet);
          if (wall && wall.items) {
            targetSet = {
              name: wall.setName,
              images: wall.items.map(it => ({ file_name: it.file_name, rotation: it.rotation || 0 }))
            };
          }
        }

        // 3. Fallback to live suggestions in currentSets
        if (!targetSet && currentSets) {
          targetSet = currentSets.find(s => s.name === savedWallSet || s.suggestedName === savedWallSet || s.id === savedWallSet);
        }

        if (targetSet && typeof openExhibitionWallForSet === "function") {
          openExhibitionWallForSet(targetSet, 0);
        }
      }, 150);
    }
  } catch (err) {
    console.error("Initialization error:", err);
  }
}

// ==========================================================
// VIEW MODES: LARGE, SMALL (GRID), LIST (GLOBAL NAV BAR)
// ==========================================================
let currentGlobalViewMode = "large";

const panelContainerIds = {
  museum: "setsContainer",
  saved: "savedSetsContainer",
  savedSets: "savedSetsContainer",
  booklet: "canvasesContainer",
  savedCanvases: "savedCanvasesContainer",
  analytics: "analyticsCardsGrid",
  gallery: "galleryContainer"
};

function getActiveTabKey() {
  return localStorage.getItem("curator_active_tab") || "museum";
}

function setGlobalDisplayMode(mode) {
  currentGlobalViewMode = mode;
  const activeTab = getActiveTabKey();
  
  // Apply to active panel container
  const containerId = panelContainerIds[activeTab];
  if (containerId) {
    const container = document.getElementById(containerId);
    if (container) {
      container.classList.remove("view-mode-large", "view-mode-small", "view-mode-list");
      container.classList.add(`view-mode-${mode}`);
    }
  }

  // Also apply across all panel containers for instant consistency
  Object.values(panelContainerIds).forEach(cId => {
    const c = document.getElementById(cId);
    if (c) {
      c.classList.remove("view-mode-large", "view-mode-small", "view-mode-list");
      c.classList.add(`view-mode-${mode}`);
    }
  });

  // Trigger resize and legend update on active chart instances if switching mode
  if (typeof activeChartInstances !== "undefined") {
    setTimeout(() => {
      if (activeChartInstances.color && activeChartInstances.color.options && activeChartInstances.color.options.plugins) {
        activeChartInstances.color.options.plugins.legend.display = (mode === "large");
        activeChartInstances.color.update();
      }
      Object.values(activeChartInstances).forEach(chart => {
        if (chart && typeof chart.resize === "function") chart.resize();
      });
    }, 50);
  }

  // Update top nav toggle active button
  const globalNav = document.getElementById("globalNavViewToggles");
  if (globalNav) {
    globalNav.querySelectorAll("button").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-mode") === mode);
    });
  }

  try {
    localStorage.setItem("curator_global_view_mode", mode);
  } catch (e) {}
}

function scrollToItemInLargeView(tabKey, elementId) {
  switchTab(tabKey);
  setGlobalDisplayMode("large");
  setTimeout(() => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.style.transition = "box-shadow 0.3s ease";
      el.style.boxShadow = "0 0 0 3px var(--accent-primary), 0 16px 45px rgba(0, 0, 0, 0.7)";
      setTimeout(() => {
        el.style.boxShadow = "";
      }, 1500);
    }
  }, 100);
}

function loadSavedPanelDisplayModes() {
  const savedMode = localStorage.getItem("curator_global_view_mode") || "large";
  setGlobalDisplayMode(savedMode);
}

function populateDynamicTagDropdowns() {
  // Known sub-labels to exclude from the primary Tag Filter (they belong in Label / Sub-label filter)
  const excludedSubLabels = new Set([
    "vertical", "horizontal", "panoramic", "square", "portrait", "landscape",
    "red", "orange", "yellow", "green", "blue", "purple", "monochrome",
    "abstract", "architecture", "lowlight", "nature", "urban", "high_detail", "minimalist",
    "sony", "panasonic", "analog"
  ]);

  const tagFrequency = {};
  catalogData.forEach(d => {
    (d.tags || []).forEach(t => {
      const cleanTag = t.toLowerCase().trim();
      if (!excludedSubLabels.has(cleanTag)) {
        tagFrequency[cleanTag] = (tagFrequency[cleanTag] || 0) + 1;
      }
    });
  });

  const sortedTags = Object.keys(tagFrequency).sort((a, b) => a.localeCompare(b));

  // Populate Photo Sets dropdown
  const setFilterTag = document.getElementById("setFilterTag");
  if (setFilterTag) {
    const currentVal = setFilterTag.value || "all";
    let html = `<option value="all">All Tags (${catalogData.length})</option>`;
    sortedTags.forEach(tag => {
      const label = tag.replace(/_/g, " ");
      const count = tagFrequency[tag];
      html += `<option value="${tag}">${label.charAt(0).toUpperCase() + label.slice(1)} (${count})</option>`;
    });
    setFilterTag.innerHTML = html;
    if (sortedTags.includes(currentVal)) {
      setFilterTag.value = currentVal;
    }
  }

  // Populate Gallery dropdown
  const galleryTagFilter = document.getElementById("galleryTagFilter");
  if (galleryTagFilter) {
    const currentVal = galleryTagFilter.value || "all";
    let html = `<option value="all">All Tags (${catalogData.length})</option>`;
    sortedTags.forEach(tag => {
      const label = tag.replace(/_/g, " ");
      const count = tagFrequency[tag];
      html += `<option value="${tag}">${label.charAt(0).toUpperCase() + label.slice(1)} (${count})</option>`;
    });
    galleryTagFilter.innerHTML = html;
    if (sortedTags.includes(currentVal)) {
      galleryTagFilter.value = currentVal;
    }
  }

  // Populate Analytics dropdown
  const analyticsTagFilter = document.getElementById("analyticsTagFilter");
  if (analyticsTagFilter) {
    const currentVal = analyticsTagFilter.value || "all";
    let html = `<option value="all">All Tags (${catalogData.length})</option>`;
    sortedTags.forEach(tag => {
      const label = tag.replace(/_/g, " ");
      const count = tagFrequency[tag];
      html += `<option value="${tag}">${label.charAt(0).toUpperCase() + label.slice(1)} (${count})</option>`;
    });
    analyticsTagFilter.innerHTML = html;
    if (sortedTags.includes(currentVal)) {
      analyticsTagFilter.value = currentVal;
    }
  }
}

function renderStats() {
  document.getElementById("statTotal").textContent = catalogData.length;
  const galCount = document.getElementById("tabGalleryCount");
  if (galCount) galCount.textContent = catalogData.length;
  document.getElementById("statSaved").textContent = savedSets.length;
  document.getElementById("tabSavedCount").textContent = savedSets.length;
  document.getElementById("statSavedCanvases").textContent = savedCanvases.length;
  document.getElementById("tabSavedCanvasesCount").textContent = savedCanvases.length;
}

let savedCanvasesDirty = true;
let savedSetsDirty = true;

// Tab Switching with persistence & instant non-blocking transitions
function switchTab(tab) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));

  if (tab === "booklet") {
    document.getElementById("tabBookletBtn").classList.add("active");
    document.getElementById("viewBooklet").classList.add("active");
    if (typeof syncUnsavedSetsToDraftCanvases === 'function') {
      syncUnsavedSetsToDraftCanvases();
    }
    renderCanvasesUI();
  } else if (tab === "savedCanvases") {
    document.getElementById("tabSavedCanvasesBtn").classList.add("active");
    document.getElementById("viewSavedCanvases").classList.add("active");
    renderSavedCanvasesUI();
    savedCanvasesDirty = false;
  } else if (tab === "museum") {
    document.getElementById("tabMuseumBtn").classList.add("active");
    document.getElementById("viewMuseum").classList.add("active");
  } else if (tab === "saved" || tab === "savedSets") {
    tab = "savedSets";
    document.getElementById("tabSavedBtn").classList.add("active");
    document.getElementById("viewSaved").classList.add("active");
    renderSavedSetsUI();
    savedSetsDirty = false;
  } else if (tab === "analytics") {
    document.getElementById("tabAnalyticsBtn").classList.add("active");
    document.getElementById("viewAnalytics").classList.add("active");
    if (!chartsInitialized) {
      requestAnimationFrame(() => {
        initCharts();
        chartsInitialized = true;
      });
    }
  } else if (tab === "gallery") {
    document.getElementById("tabGalleryBtn").classList.add("active");
    document.getElementById("viewGallery").classList.add("active");
  }

  // Persist current tab
  try {
    localStorage.setItem("curator_active_tab", tab);
    if (history.replaceState) {
      history.replaceState(null, null, "#" + tab);
    }
  } catch (e) {
    // ignore storage restrictions
  }
}

// ==========================================================
// METADATA INSPECTOR MODAL
// ==========================================================
let currentMetadataPayload = { title: "", jsonText: "", filename: "" };

function openMetadataModal(title, dataObj, filename) {
  const jsonText = JSON.stringify(dataObj, null, 2);
  currentMetadataPayload = { title, jsonText, filename };

  document.getElementById("metadataModalTitle").textContent = `📋 ${title}`;
  document.getElementById("metadataModalCode").textContent = jsonText;
  const modal = document.getElementById("metadataModal");
  modal.style.display = "flex";
  modal.classList.add("active");
}

function closeMetadataModal(e) {
  if (e && e.target && e.target.classList && e.target.classList.contains("modal-card")) return;
  const modal = document.getElementById("metadataModal");
  modal.style.display = "none";
  modal.classList.remove("active");
}

function copyMetadataJson() {
  if (!currentMetadataPayload.jsonText) return;
  navigator.clipboard.writeText(currentMetadataPayload.jsonText).then(() => {
    alert("Metadata JSON copied to clipboard!");
  }).catch(err => {
    console.error("Clipboard copy failed:", err);
  });
}

function downloadMetadataJson() {
  if (!currentMetadataPayload.jsonText) return;
  const blob = new Blob([currentMetadataPayload.jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = currentMetadataPayload.filename || "metadata.json";
  a.click();
}

// ==========================================================
// BACKGROUND WATCHDOG HEARTBEAT & APPLICATION EXIT
// ==========================================================
function sendWatchdogHeartbeat() {
  fetch("/api/heartbeat").catch(() => {});
}

// Ping backend every 4 seconds to keep server alive while tab is open
setInterval(sendWatchdogHeartbeat, 4000);
sendWatchdogHeartbeat();

async function handleAppExit() {
  if (!confirm("Do you want to stop the Curator background server and close the app?")) {
    return;
  }
  const btn = document.getElementById("exitAppBtn");
  if (btn) {
    btn.textContent = "⏳ Stopping...";
    btn.disabled = true;
  }

  // Trigger shutdown with short timeout so UI transitions immediately even if server drops socket
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1500);

  try {
    await fetch("/api/shutdown", {
      method: "POST",
      signal: controller.signal
    });
  } catch (err) {
    console.warn("Shutdown signal delivered / server stopped:", err);
  } finally {
    clearTimeout(timeoutId);
    document.body.innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; background:#0b0f19; color:#f8fafc; font-family:'Plus Jakarta Sans',sans-serif; text-align:center; padding:2rem;">
        <div style="font-size:3rem; margin-bottom:1rem;">✅</div>
        <h2 style="font-size:1.75rem; margin-bottom:0.5rem; font-weight:700;">Curator App Stopped</h2>
        <p style="color:#94a3b8; font-size:1rem; max-width:400px; line-height:1.5;">The background process has exited cleanly. You can now close this browser tab.</p>
      </div>
    `;
    setTimeout(() => {
      window.close();
    }, 800);
  }
}

// ==========================================================
// 3-STAR PICTURE RATING SYSTEM
// ==========================================================
async function setPictureRating(filename, starCount, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }

  // Find image in catalogData
  const item = catalogData.find(d => d.file_name === filename);
  const currentRating = item && typeof item.rating === "number" ? item.rating : 0;
  
  // Toggle: if clicking the active star rating, unrate it to 0
  const newRating = currentRating === starCount ? 0 : starCount;

  // Optimistically update in catalogData
  if (item) {
    item.rating = newRating;
  }

  // Also update any matching item references across currentSets
  if (typeof currentSets !== "undefined" && Array.isArray(currentSets)) {
    currentSets.forEach(s => {
      (s.images || []).forEach(img => {
        if (img.file_name === filename) img.rating = newRating;
      });
    });
  }

  // Update DOM elements for this picture across all active views
  updatePictureRatingDOM(filename, newRating);

  try {
    const res = await fetch("/api/rate_picture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file_name: filename, rating: newRating })
    });
    const result = await res.json();
    if (result.status !== "ok") {
      console.warn("Rating save warning:", result);
    }
  } catch (err) {
    console.error("Failed to persist picture rating:", err);
  }
}

function updatePictureRatingDOM(filename, rating) {
  const widgets = document.querySelectorAll(`[data-rating-for="${CSS.escape(filename)}"]`);
  widgets.forEach(widget => {
    widget.setAttribute("data-current-rating", rating);
    const stars = widget.querySelectorAll(".rating-star");
    stars.forEach((star, idx) => {
      const starLevel = idx + 1;
      if (starLevel <= rating) {
        star.classList.add("active");
        star.textContent = "★";
      } else {
        star.classList.remove("active");
        star.textContent = "☆";
      }
    });
  });
}

function renderStarRatingWidget(filename, rating = 0, sizeClass = "") {
  const r = typeof rating === "number" ? rating : 0;
  return `
    <div class="star-rating-widget ${sizeClass}" data-rating-for="${filename}" data-current-rating="${r}" onclick="event.stopPropagation();" title="Rate picture (1-3 stars)">
      <span class="rating-star ${r >= 1 ? 'active' : ''}" data-star="1" onclick="setPictureRating('${filename}', 1, event)" title="1 Star">${r >= 1 ? '★' : '☆'}</span>
      <span class="rating-star ${r >= 2 ? 'active' : ''}" data-star="2" onclick="setPictureRating('${filename}', 2, event)" title="2 Stars">${r >= 2 ? '★' : '☆'}</span>
      <span class="rating-star ${r >= 3 ? 'active' : ''}" data-star="3" onclick="setPictureRating('${filename}', 3, event)" title="3 Stars">${r >= 3 ? '★' : '☆'}</span>
    </div>
  `;
}



