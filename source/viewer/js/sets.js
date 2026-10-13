// ==========================================================
// MUSEUM & SETS (3 / 5 PHOTOS)
// ==========================================================
function setGroupSize(size) {
  currentGroupSize = size;
  document.getElementById("mode3Btn").classList.toggle("active", size === 3);
  document.getElementById("mode5Btn").classList.toggle("active", size === 5);
  generateSets();
}

function computeSetName(set) {
  const type = currentGroupSize === 3 ? "Triptych" : "Pentaptych";
  const strat = set.strategy.toUpperCase();
  const tones = [...new Set(set.images.map(img => img.color_bucket))].join("-");
  return `${type}_${strat}_${tones}_#${set.id}`;
}

function isSetCompositionSaved(imageObjs, suggestedName = "") {
  if (!imageObjs || !imageObjs.length) return false;
  const candidateKey = imageObjs.map(img => (typeof img === 'string' ? img : img.file_name)).sort().join("|");

  if (typeof savedSets !== 'undefined' && Array.isArray(savedSets)) {
    return savedSets.some(s => {
      if (suggestedName && (s.name === suggestedName || s.suggestedName === suggestedName)) return true;
      const sKey = (s.images || []).map(img => (typeof img === 'string' ? img : img.file_name)).sort().join("|");
      return sKey && sKey === candidateKey;
    });
  }
  return false;
}

let setsRatingThreshold = 0;

function setSetsRatingThreshold(star, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  // If clicking currently active threshold, unselect (0 = show all)
  setsRatingThreshold = setsRatingThreshold === star ? 0 : star;

  // Update DOM widget
  const widget = document.getElementById("setsRatingFilterWidget");
  if (widget) {
    widget.setAttribute("data-current-rating", setsRatingThreshold);
    const stars = widget.querySelectorAll(".rating-star");
    stars.forEach((s, idx) => {
      const starLevel = idx + 1;
      if (starLevel <= setsRatingThreshold) {
        s.classList.add("active");
        s.textContent = "★";
      } else {
        s.classList.remove("active");
        s.textContent = "☆";
      }
    });
  }

  generateSets();
}

