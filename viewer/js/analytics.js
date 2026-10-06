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

  // 1. Color Wheel / Distribution
  const buckets = ["red", "orange", "yellow", "green", "blue", "purple", "monochrome"];
  const bucketCounts = buckets.map(b => catalogData.filter(d => d.color_bucket === b).length);
  const bucketColors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7", "#71717a"];

  const elColor = document.getElementById("colorWheelChart");
  if (elColor) {
    activeChartInstances.color = new Chart(elColor, {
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
  }

  // 2. Shape Complexity
  const shapeCategories = ["minimal / smooth", "moderate / structured", "dense / intricate"];
  const shapeCounts = shapeCategories.map(sc => catalogData.filter(d => d.shape_category === sc).length);

  const elShape = document.getElementById("shapeComplexityChart");
  if (elShape) {
    activeChartInstances.shape = new Chart(elShape, {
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
  }

  // 3. Orientation Breakdown (Full 5-Aspect Spectrum)
  const orientations = ["vertical", "portrait", "square", "landscape", "panoramic"];
  const orientCounts = orientations.map(o => catalogData.filter(d => (d.orientation || d.shape_sublabel || "").toLowerCase() === o).length);

  const elOrient = document.getElementById("orientationChart");
  if (elOrient) {
    activeChartInstances.orient = new Chart(elOrient, {
      type: "doughnut",
      data: {
        labels: ["Vertical", "Portrait", "Square", "Landscape", "Panoramic"],
        datasets: [{ data: orientCounts, backgroundColor: ["#3b82f6", "#ec4899", "#8b5cf6", "#6366f1", "#10b981"], borderWidth: 0 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { color: "#e5e7eb" } } }
      }
    });
  }

  // 4. Dynamic Tag & Collection Overlap (Primary Albums & Collections only)
  const excludedSubLabels = new Set([
    "vertical", "portrait", "square", "landscape", "panoramic",
    "red", "orange", "yellow", "green", "blue", "purple", "monochrome",
    "abstract", "architecture", "lowlight", "nature", "urban", "high_detail", "minimalist"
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

  // Pick top most frequent album tags/collections
  const sortedTags = Object.keys(tagFrequency)
    .sort((a, b) => tagFrequency[b] - tagFrequency[a])
    .slice(0, 10);

  const tagLabels = sortedTags.map(t => t.replace(/_/g, " ").toUpperCase());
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
}

