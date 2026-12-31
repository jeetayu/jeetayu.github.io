/* Wraps static tables in a horizontal scroller and labels cells for stacked mobile rows. No dependencies. */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  function scrollable(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var o = getComputedStyle(p).overflowX;
      if (p.classList.contains("table-scroll") || o === "auto" || o === "scroll") return true;
    }
    return false;
  }
  function label(table) {
    var head = table.querySelector("tr:has(> th)");
    if (!head) return;
    var names = Array.prototype.map.call(head.children, function (c) { return c.textContent.trim().replace(/[\u25B2\u25BC]/g, "").trim(); });
    table.querySelectorAll("tr").forEach(function (tr) {
      if (tr === head) return;
      Array.prototype.forEach.call(tr.children, function (td, i) { if (td.tagName === "TD" && names[i]) td.setAttribute("data-label", names[i]); });
    });
  }
  function wrap(table) {
    var par = table.parentElement;
    if (par && !par.classList.contains("table-scroll") && par.children.length === 1 && /overflow-x:\s*auto/.test(par.getAttribute("style") || "")) par.classList.add("table-scroll");
    if (table.closest(".table-scroll") || table.dataset.noScroll != null || scrollable(table)) { if (table.classList.contains("stack-mobile")) label(table); return; }
    var w = document.createElement("div");
    w.className = "table-scroll"; w.tabIndex = 0; w.setAttribute("role", "region");
    w.setAttribute("aria-label", "Scrollable table");
    table.parentNode.insertBefore(w, table); w.appendChild(table);
    if (table.classList.contains("stack-mobile")) label(table);
    function chk() { w.classList.toggle("has-more", w.scrollWidth - w.clientWidth - w.scrollLeft > 4); }
    chk(); w.addEventListener("scroll", chk, { passive: true }); window.addEventListener("resize", chk);
  }
  // Tables filled in by page scripts (sortable reagent lists): relabel cells whenever rows are re-rendered.
  function watch(table) {
    var busy = false;
    new MutationObserver(function () {
      if (busy) return; busy = true;
      requestAnimationFrame(function () { label(table); busy = false; });
    }).observe(table, { childList: true, subtree: true });
  }
  ready(function () {
    document.querySelectorAll("table").forEach(wrap);
    document.querySelectorAll("table.stack-mobile").forEach(function (t) { label(t); watch(t); });
  });
})();