function generateSets() {
  const strategy = document.getElementById("setHarmony").value;
  const tagFilter = document.getElementById("setFilterTag").value;
  const subLabelFilter = document.getElementById("setFilterSubLabel") ? document.getElementById("setFilterSubLabel").value : "all";

  let pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  
  // Rating threshold filter
  if (setsRatingThreshold === 1) {
    pool = pool.filter(img => (img.rating || 0) >= 1);
  } else if (setsRatingThreshold === 2) {
    pool = pool.filter(img => (img.rating || 0) >= 2);
  } else if (setsRatingThreshold === 3) {
    pool = pool.filter(img => (img.rating || 0) === 3);
  }

  if (tagFilter !== "all") {
    pool = pool.filter(img => img.tags && img.tags.includes(tagFilter));
  }
  if (subLabelFilter !== "all") {
    const sub = subLabelFilter.toLowerCase();
    pool = pool.filter(img => {
      if (img.tags && img.tags.includes(sub)) return true;
      if ((img.orientation || "").toLowerCase() === sub) return true;
      if ((img.shape_sublabel || "").toLowerCase() === sub) return true;
      if ((img.color_bucket || "").toLowerCase() === sub) return true;
      if (img.sub_labels) {
        if (img.sub_labels.shape === sub) return true;
        if (img.sub_labels.color === sub) return true;
        if (img.sub_labels.scenes && img.sub_labels.scenes.includes(sub)) return true;
      }
      return false;
    });
  }

  if (pool.length < currentGroupSize) {
    document.getElementById("setsContainer").innerHTML = `<div style="padding:2rem;text-align:center;color:#9ca3af;">Not enough images available matching these star ratings and filters (${pool.length}/${currentGroupSize} available).</div>`;
    return;
  }

  currentSets = [];
  const targetSetCount = 8;
  const maxAttempts = targetSetCount * 30;
  let attempts = 0;

  while (currentSets.length < targetSetCount && attempts < maxAttempts) {
    attempts++;
    let chosen = [];
    if (strategy === "chromatic") {
      const chromaticPool = pool.filter(p => !p.is_monochrome);
      const srcList = chromaticPool.length >= currentGroupSize ? chromaticPool : pool;
      const anchor = srcList[Math.floor(Math.random() * srcList.length)];
      
      const sortedByHueDiff = [...srcList].sort((a, b) => {
        const diffA = Math.abs(a.dominant_hue - anchor.dominant_hue);
        const diffB = Math.abs(b.dominant_hue - anchor.dominant_hue);
        return diffA - diffB;
      });
      chosen = sortedByHueDiff.slice(0, currentGroupSize);
    } 
    else if (strategy === "monochrome") {
      const monoPool = pool.filter(p => p.is_monochrome);
      const srcList = monoPool.length >= currentGroupSize ? monoPool : pool;
      const sortedByVal = [...srcList].sort((a, b) => a.dominant_value - b.dominant_value);
      const startIdx = Math.floor(Math.random() * Math.max(1, sortedByVal.length - currentGroupSize));
      chosen = sortedByVal.slice(startIdx, startIdx + currentGroupSize);
    }
    else if (strategy === "contrast") {
      const chromaticPool = pool.filter(p => !p.is_monochrome);
      const srcList = chromaticPool.length >= currentGroupSize ? chromaticPool : pool;
      const anchor = srcList[Math.floor(Math.random() * srcList.length)];
      const targetOpposite = (anchor.dominant_hue + 180) % 360;
      
      chosen.push(anchor);
      const candidates = [...srcList].filter(x => x.file_name !== anchor.file_name).sort((a, b) => {
        const diffA = Math.min(Math.abs(a.dominant_hue - targetOpposite), 360 - Math.abs(a.dominant_hue - targetOpposite));
        const diffB = Math.min(Math.abs(b.dominant_hue - targetOpposite), 360 - Math.abs(b.dominant_hue - targetOpposite));
        return diffA - diffB;
      });
      chosen.push(...candidates.slice(0, currentGroupSize - 1));
    }
    else if (strategy === "shape") {
      const sortedByShape = [...pool].sort((a, b) => a.shape_complexity - b.shape_complexity);
      const start = Math.floor(Math.random() * Math.max(1, sortedByShape.length - currentGroupSize));
      chosen = sortedByShape.slice(start, start + currentGroupSize);
    }
    else {
      const shuffled = [...pool].sort(() => 0.5 - Math.random());
      chosen = shuffled.slice(0, currentGroupSize);
    }

    if (chosen.length === currentGroupSize) {
      // 1. Skip if identical image composition is already in savedSets
      if (isSetCompositionSaved(chosen)) {
        continue;
      }

      // 2. Skip if identical image composition is already generated in this currentSets batch
      const candidateKey = chosen.map(img => img.file_name).sort().join("|");
      const alreadyInBatch = currentSets.some(cs => {
        const csKey = (cs.images || []).map(img => img.file_name).sort().join("|");
        return csKey === candidateKey;
      });
      if (alreadyInBatch) {
        continue;
      }

      // Initialize slotFilters with current tagFilter
      const initialSlotFilters = {};
      const defaultColl = tagFilter !== "all" ? tagFilter : "all";
      for (let i = 0; i < currentGroupSize; i++) {
        initialSlotFilters[i] = { collection: defaultColl, subLabel: "all" };
      }

      const setObj = {
        id: currentSets.length + 1,
        strategy: strategy,
        images: chosen,
        slotFilters: initialSlotFilters
      };
      setObj.suggestedName = computeSetName(setObj);

      // Skip if by chance the computed name matches a saved set
      if (isSetCompositionSaved(chosen, setObj.suggestedName)) {
        continue;
      }

      currentSets.push(setObj);
    }
  }

  if (currentSets.length === 0) {
    document.getElementById("setsContainer").innerHTML = `<div style="padding:2.5rem;text-align:center;color:#9ca3af;background:var(--bg-card);border-radius:var(--radius-lg);">All available sets matching these filters have already been saved into <strong>Saved Photo Sets</strong>.</div>`;
    updateExcludedBanner();
    return;
  }

  renderSetsUI();
  updateExcludedBanner();
}

