// ==========================================================
// CATALOG GALLERY (Progressive Chunked Rendering & Debounce)
// ==========================================================
let currentGalleryFilteredItems = [];
let galleryRenderedCount = 0;
const GALLERY_CHUNK_SIZE = 60;
let galleryScrollListenerAttached = false;

function renderGallery(items = catalogData, reset = true) {
  const container = document.getElementById("galleryContainer");
  if (!container) return;

  if (reset) {
    container.innerHTML = "";
    currentGalleryFilteredItems = items;
    galleryRenderedCount = 0;
  }

  const nextItems = currentGalleryFilteredItems.slice(
    galleryRenderedCount,
    galleryRenderedCount + GALLERY_CHUNK_SIZE
  );

  if (nextItems.length === 0 && reset) {
    container.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 40px; color: var(--text-muted);">No matching photos found in catalog.</div>';
    return;
  }

  const frag = document.createDocumentFragment();
  nextItems.forEach(img => {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.onclick = () => openModal(img.file_name);

    const excludedSubLabels = new Set([
      "vertical", "horizontal", "panoramic", "square", "portrait", "landscape",
      "red", "orange", "yellow", "green", "blue", "purple", "monochrome",
      "abstract", "architecture", "lowlight", "nature", "urban", "high_detail", "minimalist",
      "sony", "panasonic", "analog"
    ]);
    const albumTags = (img.tags || []).filter(t => !excludedSubLabels.has(t.toLowerCase().trim()));
    const tagsHtml = albumTags
      .map(t => `<span class="micro-tag">${t.replace(/_/g, " ")}</span>`)
      .join("");

    item.innerHTML = `
      <img src="/image/${encodeURIComponent(img.file_name)}?v=rot1" alt="${img.file_name}" loading="lazy" decoding="async" />
      <div class="gallery-caption">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <div class="fn" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${img.file_name}</div>
          ${renderStarRatingWidget(img.file_name, img.rating || 0, 'star-rating-sm')}
        </div>
        <div class="meta-subtext" style="color:var(--text-dim);font-size:0.7rem;margin-top:2px;">${img.color_bucket} • ${img.orientation}</div>
        <div class="gallery-tags-row">${tagsHtml}</div>
      </div>
    `;
    frag.appendChild(item);
  });

  container.appendChild(frag);
  galleryRenderedCount += nextItems.length;

  // Attach infinite scroll observer if not already active
  if (!galleryScrollListenerAttached) {
    window.addEventListener("scroll", () => {
      const activeTab = localStorage.getItem("curator_active_tab");
      if (activeTab !== "gallery") return;
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
        if (galleryRenderedCount < currentGalleryFilteredItems.length) {
          renderGallery(currentGalleryFilteredItems, false);
        }
      }
    }, { passive: true });
    galleryScrollListenerAttached = true;
  }
}

let galleryRatingThreshold = 0;

function setGalleryRatingThreshold(star, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  // If clicking currently active threshold, unselect (0 = show all)
  galleryRatingThreshold = galleryRatingThreshold === star ? 0 : star;

  // Update DOM widget
  const widget = document.getElementById("galleryRatingFilterWidget");
  if (widget) {
    widget.setAttribute("data-current-rating", galleryRatingThreshold);
    const stars = widget.querySelectorAll(".rating-star");
    stars.forEach((s, idx) => {
      const starLevel = idx + 1;
      if (starLevel <= galleryRatingThreshold) {
        s.classList.add("active");
        s.textContent = "★";
      } else {
        s.classList.remove("active");
        s.textContent = "☆";
      }
    });
  }

  filterGallery();
}

let galleryDebounceTimer = null;
function filterGallery() {
  if (galleryDebounceTimer) clearTimeout(galleryDebounceTimer);
  galleryDebounceTimer = setTimeout(() => {
    const q = document.getElementById("gallerySearch").value.toLowerCase();
    const tagSel = document.getElementById("galleryTagFilter") ? document.getElementById("galleryTagFilter").value : "all";
    const subLabelFilter = document.getElementById("galleryShapeFilter") ? document.getElementById("galleryShapeFilter").value : "all";

    let filtered = catalogData.filter(d => {
      const matchesQ = !q || d.file_name.toLowerCase().includes(q) || (d.tags && d.tags.some(t => t.toLowerCase().includes(q)));
      const matchesTag = tagSel === "all" || (d.tags && d.tags.includes(tagSel));
      
      let matchesLabel = true;
      if (subLabelFilter !== "all") {
        const sub = subLabelFilter.toLowerCase();
        matchesLabel = false;
        if (d.tags && d.tags.includes(sub)) matchesLabel = true;
        else if ((d.orientation || "").toLowerCase() === sub) matchesLabel = true;
        else if ((d.shape_sublabel || "").toLowerCase() === sub) matchesLabel = true;
        else if ((d.color_bucket || "").toLowerCase() === sub) matchesLabel = true;
        else if (d.shape_category === sub) matchesLabel = true;
        else if (d.sub_labels) {
          if (d.sub_labels.shape === sub) matchesLabel = true;
          else if (d.sub_labels.color === sub) matchesLabel = true;
          else if (d.sub_labels.scenes && d.sub_labels.scenes.includes(sub)) matchesLabel = true;
        }
      }
      
      const r = typeof d.rating === "number" ? d.rating : 0;
      let matchesRating = true;
      if (galleryRatingThreshold === 1) {
        matchesRating = r >= 1; // 1, 2, 3 stars
      } else if (galleryRatingThreshold === 2) {
        matchesRating = r >= 2; // 2 or 3 stars
      } else if (galleryRatingThreshold === 3) {
        matchesRating = r === 3; // 3 stars only
      }

      return matchesQ && matchesTag && matchesLabel && matchesRating;
    });

    renderGallery(filtered, true);
  }, 100);
}

