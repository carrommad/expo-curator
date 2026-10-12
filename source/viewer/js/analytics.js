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
    const isLargeMode = (typeof currentGlobalViewMode !== "undefined" && currentGlobalViewMode === "large");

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
        plugins: {
          legend: {
            display: isLargeMode,
            position: "right",
            labels: { color: "#e5e7eb", font: { size: 11 }, boxWidth: 14, padding: 8 }
          },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.label}: ${context.raw} photos`
            }
          }
        },
        scales: {
          r: {
            grid: { color: "rgba(255,255,255,0.08)" },
            ticks: {
              display: true,
              color: "#9ca3af",
              backdropColor: "transparent",
              font: { size: 9 },
              z: 10
            }
          }
        }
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
    "abstract", "architecture", "lowlight", "nature", "urban", "high_detail", "minimalist",
    "sony", "panasonic", "analog"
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

  // 6. Shot Configuration Distribution (Aperture & Focal Length)
  const elShotConfig = document.getElementById("shotConfigChart");
  if (elShotConfig) {
    const apertureBuckets = [
      { label: "f/1.4 - f/2.8", min: 0, max: 2.85 },
      { label: "f/3.2 - f/4.5", min: 2.85, max: 4.55 },
      { label: "f/5.0 - f/6.3", min: 4.55, max: 6.35 },
      { label: "f/7.1 - f/9.0", min: 6.35, max: 9.05 },
      { label: "f/10 - f/16", min: 9.05, max: 16.05 },
      { label: "f/18 - f/36+", min: 16.05, max: 999.0 }
    ];

    const activeApertureBuckets = apertureBuckets.map(b => {
      const photos = activeCatalog.filter(d => d.f_number !== undefined && d.f_number !== null && d.f_number >= b.min && d.f_number < b.max);
      return {
        ...b,
        count: photos.length,
        wideCount: photos.filter(d => (d.focal_length || 0) < 35).length,
        standardCount: photos.filter(d => (d.focal_length || 0) >= 35 && (d.focal_length || 0) <= 70).length,
        teleCount: photos.filter(d => (d.focal_length || 0) > 70).length
      };
    }).filter(b => b.count > 0);

    const labels = activeApertureBuckets.length > 0 ? activeApertureBuckets.map(b => b.label) : apertureBuckets.map(b => b.label);
    const wideData = activeApertureBuckets.map(b => b.wideCount);
    const standardData = activeApertureBuckets.map(b => b.standardCount);
    const teleData = activeApertureBuckets.map(b => b.teleCount);

    activeChartInstances.shotConfig = new Chart(elShotConfig, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          { label: "Wide (<35mm)", data: wideData, backgroundColor: "#38bdf8", borderRadius: 4 },
          { label: "Standard (35-70mm)", data: standardData, backgroundColor: "#3b82f6", borderRadius: 4 },
          { label: "Telephoto (>70mm)", data: teleData, backgroundColor: "#a855f7", borderRadius: 4 }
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

  // 7. Time of Day Breakdown (24-Hour Continuous Diurnal Capture Curve)
  const elTimeOfDay = document.getElementById("timeOfDayChart");
  if (elTimeOfDay) {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const hourLabels = hours.map(h => `${String(h).padStart(2, "0")}:00`);
    const hourCounts = hours.map(h => activeCatalog.filter(d => d.hour_taken === h).length);

    // Create custom diurnal continuous gradient: Night (indigo) -> Dawn/Sunrise (amber) -> Midday (cyan) -> Golden Hour (orange) -> Dusk/Night (purple)
    const ctx = elTimeOfDay.getContext("2d");
    let gradientFill = "rgba(59, 130, 246, 0.2)";
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, elTimeOfDay.width || 400, 0);
      g.addColorStop(0.0, "rgba(99, 102, 241, 0.25)");   // 00:00 Night
      g.addColorStop(0.25, "rgba(245, 158, 11, 0.25)");  // 06:00 Dawn
      g.addColorStop(0.50, "rgba(56, 189, 248, 0.3)");   // 12:00 Midday
      g.addColorStop(0.75, "rgba(249, 115, 22, 0.3)");   // 18:00 Golden hour
      g.addColorStop(1.0, "rgba(129, 140, 248, 0.25)");  // 23:00 Night
      gradientFill = g;
    }

    activeChartInstances.timeOfDay = new Chart(elTimeOfDay, {
      type: "line",
      data: {
        labels: hourLabels,
        datasets: [{
          label: "Photos Taken",
          data: hourCounts,
          borderColor: "#38bdf8",
          backgroundColor: gradientFill,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#38bdf8",
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => `${items[0].label} – ${String(Number(items[0].label.split(":")[0]) + 1).padStart(2, "0")}:00`,
              label: (context) => ` ${context.parsed.y} photos captured`
            }
          }
        },
        scales: {
          x: {
            ticks: {
              color: "#9ca3af",
              font: { size: 10 },
              maxTicksLimit: 12,
              callback: function (val, index) {
                return index % 2 === 0 ? hourLabels[index] : "";
              }
            },
            grid: { display: false }
          },
          y: {
            ticks: { color: "#9ca3af", precision: 0 },
            grid: { color: "rgba(255,255,255,0.08)" }
          }
        }
      }
    });
  }

  // 8. Capture Timeline & Dates (Monthly Session Timeline)
  const elTimeline = document.getElementById("captureTimelineChart");
  if (elTimeline) {
    const dateCounts = {};
    activeCatalog.forEach(d => {
      if (d.year_month) {
        dateCounts[d.year_month] = (dateCounts[d.year_month] || 0) + 1;
      } else if (d.date_taken) {
        const ym = d.date_taken.slice(0, 7);
        dateCounts[ym] = (dateCounts[ym] || 0) + 1;
      }
    });

    const sortedMonths = Object.keys(dateCounts).sort();
    const timelineLabels = sortedMonths.map(ym => {
      const [y, m] = ym.split("-");
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const mIdx = parseInt(m, 10) - 1;
      return `${monthNames[mIdx] || m} ${y}`;
    });
    const timelineCounts = sortedMonths.map(ym => dateCounts[ym]);

    activeChartInstances.timeline = new Chart(elTimeline, {
      type: "line",
      data: {
        labels: timelineLabels.length > 0 ? timelineLabels : ["No Date Data"],
        datasets: [{
          label: "Images Captured",
          data: timelineCounts.length > 0 ? timelineCounts : [0],
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.15)",
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: "#10b981",
          pointHoverRadius: 6,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.parsed.y} photos`
            }
          }
        },
        scales: {
          x: { ticks: { color: "#9ca3af", font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: "#9ca3af", grid: { color: "rgba(255,255,255,0.08)" } } }
        }
      }
    });
  }

  // 9. Camera & Medium Breakdown (Doughnut)
  const elCamera = document.getElementById("cameraHardwareChart");
  if (elCamera) {
    const camCounts = {};
    activeCatalog.forEach(d => {
      let label = "Analog";
      if (d.camera_make || d.camera_model) {
        let make = (d.camera_make || "").trim();
        let model = (d.camera_model || "").trim();
        // Standardize common camera make capitalization
        if (make.toUpperCase() === "SONY") make = "Sony";
        else if (make.toUpperCase() === "PANASONIC") make = "Panasonic";
        else if (make) make = make.charAt(0).toUpperCase() + make.slice(1).toLowerCase();
        label = `${make} ${model}`.trim();
      } else if (d.camera_tag) {
        if (d.camera_tag.toLowerCase() === "sony") label = "Sony";
        else if (d.camera_tag.toLowerCase() === "panasonic") label = "Panasonic";
        else if (d.camera_tag.toLowerCase() === "analog") label = "Analog";
        else label = d.camera_tag.charAt(0).toUpperCase() + d.camera_tag.slice(1);
      } else if (d.tags) {
        if (d.tags.includes("sony")) label = "Sony";
        else if (d.tags.includes("panasonic")) label = "Panasonic";
        else if (d.tags.includes("analog")) label = "Analog";
      }
      camCounts[label] = (camCounts[label] || 0) + 1;
    });

    const sortedCams = Object.keys(camCounts).sort((a, b) => camCounts[b] - camCounts[a]);
    const camPalette = ["#3b82f6", "#06b6d4", "#f59e0b", "#ec4899", "#8b5cf6", "#10b981", "#64748b"];

    activeChartInstances.camera = new Chart(elCamera, {
      type: "doughnut",
      data: {
        labels: sortedCams.length > 0 ? sortedCams : ["No Camera Data"],
        datasets: [{
          data: sortedCams.length > 0 ? sortedCams.map(c => camCounts[c]) : [1],
          backgroundColor: sortedCams.map((_, i) => camPalette[i % camPalette.length]),
          borderColor: "#0f172a",
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "right",
            labels: { color: "#e2e8f0", font: { size: 11, family: "Plus Jakarta Sans" } }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.raw} photos`
            }
          }
        }
      }
    });
  }

  // 10. Curatorial Star Rating Distribution (Bar)
  const elStar = document.getElementById("starRatingChart");
  if (elStar) {
    const starCounts = { "★★★": 0, "★★☆": 0, "★☆☆": 0, "Unrated": 0 };
    activeCatalog.forEach(d => {
      const r = typeof d.rating === "number" ? d.rating : (typeof d.star_rating === "number" ? d.star_rating : 0);
      if (r === 3) starCounts["★★★"]++;
      else if (r === 2) starCounts["★★☆"]++;
      else if (r === 1) starCounts["★☆☆"]++;
      else starCounts["Unrated"]++;
    });

    const starLabels = ["★★★", "★★☆", "★☆☆", "Unrated"];
    const starColors = ["#eab308", "#fbbf24", "#fde047", "#475569"];

    activeChartInstances.stars = new Chart(elStar, {
      type: "bar",
      data: {
        labels: starLabels,
        datasets: [{
          label: "Classified Photos",
          data: starLabels.map(s => starCounts[s]),
          backgroundColor: starColors,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y} photos`
            }
          }
        },
        scales: {
          x: { ticks: { color: "#e2e8f0", font: { size: 12, weight: "bold" } }, grid: { display: false } },
          y: { ticks: { color: "#9ca3af", grid: { color: "rgba(255,255,255,0.08)" } } }
        }
      }
    });
  }

  // 11. ISO Sensitivity & Light Tier (Bar Chart)
  const elIso = document.getElementById("isoExposureChart");
  if (elIso) {
    const isoBins = {
      "Base (≤100)": 0,
      "Day (200-400)": 0,
      "Golden (800-1600)": 0,
      "Lowlight (3200+)": 0,
      "Unknown / Analog": 0,
    };

    activeCatalog.forEach(d => {
      const iso = typeof d.iso === "number" ? d.iso : parseInt(d.iso);
      if (isNaN(iso) || iso <= 0) {
        isoBins["Unknown / Analog"]++;
      } else if (iso <= 100) {
        isoBins["Base (≤100)"]++;
      } else if (iso <= 400) {
        isoBins["Day (200-400)"]++;
      } else if (iso <= 1600) {
        isoBins["Golden (800-1600)"]++;
      } else {
        isoBins["Lowlight (3200+)"]++;
      }
    });

    const isoLabels = Object.keys(isoBins);
    const isoColors = ["#38bdf8", "#34d399", "#fbbf24", "#f43f5e", "#64748b"];

    activeChartInstances.iso = new Chart(elIso, {
      type: "bar",
      data: {
        labels: isoLabels,
        datasets: [{
          label: "Photos",
          data: isoLabels.map(k => isoBins[k]),
          backgroundColor: isoColors,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y} photos (${ctx.label})`
            }
          }
        },
        scales: {
          x: { ticks: { color: "#cbd5e1", font: { size: 10, family: "Plus Jakarta Sans" } }, grid: { display: false } },
          y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" } }
        }
      }
    });
  }

  // 12. Color Temperature & Chromatic Harmony (Doughnut Chart)
  const elTemp = document.getElementById("colorTemperatureChart");
  if (elTemp) {
    const tempCounts = {
      "Warm Tones (Red/Gold)": 0,
      "Cool Tones (Blue/Cyan)": 0,
      "Earthy / Green": 0,
      "Monochrome / B&W": 0,
    };

    activeCatalog.forEach(d => {
      if (d.is_monochrome) {
        tempCounts["Monochrome / B&W"]++;
      } else {
        const hue = typeof d.dominant_hue === "number" ? d.dominant_hue : (typeof d.mean_hue === "number" ? d.mean_hue : 0);
        if (hue >= 180 && hue <= 270) {
          tempCounts["Cool Tones (Blue/Cyan)"]++;
        } else if (hue >= 75 && hue < 180) {
          tempCounts["Earthy / Green"]++;
        } else {
          // 0-75 (Red/Orange/Yellow) and 270-360 (Magenta/Pink/Warm Red)
          tempCounts["Warm Tones (Red/Gold)"]++;
        }
      }
    });

    const tempLabels = Object.keys(tempCounts);
    const tempColors = ["#f97316", "#0ea5e9", "#10b981", "#94a3b8"];

    activeChartInstances.temperature = new Chart(elTemp, {
      type: "doughnut",
      data: {
        labels: tempLabels,
        datasets: [{
          data: tempLabels.map(k => tempCounts[k]),
          backgroundColor: tempColors,
          borderColor: "#0f172a",
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "right",
            labels: { color: "#e2e8f0", font: { size: 11, family: "Plus Jakarta Sans" } }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.raw} photos`
            }
          }
        }
      }
    });
  }

  // Restore saved card positions and setup drag-and-drop
  restoreAnalyticsCardOrder();
  setupAnalyticsDragAndDrop();
}