function renderSetsUI() {
  const container = document.getElementById("setsContainer");
  if (!container) return;

  if (currentSets.length === 0) {
    container.innerHTML = `
      <div style="padding:3.5rem;text-align:center;color:var(--text-muted);background:var(--bg-card);border-radius:var(--radius-lg);">
        All suggested photo sets in this batch have been curated and saved into <strong>⭐ Saved Photo Sets</strong>.<br/><br/>
        <button class="btn btn-primary" onclick="generateSets()">✨ Generate New Full Set</button>
      </div>`;
    return;
  }

  container.innerHTML = "";

  currentSets.forEach((set, setIndex) => {
    const card = document.createElement("div");
    card.className = "set-card";
    card.id = `set_card_${setIndex}`;
    card.dataset.idx = setIndex;
    card.draggable = true;

    // Drag-and-drop reordering for generated sets
    card.ondragstart = (e) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", setIndex);
      card.classList.add("is-dragging");
    };
    card.ondragend = () => {
      document.querySelectorAll("#setsContainer .set-card").forEach(c => {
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
      if (isNaN(srcIdx) || srcIdx === setIndex) return;

      const rect = card.getBoundingClientRect();
      const dropAbove = e.clientY < (rect.top + rect.height / 2);
      const movedItem = currentSets.splice(srcIdx, 1)[0];
      let targetIdx = currentSets.findIndex(s => s === set);
      if (targetIdx === -1) targetIdx = setIndex;
      if (!dropAbove) {
        targetIdx++;
      }
      currentSets.splice(Math.max(0, targetIdx), 0, movedItem);
      renderSetsUI();
    };

    const isAlreadySaved = isSetCompositionSaved(set.images, set.suggestedName);
    const dominantHues = set.images.map(img => img.color_bucket).join(" → ");

    const headerHtml = `
      <div class="set-header">
        <div class="set-title-wrap">
          <span class="set-drag-handle" title="Drag to reorder photo set">⠿</span>
          <h3>${set.suggestedName}</h3>
          <span class="set-tag">${set.strategy.toUpperCase()}</span>
          <span style="font-size:0.8rem;color:var(--text-muted);">Tones: ${dominantHues}</span>
        </div>
        <div style="display:flex;gap:0.6rem;align-items:center;">
          <button class="btn-save ${isAlreadySaved ? 'saved' : ''}" style="padding:0.4rem 0.85rem;font-size:0.8rem;" onclick="toggleSaveSet(${setIndex})">
            ${isAlreadySaved ? '✓ Saved' : '⭐ Save Set'}
          </button>
          <button class="btn btn-ghost btn-view-large" style="padding:0.4rem 0.85rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="scrollToItemInLargeView('museum', 'set_card_${setIndex}')" title="Open and inspect this set in full Large mode">
            👁️ View
          </button>
          <button class="btn btn-ghost" style="padding:0.4rem 0.85rem;font-size:0.8rem;" onclick="replaceSingleSet(${setIndex})">
            🔄 Refresh Set
          </button>
        </div>
      </div>
    `;

    let photosHtml = `<div class="set-photos-row size-${currentGroupSize}">`;
    set.images.forEach((img, imgIdx) => {
      const rgb = img.dominant_rgb ? `rgb(${img.dominant_rgb.join(',')})` : '#666';
      const rot = img.rotation || 0;
      
      // Active slot filter criteria
      const tagFilter = document.getElementById("setFilterTag") ? document.getElementById("setFilterTag").value : "all";
      const defaultColl = tagFilter !== "all" ? tagFilter : "all";
      const slotFilter = (set.slotFilters && set.slotFilters[imgIdx]) || { collection: defaultColl, subLabel: "all" };

      photosHtml += `
        <div class="set-slot-column" id="slot_col_${setIndex}_${imgIdx}">
          <!-- Slot Controls: Above and outside the photo -->
          <div class="slot-filter-bar">
            <select class="slot-select slot-collection-select" 
              title="Slot Tag filter (Album)" 
              onchange="updateSlotFilter(${setIndex}, ${imgIdx}, 'collection', this.value)">
              <option value="all" ${slotFilter.collection === 'all' ? 'selected' : ''}>All Tags</option>
              <option value="exhibition_guru" ${slotFilter.collection === 'exhibition_guru' ? 'selected' : ''}>Exhibition Guru</option>
              <option value="fidel" ${slotFilter.collection === 'fidel' ? 'selected' : ''}>Fidel</option>
              <option value="selection" ${slotFilter.collection === 'selection' ? 'selected' : ''}>Selection</option>
              <option value="mini" ${slotFilter.collection === 'mini' ? 'selected' : ''}>Mini</option>
            </select>
            <select class="slot-select slot-sublabel-select" 
              title="Slot Label criteria (camera, shape, color, scene)" 
              onchange="updateSlotFilter(${setIndex}, ${imgIdx}, 'subLabel', this.value)">
              <option value="all" ${slotFilter.subLabel === 'all' ? 'selected' : ''}>All Labels</option>
              <optgroup label="Camera">
                <option value="sony" ${slotFilter.subLabel === 'sony' ? 'selected' : ''}>Sony</option>
                <option value="panasonic" ${slotFilter.subLabel === 'panasonic' ? 'selected' : ''}>Panasonic</option>
                <option value="analog" ${slotFilter.subLabel === 'analog' ? 'selected' : ''}>Analog</option>
              </optgroup>
              <optgroup label="Shape">
                <option value="horizontal" ${slotFilter.subLabel === 'horizontal' ? 'selected' : ''}>Horizontal</option>
                <option value="vertical" ${slotFilter.subLabel === 'vertical' ? 'selected' : ''}>Vertical</option>
                <option value="panoramic" ${slotFilter.subLabel === 'panoramic' ? 'selected' : ''}>Panoramic</option>
                <option value="square" ${slotFilter.subLabel === 'square' ? 'selected' : ''}>Square</option>
              </optgroup>
              <optgroup label="Color / Palette">
                <option value="monochrome" ${slotFilter.subLabel === 'monochrome' ? 'selected' : ''}>Monochrome</option>
                <option value="red" ${slotFilter.subLabel === 'red' ? 'selected' : ''}>Red</option>
                <option value="orange" ${slotFilter.subLabel === 'orange' ? 'selected' : ''}>Orange</option>
                <option value="yellow" ${slotFilter.subLabel === 'yellow' ? 'selected' : ''}>Yellow</option>
                <option value="green" ${slotFilter.subLabel === 'green' ? 'selected' : ''}>Green</option>
                <option value="blue" ${slotFilter.subLabel === 'blue' ? 'selected' : ''}>Blue</option>
                <option value="purple" ${slotFilter.subLabel === 'purple' ? 'selected' : ''}>Purple</option>
              </optgroup>
              <optgroup label="Scene & Subject">
                <option value="people" ${slotFilter.subLabel === 'people' ? 'selected' : ''}>People</option>
                <option value="urban" ${slotFilter.subLabel === 'urban' ? 'selected' : ''}>Urban</option>
                <option value="architecture" ${slotFilter.subLabel === 'architecture' ? 'selected' : ''}>Architecture</option>
                <option value="nature" ${slotFilter.subLabel === 'nature' ? 'selected' : ''}>Nature</option>
                <option value="lowlight" ${slotFilter.subLabel === 'lowlight' ? 'selected' : ''}>Lowlight</option>
                <option value="abstract" ${slotFilter.subLabel === 'abstract' ? 'selected' : ''}>Abstract</option>
              </optgroup>
            </select>
            <button class="btn-slot-swap" title="Pick random photo matching slot criteria" onclick="swapPhotoInSet(${setIndex}, ${imgIdx})">
              🔀
            </button>
          </div>

          <!-- Unobstructed Photo Frame -->
          <div class="photo-cell" id="slot_${setIndex}_${imgIdx}">
            <img src="/image/${encodeURIComponent(img.file_name)}?v=rot1" alt="${img.file_name}" onclick="openModal('${img.file_name}')" loading="lazy" style="transform: rotate(${rot}deg);" />
            <div class="photo-badge-row">
              <div class="color-dot" style="background-color: ${rgb};" title="Hue: ${img.dominant_hue}°"></div>
              ${renderStarRatingWidget(img.file_name, img.rating || 0)}
            </div>
            <div class="photo-actions" style="opacity:1;">
              ${imgIdx > 0 ? `<button class="action-icon-btn" title="Move left" onclick="reorderPhotoInSet(${setIndex}, ${imgIdx}, -1)">◀</button>` : ''}
              ${imgIdx < (set.images.length - 1) ? `<button class="action-icon-btn" title="Move right" onclick="reorderPhotoInSet(${setIndex}, ${imgIdx}, 1)">▶</button>` : ''}
              <button class="action-icon-btn" title="Rotate 90 degrees" onclick="rotatePhotoInSet(${setIndex}, ${imgIdx})">↻</button>
              <button class="action-icon-btn" title="Swap random harmonious photo" onclick="swapPhotoInSet(${setIndex}, ${imgIdx})">⇄</button>
              <button class="action-icon-btn" title="Choose specific photo from gallery" onclick="openPickerForSetPhoto(${setIndex}, ${imgIdx})">⊞</button>
              <button class="action-icon-btn action-icon-btn-danger" title="Exclude photo" onclick="excludePhoto('${img.file_name}')">✕</button>
            </div>
            <div class="photo-meta-bar">
              <span>${img.file_name}</span>
              <span>${img.orientation || img.shape_category}</span>
            </div>
          </div>
        </div>
      `;
    });
    photosHtml += `</div>`;

    card.innerHTML = headerHtml + photosHtml;
    container.appendChild(card);
  });
}

function updateSlotFilter(setIndex, imgIdx, key, val) {
  const set = currentSets[setIndex];
  if (!set) return;
  if (!set.slotFilters) set.slotFilters = {};
  if (!set.slotFilters[imgIdx]) set.slotFilters[imgIdx] = { collection: "all", subLabel: "all" };
  set.slotFilters[imgIdx][key] = val;
  // Automatically trigger a targeted swap for this slot matching the new criteria
  swapPhotoInSet(setIndex, imgIdx);
}

async function toggleSaveSet(setIndex) {
  const set = currentSets[setIndex];
  if (!set) return;
  const existingIdx = savedSets.findIndex(s => {
    if (s.name === set.suggestedName) return true;
    const sKey = (s.images || []).map(img => (typeof img === 'string' ? img : img.file_name)).sort().join("|");
    const setKey = (set.images || []).map(img => (typeof img === 'string' ? img : img.file_name)).sort().join("|");
    return sKey && sKey === setKey;
  });

  if (existingIdx >= 0) {
    const unSaved = savedSets.splice(existingIdx, 1)[0];
    if (unSaved) {
      onSavedSetRemoved(unSaved.id, unSaved.name || unSaved.suggestedName);
    }
  } else {
    const newSavedSet = {
      id: Date.now(),
      name: set.suggestedName,
      strategy: set.strategy,
      group_size: currentGroupSize,
      saved_at: new Date().toISOString(),
      images: JSON.parse(JSON.stringify(set.images))
    };
    savedSets.push(newSavedSet);
    if (typeof dismissedDraftSetIds !== 'undefined') {
      if (newSavedSet.id) dismissedDraftSetIds.delete(String(newSavedSet.id));
      if (newSavedSet.name) dismissedDraftSetIds.delete(String(newSavedSet.name));
    }
    if (typeof syncUnsavedSetsToDraftCanvases === 'function') {
      syncUnsavedSetsToDraftCanvases();
    }
    // Remove from currentSets immediately now that it is saved
    currentSets.splice(setIndex, 1);
  }

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderStats();
  renderSetsUI();
  if (typeof renderSavedSetsUI === 'function') {
    renderSavedSetsUI();
  }
}

function renderSavedSetsUI() {
  const container = document.getElementById("savedSetsContainer");
  const subtext = document.getElementById("savedSubtext");
  subtext.textContent = `${savedSets.length} compositions saved`;

  if (savedSets.length === 0) {
    container.innerHTML = `<div style="padding:3rem;text-align:center;color:var(--text-muted);background:var(--bg-card);border-radius:var(--radius-lg);">No exhibition sets saved yet. Go to 'Museum & Sets' and click '⭐ Save Set'!</div>`;
    return;
  }

  container.innerHTML = "";
  savedSets.map((s, i) => [s, i]).reverse().forEach(([set, sIdx]) => {
    const card = document.createElement("div");
    card.className = "set-card";
    card.id = `saved_set_card_${sIdx}`;
    card.dataset.idx = sIdx;
    card.draggable = true;

    // Drag-and-drop reordering for saved sets (with backend sync)
    card.ondragstart = (e) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", sIdx);
      card.classList.add("is-dragging");
    };
    card.ondragend = () => {
      document.querySelectorAll("#savedSetsContainer .set-card").forEach(c => {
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
    card.ondrop = async (e) => {
      e.preventDefault();
      card.classList.remove("drag-over-top", "drag-over-bottom");
      const srcIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);
      if (isNaN(srcIdx) || srcIdx === sIdx) return;

      const rect = card.getBoundingClientRect();
      // Note: savedSets is rendered reversed, so dropping "above" visually means inserting AFTER in raw array
      const dropAbove = e.clientY < (rect.top + rect.height / 2);
      const movedItem = savedSets.splice(srcIdx, 1)[0];
      let targetIdx = savedSets.findIndex(s => s.id === set.id);
      if (targetIdx === -1) targetIdx = sIdx;
      if (dropAbove) {
        targetIdx++;
      }
      savedSets.splice(Math.max(0, targetIdx), 0, movedItem);

      try {
        await fetch("/api/saved_sets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedSets, null, 2)
        });
      } catch (err) {
        console.error("Failed saving reordered sets:", err);
      }
      renderSavedSetsUI();
    };

    const headerHtml = `
      <div class="set-header">
        <div class="set-title-wrap">
          <span class="set-drag-handle" title="Drag to reorder saved set">⠿</span>
          <input type="text" value="${set.name}" class="editorial-title-input" style="font-size:1.1rem;border-bottom-style:dashed;width:${Math.max(16, (set.name || '').length + 3)}ch;" oninput="this.style.width = Math.max(16, this.value.length + 3) + 'ch'" onchange="renameSavedSet(${sIdx}, this.value)" />
          <span class="set-tag">${set.strategy.toUpperCase()}</span>
          <span style="font-size:0.75rem;color:var(--text-muted);">${new Date(set.saved_at).toLocaleDateString()}</span>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;">
          <button class="btn-export ${set.exported ? 'exported' : ''}" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="toggleExportIndividualSavedSet(${sIdx})">
            ${set.exported ? '✓ Exported' : '💾 Export'}
          </button>
          <button class="btn btn-ghost btn-view-large" style="padding:0.35rem 0.65rem;font-size:0.8rem;border:1px solid rgba(255,255,255,0.15);" onclick="scrollToItemInLargeView('saved', 'saved_set_card_${sIdx}')" title="Open and inspect this saved set in full Large mode">
            👁️ View
          </button>
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="openExhibitionWallForSet('saved', ${sIdx})">
            🏛️ Exhibition Wall
          </button>
          <button class="btn btn-ghost" style="padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="duplicateSavedSet(${sIdx})">
            📋 Duplicate Set
          </button>
          <button class="btn btn-ghost" style="color:#ef4444;padding:0.35rem 0.65rem;font-size:0.8rem;" onclick="removeSavedSet(${sIdx})">
            ✕ Remove
          </button>
        </div>
      </div>
    `;

    let photosHtml = `<div class="set-photos-row size-${set.images.length}">`;
    set.images.forEach((img, imgIdx) => {
      const rgb = img.dominant_rgb ? `rgb(${img.dominant_rgb.join(',')})` : '#666';
      const rot = img.rotation || 0;
      if (img.colorConfig && typeof updateSvgCurveFilterById === 'function') {
        const filterId = `saved_set_filter_${sIdx}_${imgIdx}`;
        updateSvgCurveFilterById(filterId, img.colorConfig);
      }
      const filterCss = (typeof getColorFilterCss === 'function' && img.colorConfig) ? getColorFilterCss(img.colorConfig) : 'none';
      const isRaw = (img.sourceEngine === 'raw') || (img.colorConfig && img.colorConfig.sourceEngine === 'raw');
      const imgSrc = isRaw ? `/api/raw_preview/${encodeURIComponent(img.file_name)}?half=1` : `/image/${encodeURIComponent(img.file_name)}`;
      photosHtml += `
        <div class="photo-cell">
          <img src="${imgSrc}" alt="${img.file_name}" onclick="openModal('${img.file_name}')" style="transform: rotate(${rot}deg); filter: ${filterCss};" />
          <div class="photo-badge-row">
            <div class="color-dot" style="background-color: ${rgb};"></div>
            ${renderStarRatingWidget(img.file_name, img.rating || 0)}
          </div>
          <div class="photo-actions" style="opacity:1;">
            ${imgIdx > 0 ? `<button class="action-icon-btn" title="Move left" onclick="reorderPhotoInSavedSet(${sIdx}, ${imgIdx}, -1)">◀</button>` : ''}
            ${imgIdx < (set.images.length - 1) ? `<button class="action-icon-btn" title="Move right" onclick="reorderPhotoInSavedSet(${sIdx}, ${imgIdx}, 1)">▶</button>` : ''}
            <button class="action-icon-btn" title="Rotate 90 degrees" onclick="rotatePhotoInSavedSet(${sIdx}, ${imgIdx})">↻</button>
            <button class="action-icon-btn" title="Swap random harmonious photo" onclick="swapPhotoInSavedSet(${sIdx}, ${imgIdx})">⇄</button>
            <button class="action-icon-btn" title="Choose specific photo from gallery" onclick="openPickerForSavedSet(${sIdx}, ${imgIdx})">⊞</button>
            <button class="action-icon-btn action-icon-btn-danger" title="Delete photo from set" onclick="removePhotoFromSavedSet(${sIdx}, ${imgIdx})">✕</button>
          </div>
          <div class="photo-meta-bar"><span>${img.file_name}</span><span>${img.color_bucket}</span></div>
        </div>
      `;
    });
    photosHtml += `</div>`;

    card.innerHTML = headerHtml + photosHtml;
    container.appendChild(card);
  });
}

async function duplicateSavedSet(idx) {
  const original = savedSets[idx];
  if (!original) return;

  const duplicate = {
    ...JSON.parse(JSON.stringify(original)),
    id: Date.now(),
    name: `${original.name} (Copy)`,
    saved_at: new Date().toISOString()
  };

  savedSets.splice(idx + 1, 0, duplicate);
  if (typeof dismissedDraftSetIds !== 'undefined') {
    if (duplicate.id) dismissedDraftSetIds.delete(String(duplicate.id));
    if (duplicate.name) dismissedDraftSetIds.delete(String(duplicate.name));
  }
  if (typeof syncUnsavedSetsToDraftCanvases === 'function') {
    syncUnsavedSetsToDraftCanvases();
  }

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderStats();
  renderSavedSetsUI();
}

async function swapPhotoInSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set) return;

  let pool = catalogData.filter(d => !set.images.some(img => img.file_name === d.file_name));
  if (set.strategy === "monochrome") {
    pool = pool.filter(d => d.is_monochrome);
  } else if (set.strategy === "chromatic") {
    pool = pool.filter(d => !d.is_monochrome);
  }
  if (!pool.length) pool = catalogData;

  const newImg = pool[Math.floor(Math.random() * pool.length)];
  set.images[imgIdx] = newImg;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