function sortGallery() {
  const sort = document.getElementById("gallerySort").value;
  if (sort === "hue") catalogData.sort((a, b) => a.dominant_hue - b.dominant_hue);
  else if (sort === "complexity") catalogData.sort((a, b) => a.shape_complexity - b.shape_complexity);
  else if (sort === "brightness") catalogData.sort((a, b) => a.dominant_value - b.dominant_value);
  else if (sort === "rating") catalogData.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else catalogData.sort((a, b) => a.book_sequence_index - b.book_sequence_index);
  filterGallery();
}

function openModal(filename) {
  const item = catalogData.find(d => d.file_name === filename);
  if (!item) return;

  const modal = document.getElementById("detailModal");
  const body = document.getElementById("modalBody");
  const rgb = item.dominant_rgb ? `rgb(${item.dominant_rgb.join(',')})` : '#555';

  body.innerHTML = `
    <div class="modal-grid">
      <div class="modal-img-wrap"><img src="/image/${encodeURIComponent(item.file_name)}" alt="${item.file_name}" /></div>
      <div class="modal-info-list">
        <h2>${item.file_name}</h2>
        <div class="modal-info-row">
          <span>Star Rating</span>
          <div>${renderStarRatingWidget(item.file_name, item.rating || 0, 'star-rating-lg')}</div>
        </div>
        <div class="modal-info-row"><span>Book Sequence #</span><strong>${item.book_sequence_index}</strong></div>
        <div class="modal-info-row"><span>Camera / Medium</span><strong>${item.camera_model ? (item.camera_make ? item.camera_make + ' ' : '') + item.camera_model : (item.camera_tag || 'Standard Digital')}</strong></div>
        <div class="modal-info-row"><span>Format / RAW Asset</span><strong>${item.is_raw ? 'Camera RAW Master' : (item.raw_companion ? 'JPEG + RAW (' + item.raw_companion + ')' : (item.file_name.toLowerCase().endsWith('.arw') || item.file_name.toLowerCase().endsWith('.cr2') || item.file_name.toLowerCase().endsWith('.nef') || item.file_name.toLowerCase().endsWith('.dng') ? 'Camera RAW' : 'JPEG Original'))}</strong></div>
        ${item.focal_length || item.f_number || item.iso ? `
        <div class="modal-info-row"><span>Shot Parameters</span><strong>${item.focal_length ? item.focal_length + 'mm ' : ''}${item.f_number ? 'ƒ/' + item.f_number + ' ' : ''}${item.iso ? 'ISO ' + item.iso + ' ' : ''}${item.exposure_time ? item.exposure_time : ''}</strong></div>
        ` : ''}
        <div class="modal-info-row"><span>Color Category</span><strong>${item.color_bucket.toUpperCase()}</strong></div>
        <div class="modal-info-row"><span>Dominant Hue</span><strong>${item.dominant_hue}°</strong></div>
        <div class="modal-info-row"><span>Orientation</span><strong>${item.orientation} (${item.aspect_ratio})</strong></div>
        <div class="modal-info-row"><span>Shape Complexity</span><strong>${item.shape_complexity}</strong></div>
        <div class="modal-info-row"><span>Shape Category</span><strong>${item.shape_category}</strong></div>
        <div class="modal-info-row"><span>Contour Count</span><strong>${item.num_contours}</strong></div>
        <div class="modal-info-row"><span>Tags & Labels</span><strong>${(item.tags || []).join(', ')}</strong></div>
      </div>
    </div>
  `;
  modal.classList.add("active");
}

function closeModal(event) {
  document.getElementById("detailModal").classList.remove("active");
}