// ==========================================================
// DRAGGABLE ANALYTICS CHARTS GRID
// ==========================================================
function setupAnalyticsDragAndDrop() {
  const grid = document.getElementById("analyticsCardsGrid");
  if (!grid || grid.dataset.dragInitialized) return;
  grid.dataset.dragInitialized = "true";

  let draggedCard = null;

  grid.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".draggable-card");
    if (!card) return;
    draggedCard = card;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", card.dataset.chartId || "");
  });

  grid.addEventListener("dragend", (e) => {
    const card = e.target.closest(".draggable-card");
    if (card) card.classList.remove("dragging");
    grid.querySelectorAll(".draggable-card").forEach(c => c.classList.remove("drag-over"));
    draggedCard = null;
    saveAnalyticsCardOrder();
  });

  grid.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const targetCard = e.target.closest(".draggable-card");
    if (!targetCard || targetCard === draggedCard) return;

    grid.querySelectorAll(".draggable-card").forEach(c => {
      if (c !== targetCard) c.classList.remove("drag-over");
    });
    targetCard.classList.add("drag-over");
  });

  grid.addEventListener("dragleave", (e) => {
    const targetCard = e.target.closest(".draggable-card");
    if (targetCard && !targetCard.contains(e.relatedTarget)) {
      targetCard.classList.remove("drag-over");
    }
  });

  grid.addEventListener("drop", (e) => {
    e.preventDefault();
    const targetCard = e.target.closest(".draggable-card");
    if (!targetCard || !draggedCard || targetCard === draggedCard) return;

    targetCard.classList.remove("drag-over");

    const cards = Array.from(grid.querySelectorAll(".draggable-card"));
    const draggedIdx = cards.indexOf(draggedCard);
    const targetIdx = cards.indexOf(targetCard);

    if (draggedIdx < targetIdx) {
      targetCard.after(draggedCard);
    } else {
      targetCard.before(draggedCard);
    }

    saveAnalyticsCardOrder();
  });
}

function saveAnalyticsCardOrder() {
  const grid = document.getElementById("analyticsCardsGrid");
  if (!grid) return;
  const cardIds = Array.from(grid.querySelectorAll(".draggable-card"))
    .map(c => c.dataset.chartId)
    .filter(Boolean);
  try {
    localStorage.setItem("expo_analytics_card_order", JSON.stringify(cardIds));
  } catch (err) {
    console.warn("Could not save analytics card order to localStorage", err);
  }
}

function restoreAnalyticsCardOrder() {
  const grid = document.getElementById("analyticsCardsGrid");
  if (!grid) return;
  try {
    const savedOrder = JSON.parse(localStorage.getItem("expo_analytics_card_order") || "[]");
    if (!Array.isArray(savedOrder) || savedOrder.length === 0) return;

    savedOrder.forEach(chartId => {
      const card = grid.querySelector(`.draggable-card[data-chart-id="${chartId}"]`);
      if (card) {
        grid.appendChild(card);
      }
    });
  } catch (err) {
    console.warn("Could not restore analytics card order from localStorage", err);
  }
}