function openPickerForSavedSet(setIdx, imgIdx) {
  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");

  let pickerHtml = `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Select Photo for Position ${imgIdx + 1}</h3>
        <input type="text" id="modalPickerSearch" placeholder="Search filenames/colors..." style="background:rgba(0,0,0,0.4);border:1px solid var(--border-subtle);color:#fff;padding:0.4rem 0.8rem;border-radius:4px;" oninput="filterModalPicker(${setIdx}, ${imgIdx})" />
      </div>
      <div id="modalPickerGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.75rem;max-height:60vh;overflow-y:auto;padding:0.5rem 0;">
  `;

  catalogData.slice(0, 150).forEach(d => {
    pickerHtml += `
      <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSavedSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
        <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
        <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
      </div>
    `;
  });

  pickerHtml += `</div></div>`;
  body.innerHTML = pickerHtml;
  modal.classList.add("active");
}

function filterModalPicker(setIdx, imgIdx) {
  const q = document.getElementById("modalPickerSearch").value.toLowerCase();
  const grid = document.getElementById("modalPickerGrid");
  const filtered = catalogData.filter(d => d.file_name.toLowerCase().includes(q) || d.color_bucket.toLowerCase().includes(q));

  grid.innerHTML = filtered.slice(0, 150).map(d => `
    <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSavedSet(${setIdx}, ${imgIdx}, '${d.file_name}')">
      <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
      <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
    </div>
  `).join("");
}

