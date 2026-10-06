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
    generateSets();
    renderSavedSetsUI();
    renderSavedCanvasesUI();
    renderGallery();

    // Initialize initial 2-page canvases
    initInitialCanvases();
    renderCanvasesUI();

    // Restore active tab from URL hash or localStorage
    const hashTab = window.location.hash ? window.location.hash.replace("#", "") : "";
    const savedTab = hashTab || localStorage.getItem("curator_active_tab");
    if (savedTab) {
      switchTab(savedTab);
    }
  } catch (err) {
    console.error("Initialization error:", err);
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

// Tab Switching with persistence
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

