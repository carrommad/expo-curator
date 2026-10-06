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

  const tagList = ["exhibition_guru", "selection", "fidel", "mini"];
  const tagCounts = tagList.map(t => catalogData.filter(d => d.tags && d.tags.includes(t)).length);

  new Chart(document.getElementById("tagsChart"), {
    type: "bar",
    data: {
      labels: ["Exhibition Guru", "Selection", "Fidel", "Mini"],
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