async function selectPhotoForSavedSet(setIdx, imgIdx, fileName) {
  const targetImg = catalogData.find(d => d.file_name === fileName);
  if (targetImg && savedSets[setIdx]) {
    savedSets[setIdx].images[imgIdx] = targetImg;
    await fetch("/api/saved_sets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedSets, null, 2)
    });
    closeModal();
    renderSavedSetsUI();
  }
}

function onSavedSetRemoved(setId, setName) {
  if (typeof dismissedDraftSetIds !== 'undefined') {
    if (setId) dismissedDraftSetIds.delete(String(setId));
    if (setName) dismissedDraftSetIds.delete(String(setName));
  }
  if (typeof activeCanvases !== 'undefined' && Array.isArray(activeCanvases)) {
    activeCanvases = activeCanvases.filter(c => {
      const isLinked = (setId !== undefined && setId !== null && String(c.sourceSetId) === String(setId)) ||
                       (setName && (c.sourceSetName === setName || c.title === setName));
      // Keep canvas if it has already been saved to savedCanvases
      const isSaved = typeof savedCanvases !== 'undefined' && savedCanvases.some(sc => sc.id === c.id);
      return !isLinked || isSaved;
    });
    if (typeof renderCanvasesUI === 'function') {
      renderCanvasesUI();
    }
  }
}

