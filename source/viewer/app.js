// ==========================================================
// EXPO CURATOR STUDIO - MAIN BOOTSTRAP
// ==========================================================
// Submodules loaded via index.html:
// - js/state.js         (Global state, data fetching, tab router)
// - js/booklet.js       (2-page Canvas Studio, layouts, shapes, framing)
// - js/saved-canvases.js(Saved canvases gallery, individual persistence)
// - js/sets.js          (Photo Sets generator, grouping, swapping)
// - js/analytics.js     (Chart.js color wheel and luminance distribution)
// - js/gallery.js       (Photo Gallery grid, filters, detail modal)
// - js/wall-studio.js   (Exhibition Wall whiteboard, framing & crop)
// - js/color-curves.js  (RGB curves, spline math, real-time SVG filters)
// ==========================================================

window.addEventListener("DOMContentLoaded", () => {
  if (typeof initApp === "function") {
    initApp();
  }
});
