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

(function() {
  const params = new URLSearchParams(window.location.search);
  const targetMode = params.get("mode");
  const targetTab = params.get("tab");
  if (targetMode) localStorage.setItem("curator_global_view_mode", targetMode);
  if (targetTab) localStorage.setItem("curator_active_tab", targetTab);
})();

window.addEventListener("DOMContentLoaded", async () => {
  if (typeof initApp === "function") {
    await initApp();
    const params = new URLSearchParams(window.location.search);
    const targetMode = params.get("mode");
    const targetTab = params.get("tab");
    if (targetTab && typeof switchTab === "function") {
      switchTab(targetTab);
    }
    if (targetMode && typeof setGlobalDisplayMode === "function") {
      setGlobalDisplayMode(targetMode);
    }
  }
});