async function removeSavedSet(idx) {
  const set = savedSets[idx];
  const name = set ? (set.name || set.suggestedName || `Set #${idx + 1}`) : `Set #${idx + 1}`;
  if (!confirm(`Are you sure you want to delete "${name}"?\n\nThis will be archived in the historic log so it can be recovered.`)) {
    return;
  }
  const removedSet = savedSets.splice(idx, 1)[0];
  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  if (removedSet) {
    onSavedSetRemoved(removedSet.id, removedSet.name || removedSet.suggestedName);
  }

  renderStats();
  renderSavedSetsUI();
  renderSetsUI();
}

async function toggleExportIndividualSavedSet(sIdx) {
  const set = savedSets[sIdx];
  if (!set) return;

  const isCurrentlyExported = !!set.exported;
  // Export single set to disk folder
  try {
    const res = await fetch("/api/export_saved_sets_folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sets: [set] })
    });
    if (!res.ok) throw new Error("Export failed");
    set.exported = !isCurrentlyExported ? true : false;
    // Persist saved_sets state
    await fetch("/api/saved_sets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedSets, null, 2)
    });
    renderSavedSetsUI();
  } catch (err) {
    console.error("Individual set export error:", err);
    alert("Could not export set: " + err);
  }
}

async function exportAllSavedSetsFolders() {
  if (!savedSets.length) {
    alert("No saved photo sets to export.");
    return;
  }
  try {
    const res = await fetch("/api/export_saved_sets_folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sets: savedSets })
    });
    if (!res.ok) throw new Error("Export failed");
    savedSets.forEach(s => s.exported = true);
    await fetch("/api/saved_sets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(savedSets, null, 2)
    });
    renderSavedSetsUI();
    alert(`Successfully exported ${savedSets.length} saved sets to gallery/exports/saved_sets/`);
  } catch (err) {
    console.error("Bulk set export error:", err);
    alert("Could not export sets: " + err);
  }
}

