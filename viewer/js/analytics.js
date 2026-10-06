// ==========================================================
// CHARTS & ANALYTICS (DYNAMIC MULTI-CATALOG)
// ==========================================================
let activeChartInstances = {};

function initCharts() {
  // Destroy existing chart instances if already created
  Object.values(activeChartInstances).forEach(chart => {
    if (chart && typeof chart.destroy === "function") chart.destroy();
  });
  activeChartInstances = {};

  if (!catalogData || catalogData.length === 0) return;

  // Determine active tag filter
  const tagFilterEl = document.getElementById("analyticsTagFilter");
  const selectedTag = (tagFilterEl ? tagFilterEl.value : "all").toLowerCase().trim();

  const activeCatalog = (selectedTag === "all" || !selectedTag)
    ? catalogData
    : catalogData.filter(d => (d.tags || []).some(t => t.toLowerCase().trim() === selectedTag));

  // Update subtitle counter
  const subtextEl = document.getElementById("analyticsSubtext");
  if (subtextEl) {
    if (selectedTag === "all" || !selectedTag) {
      subtextEl.textContent = `Visual telemetry across all ${catalogData.length} images`;
    } else {
      const formattedTag = selectedTag.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      subtextEl.textContent = `Visual telemetry for "${formattedTag}" (${activeCatalog.length} of ${catalogData.length} images)`;
    }
  }

  if (activeCatalog.length === 0) return;

  // 1. Color Wheel / Distribution (Exclude 0-photo buckets)
  const allBuckets = [
    { key: "red", label: "Red", color: "#ef4444" },
    { key: "orange", label: "Orange", color: "#f97316" },
    { key: "yellow", label: "Yellow", color: "#eab308" },
    { key: "green", label: "Green", color: "#22c55e" },
    { key: "blue", label: "Blue", color: "#3b82f6" },
    { key: "purple", label: "Purple", color: "#a855f7" },
    { key: "monochrome", label: "Monochrome", color: "#71717a" }
  ];
  const activeBuckets = allBuckets
    .map(b => ({ ...b, count: activeCatalog.filter(d => d.color_bucket === b.key).length }))
    .filter(b => b.count > 0);

  const elColor = document.getElementById("colorWheelChart");
  if (elColor && activeBuckets.length > 0) {
    activeChartInstances.color = new Chart(elColor, {
      type: "polarArea",
      data: {
        labels: activeBuckets.map(b => b.label),
        datasets: [{
          data: activeBuckets.map(b => b.count),
          backgroundColor: activeBuckets.map(b => b.color),
          borderWidth: 1,
          borderColor: "#18191e"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "right", labels: { color: "#e5e7eb" } } },
        scales: { r: { grid: { color: "rgba(255,255,255,0.08)" }, ticks: { display: false } } }
      }
    });
  }

  // 2. Shape Complexity (Exclude 0-photo shapes: Horizontal, Vertical, Panoramic, Square)
  const allShapes = [
    { key: "horizontal", label: "Horizontal" },
    { key: "vertical", label: "Vertical" },
    { key: "panoramic", label: "Panoramic" },
    { key: "square", label: "Square" }
  ];

  const activeShapes = allShapes.filter(s => {
    return activeCatalog.some(d => (d.orientation || d.shape_sublabel || "").toLowerCase() === s.key);
  });

  const shapeLabels = activeShapes.map(s => s.label);
  const minCounts = activeShapes.map(s => activeCatalog.filter(d => ((d.orientation || d.shape_sublabel || "").toLowerCase() === s.key) && d.shape_category === "minimal / smooth").length);
  const modCounts = activeShapes.map(s => activeCatalog.filter(d => ((d.orientation || d.shape_sublabel || "").toLowerCase() === s.key) && d.shape_category === "moderate / structured").length);
  const denseCounts = activeShapes.map(s => activeCatalog.filter(d => ((d.orientation || d.shape_sublabel || "").toLowerCase() === s.key) && d.shape_category === "dense / intricate").length);

  const elShape = document.getElementById("shapeComplexityChart");
  if (elShape && activeShapes.length > 0) {
    activeChartInstances.shape = new Chart(elShape, {
      type: "bar",
      data: {
        labels: shapeLabels,
        datasets: [
          { label: "Minimal / Smooth", data: minCounts, backgroundColor: "#10b981", borderRadius: 4 },
          { label: "Moderate / Structured", data: modCounts, backgroundColor: "#3b82f6", borderRadius: 4 },
          { label: "Dense / Intricate", data: denseCounts, backgroundColor: "#f59e0b", borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: "top",
            labels: { color: "#e5e7eb", font: { size: 11 }, boxWidth: 12, padding: 8 }
          }
        },
        scales: {
          x: { stacked: true, ticks: { color: "#9ca3af" }, grid: { display: false } },
          y: { stacked: true, ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.08)" } }
        }
      }
    });
  }

  // 3. Orientation Breakdown (Exclude 0-photo orientations: Horizontal, Vertical, Panoramic, Square)
  const allOrients = [
    { key: "horizontal", label: "Horizontal", color: "#3b82f6" },
    { key: "vertical", label: "Vertical", color: "#ec4899" },
    { key: "panoramic", label: "Panoramic", color: "#10b981" },
    { key: "square", label: "Square", color: "#8b5cf6" }
  ];
  const activeOrients = allOrients
    .map(o => ({ ...o, count: activeCatalog.filter(d => (d.orientation || d.shape_sublabel || "").toLowerCase() === o.key).length }))
    .filter(o => o.count > 0);

  const elOrient = document.getElementById("orientationChart");
  if (elOrient && activeOrients.length > 0) {
    activeChartInstances.orient = new Chart(elOrient, {
      type: "doughnut",
      data: {
        labels: activeOrients.map(o => o.label),
        datasets: [{
          data: activeOrients.map(o => o.count),
          backgroundColor: activeOrients.map(o => o.color),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { color: "#e5e7eb" } } }
      }
    });
  }

  // 4. Dynamic Tag & Collection Overlap (Primary Albums & Collections with >0 photos)
  const excludedSubLabels = new Set([
    "vertical", "horizontal", "panoramic", "square", "portrait", "landscape",
    "red", "orange", "yellow", "green", "blue", "purple", "monochrome",
    "abstract", "architecture", "lowlight", "nature", "urban", "high_detail", "minimalist"
  ]);

  const tagFrequency = {};
  activeCatalog.forEach(d => {
    (d.tags || []).forEach(t => {
      const cleanTag = t.toLowerCase().trim();
      if (!excludedSubLabels.has(cleanTag)) {
        tagFrequency[cleanTag] = (tagFrequency[cleanTag] || 0) + 1;
      }
    });
  });

  const sortedTags = Object.keys(tagFrequency)
    .filter(t => tagFrequency[t] > 0)
    .sort((a, b) => tagFrequency[b] - tagFrequency[a])
    .slice(0, 10);

  const tagLabels = sortedTags.map(t => t.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()));
  const tagCounts = sortedTags.map(t => tagFrequency[t]);

  const elTags = document.getElementById("tagsChart");
  if (elTags) {
    activeChartInstances.tags = new Chart(elTags, {
      type: "bar",
      data: {
        labels: tagLabels.length ? tagLabels : ["No Tags"],
        datasets: [{ label: "Tagged Photos", data: tagCounts.length ? tagCounts : [0], backgroundColor: "#f59e0b", borderRadius: 6 }]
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

  // 5. Scene & Subject Breakdown (Exclude 0-photo scenes)
  const allScenes = [
    { key: "urban", label: "Urban", color: "#3b82f6" },
    { key: "architecture", label: "Architecture", color: "#8b5cf6" },
    { key: "abstract", label: "Abstract", color: "#ec4899" },
    { key: "nature", label: "Nature", color: "#10b981" },
    { key: "lowlight", label: "Lowlight", color: "#6366f1" },
    { key: "people", label: "People", color: "#f97316" }
  ];

  const activeScenes = allScenes.map(s => ({
    ...s,
    count: activeCatalog.filter(d => {
      if (d.tags && d.tags.includes(s.key)) return true;
      if (d.sub_labels && d.sub_labels.scenes && d.sub_labels.scenes.includes(s.key)) return true;
      return false;
    }).length
  })).filter(s => s.count > 0);

  const elScene = document.getElementById("sceneSubjectChart");
  if (elScene && activeScenes.length > 0) {
    activeChartInstances.scene = new Chart(elScene, {
      type: "bar",
      data: {
        labels: activeScenes.map(s => s.label),
        datasets: [{
          label: "Photos",
          data: activeScenes.map(s => s.count),
          backgroundColor: activeScenes.map(s => s.color),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.08)" } },
          y: { ticks: { color: "#9ca3af" }, grid: { display: false } }
        }
      }
    });
  }

  // 6. Exposure & Tonal Key Distribution (Low-Key to High-Key Spectrum)
  const tonalTiers = [
    { label: "Low-Key (<25%)", min: 0.0, max: 0.25, color: "#475569" },
    { label: "Dark Tones (25-45%)", min: 0.25, max: 0.45, color: "#64748b" },
    { label: "Balanced Midtones (45-65%)", min: 0.45, max: 0.65, color: "#3b82f6" },
    { label: "Light Tones (65-85%)", min: 0.65, max: 0.85, color: "#38bdf8" },
    { label: "High-Key (>85%)", min: 0.85, max: 1.01, color: "#f1f5f9" }
  ];

  const activeTiers = tonalTiers.map(t => ({
    ...t,
    count: activeCatalog.filter(d => {
      const b = (d.dominant_value !== undefined ? d.dominant_value : d.mean_brightness) || 0;
      return b >= t.min && b < t.max;
    }).length
  })).filter(t => t.count > 0);

  const elTonal = document.getElementById("tonalExposureChart");
  if (elTonal && activeTiers.length > 0) {
    activeChartInstances.tonal = new Chart(elTonal, {
      type: "bar",
      data: {
        labels: activeTiers.map(t => t.label),
        datasets: [{
          label: "Photos",
          data: activeTiers.map(t => t.count),
          backgroundColor: activeTiers.map(t => t.color),
          borderRadius: 6
        }]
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

  // 7. Color Saturation & Vibrancy Profile (Muted to Ultra-Vibrant Spectrum)
  const elSatVib = document.getElementById("saturationVibrancyChart");
  if (elSatVib && activeCatalog.length > 0) {
    const vibrancyTiers = [
      { key: "grayscale", label: "Monochrome / Grayscale (<5%)", min: 0.0, max: 0.05, color: "#64748b" },
      { key: "muted", label: "Subtle / Muted (5–25%)", min: 0.05, max: 0.25, color: "#a1a1aa" },
      { key: "balanced", label: "Balanced Natural (25–50%)", min: 0.25, max: 0.50, color: "#38bdf8" },
      { key: "rich", label: "Deep Rich (50–75%)", min: 0.50, max: 0.75, color: "#818cf8" },
      { key: "vibrant", label: "High Vibrancy (>75%)", min: 0.75, max: 1.01, color: "#f43f5e" }
    ];

    const activeTiers = vibrancyTiers.map(t => ({
      ...t,
      count: activeCatalog.filter(d => {
        const sat = (d.dominant_saturation !== undefined ? d.dominant_saturation : 0.4);
        return sat >= t.min && sat < t.max;
      }).length
    })).filter(t => t.count > 0);

    activeChartInstances.saturation = new Chart(elSatVib, {
      type: "bar",
      data: {
        labels: activeTiers.map(t => t.label),
        datasets: [{
          label: "Photos",
          data: activeTiers.map(t => t.count),
          backgroundColor: activeTiers.map(t => t.color),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#9ca3af", font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.08)" } }
        }
      }
    });
  }

  // 8. Curatorial Strategy Composition (Saved Sets & Generation Strategy Breakdown)
  const elStrategy = document.getElementById("curatorialStrategyChart");
  if (elStrategy) {
    const strategies = [
      { key: "chromatic", label: "Chromatic Gradient", color: "#3b82f6" },
      { key: "monochrome", label: "Monochrome Tonal", color: "#71717a" },
      { key: "contrast", label: "Color Contrast", color: "#ef4444" },
      { key: "shape", label: "Shape Symmetry", color: "#10b981" },
      { key: "random", label: "Dynamic Eclectic", color: "#f59e0b" }
    ];

    const strategyCounts = {};
    const setsPool = (typeof savedSets !== "undefined" && savedSets.length > 0) ? savedSets : (typeof currentSets !== "undefined" ? currentSets : []);
    setsPool.forEach(s => {
      const st = s.strategy || "chromatic";
      strategyCounts[st] = (strategyCounts[st] || 0) + 1;
    });

    const activeStrategies = strategies.map(st => ({
      ...st,
      count: strategyCounts[st.key] || 0
    })).filter(st => st.count > 0);

    const stratLabels = activeStrategies.length > 0 ? activeStrategies.map(st => st.label) : strategies.map(st => st.label);
    const stratCounts = activeStrategies.length > 0 ? activeStrategies.map(st => st.count) : [1, 1, 1, 1, 1];
    const stratColors = activeStrategies.length > 0 ? activeStrategies.map(st => st.color) : strategies.map(st => st.color);

    activeChartInstances.strategy = new Chart(elStrategy, {
      type: "doughnut",
      data: {
        labels: stratLabels,
        datasets: [{
          data: stratCounts,
          backgroundColor: stratColors,
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: "#e5e7eb", font: { size: 10 }, boxWidth: 10, padding: 6 }
          }
        }
      }
    });
  }
}

