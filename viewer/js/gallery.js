// ==========================================================
// CATALOG GALLERY
// ==========================================================
function renderGallery(items = catalogData) {
  const container = document.getElementById("galleryContainer");
  container.innerHTML = "";

  items.slice(0, 100).forEach(img => {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.onclick = () => openModal(img.file_name);

    const tagsHtml = (img.tags || []).map(t => `<span class="micro-tag">${t}</span>`).join("");
    item.innerHTML = `
      <img src="/image/${encodeURIComponent(img.file_name)}" alt="${img.file_name}" loading="lazy" />
      <div class="gallery-caption">
        <div class="fn">${img.file_name}</div>
        <div style="color:var(--text-dim);font-size:0.7rem;margin-top:2px;">${img.color_bucket} • ${img.orientation}</div>
        <div class="gallery-tags-row">${tagsHtml}</div>
      </div>
    `;
    container.appendChild(item);
  });
}

function filterGallery() {
  const q = document.getElementById("gallerySearch").value.toLowerCase();
  const tagSel = document.getElementById("galleryTagFilter") ? document.getElementById("galleryTagFilter").value : "all";
  const bucket = document.getElementById("galleryBucketFilter").value;
  const shape = document.getElementById("galleryShapeFilter").value;

  let filtered = catalogData.filter(d => {
    const matchesQ = d.file_name.toLowerCase().includes(q) || (d.tags && d.tags.some(t => t.toLowerCase().includes(q)));
    const matchesTag = tagSel === "all" || (d.tags && d.tags.includes(tagSel));
    const matchesBucket = bucket === "all" || d.color_bucket === bucket;
    const matchesShape = shape === "all" || 
      d.shape_category === shape || 
      (d.orientation && d.orientation.toLowerCase() === shape) ||
      (d.shape_sublabel && d.shape_sublabel.toLowerCase() === shape);
    return matchesQ && matchesTag && matchesBucket && matchesShape;
  });

  renderGallery(filtered);
}

function sortGallery() {
  const sort = document.getElementById("gallerySort").value;
  if (sort === "hue") catalogData.sort((a, b) => a.dominant_hue - b.dominant_hue);
  else if (sort === "complexity") catalogData.sort((a, b) => a.shape_complexity - b.shape_complexity);
  else if (sort === "brightness") catalogData.sort((a, b) => a.dominant_value - b.dominant_value);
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
        <div class="modal-info-row"><span>Book Sequence #</span><strong>${item.book_sequence_index}</strong></div>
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