function viewSavedSetsMetadata() {
  openMetadataModal("Saved Exhibition Compositions Metadata", savedSets, "curated_saved_sets.json");
}

function exportSavedSetsJson() {
  const blob = new Blob([JSON.stringify(savedSets, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "curated_saved_sets.json";
  a.click();
}

function excludePhoto(filename) {
  if (!confirm(`Are you sure you want to exclude "${filename}" from generated photo sets?\n\nIt will not appear in generated compositions until excluded photos are cleared.`)) {
    return;
  }
  excludedFilenames.add(filename);
  generateSets();
}

function reorderPhotoInSet(setIndex, imgIdx, direction) {
  const set = currentSets[setIndex];
  if (!set || !set.images) return;
  const targetIdx = imgIdx + direction;
  if (targetIdx < 0 || targetIdx >= set.images.length) return;

  const temp = set.images[imgIdx];
  set.images[imgIdx] = set.images[targetIdx];
  set.images[targetIdx] = temp;

  if (set.slotFilters) {
    const filterTemp = set.slotFilters[imgIdx];
    set.slotFilters[imgIdx] = set.slotFilters[targetIdx];
    set.slotFilters[targetIdx] = filterTemp;
  }

  renderSetsUI();
}

function rotatePhotoInSet(setIndex, imgIdx) {
  const set = currentSets[setIndex];
  if (!set || !set.images || !set.images[imgIdx]) return;
  const img = set.images[imgIdx];
  img.rotation = ((img.rotation || 0) + 90) % 360;
  renderSetsUI();
}

function openPickerForSetPhoto(setIndex, imgIdx) {
  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");

  let pickerHtml = `
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Select Photo for Position ${imgIdx + 1}</h3>
        <input type="text" id="modalPickerSearch" placeholder="Search filenames/colors..." style="background:rgba(0,0,0,0.4);border:1px solid var(--border-subtle);color:#fff;padding:0.4rem 0.8rem;border-radius:4px;" oninput="filterModalPickerForSet(${setIndex}, ${imgIdx})" />
      </div>
      <div id="modalPickerGrid" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.75rem;max-height:60vh;overflow-y:auto;padding:0.5rem 0;">
  `;

  catalogData.slice(0, 150).forEach(d => {
    pickerHtml += `
      <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSet(${setIndex}, ${imgIdx}, '${d.file_name}')">
        <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
        <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
      </div>
    `;
  });

  pickerHtml += `</div></div>`;
  body.innerHTML = pickerHtml;
  modal.classList.add("active");
}

function filterModalPickerForSet(setIndex, imgIdx) {
  const q = document.getElementById("modalPickerSearch").value.toLowerCase();
  const grid = document.getElementById("modalPickerGrid");
  const filtered = catalogData.filter(d => d.file_name.toLowerCase().includes(q) || (d.color_bucket && d.color_bucket.toLowerCase().includes(q)));

  grid.innerHTML = filtered.slice(0, 150).map(d => `
    <div class="gallery-item" style="cursor:pointer;" onclick="selectPhotoForSet(${setIndex}, ${imgIdx}, '${d.file_name}')">
      <img src="/image/${encodeURIComponent(d.file_name)}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%;" />
      <div style="font-size:0.7rem;padding:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${d.file_name}</div>
    </div>
  `).join("");
}

function selectPhotoForSet(setIndex, imgIdx, fileName) {
  const targetImg = catalogData.find(d => d.file_name === fileName);
  if (targetImg && currentSets[setIndex]) {
    currentSets[setIndex].images[imgIdx] = targetImg;
    closeModal();
    renderSetsUI();
  }
}

async function reorderPhotoInSavedSet(setIdx, imgIdx, direction) {
  const set = savedSets[setIdx];
  if (!set || !set.images) return;
  const targetIdx = imgIdx + direction;
  if (targetIdx < 0 || targetIdx >= set.images.length) return;

  const temp = set.images[imgIdx];
  set.images[imgIdx] = set.images[targetIdx];
  set.images[targetIdx] = temp;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

async function rotatePhotoInSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set || !set.images || !set.images[imgIdx]) return;
  const img = set.images[imgIdx];
  img.rotation = ((img.rotation || 0) + 90) % 360;

  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });

  renderSavedSetsUI();
}

async function removePhotoFromSavedSet(setIdx, imgIdx) {
  const set = savedSets[setIdx];
  if (!set || !set.images) return;
  const img = set.images[imgIdx];
  const name = img ? img.file_name : `Photo #${imgIdx + 1}`;
  if (!confirm(`Are you sure you want to delete "${name}" from this saved set?`)) {
    return;
  }
  set.images.splice(imgIdx, 1);
  if (set.images.length === 0) {
    savedSets.splice(setIdx, 1);
  }
  await fetch("/api/saved_sets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(savedSets, null, 2)
  });
  renderStats();
  renderSavedSetsUI();
}

function clearExcluded() {
  excludedFilenames.clear();
  generateSets();
}

function updateExcludedBanner() {
  const banner = document.getElementById("excludedBanner");
  const countSpan = document.getElementById("excludedCount");
  if (excludedFilenames.size > 0) {
    banner.style.display = "flex";
    countSpan.textContent = excludedFilenames.size;
  } else {
    banner.style.display = "none";
  }
}

function swapPhotoInSet(setIndex, imgIdx) {
  const set = currentSets[setIndex];
  if (!set) return;

  const slotFilter = (set.slotFilters && set.slotFilters[imgIdx]) || { collection: "all", subLabel: "all" };

  let pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));

  // 1. Filter by collection / main label
  if (slotFilter.collection && slotFilter.collection !== "all") {
    pool = pool.filter(img => img.tags && img.tags.includes(slotFilter.collection));
  }

  // 2. Filter by sub-label (shape, color, scene)
  if (slotFilter.subLabel && slotFilter.subLabel !== "all") {
    const sub = slotFilter.subLabel.toLowerCase();
    pool = pool.filter(img => {
      // Check tags list
      if (img.tags && img.tags.includes(sub)) return true;
      // Check shape/orientation
      if ((img.orientation || "").toLowerCase() === sub) return true;
      if ((img.shape_sublabel || "").toLowerCase() === sub) return true;
      // Check color bucket
      if ((img.color_bucket || "").toLowerCase() === sub) return true;
      // Check structured sub_labels
      if (img.sub_labels) {
        if (img.sub_labels.shape === sub) return true;
        if (img.sub_labels.color === sub) return true;
        if (img.sub_labels.scenes && img.sub_labels.scenes.includes(sub)) return true;
      }
      return false;
    });
  }

  // Fall back to broader pool if too restrictive
  if (!pool.length) {
    pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  }

  // Filter out photos already in the current set to prevent duplicates if possible
  const withoutDuplicates = pool.filter(img => !set.images.some(cur => cur.file_name === img.file_name));
  const finalPool = withoutDuplicates.length > 0 ? withoutDuplicates : pool;

  const newImg = finalPool[Math.floor(Math.random() * finalPool.length)];
  if (newImg) {
    set.images[imgIdx] = newImg;
  }
  renderSetsUI();
}

function replaceSingleSet(setIndex) {
  if (!currentSets[setIndex]) return;
  const tagFilter = document.getElementById("setFilterTag") ? document.getElementById("setFilterTag").value : "all";
  let pool = catalogData.filter(img => !excludedFilenames.has(img.file_name));
  if (setsRatingThreshold > 0) {
    pool = pool.filter(img => (img.rating || 0) >= setsRatingThreshold);
  }
  if (tagFilter !== "all") {
    pool = pool.filter(img => img.tags && img.tags.includes(tagFilter));
  }

  let attempts = 0;
  let newImages = null;
  while (attempts < 60) {
    attempts++;
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    const candidate = shuffled.slice(0, currentGroupSize);
    if (candidate.length === currentGroupSize && !isSetCompositionSaved(candidate)) {
      const cKey = candidate.map(i => i.file_name).sort().join("|");
      const inOther = currentSets.some((cs, idx) => idx !== setIndex && (cs.images || []).map(i => i.file_name).sort().join("|") === cKey);
      if (!inOther) {
        newImages = candidate;
        break;
      }
    }
  }
  if (newImages) {
    currentSets[setIndex].images = newImages;
    currentSets[setIndex].suggestedName = computeSetName(currentSets[setIndex]);
    renderSetsUI();
  }
}

