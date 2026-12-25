/* Small accessibility helpers shared by site pages and apps (no dependencies). */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  // 1) Sortable table headers that only had onclick become keyboard-operable (Tab, Enter, Space).
  function keyboardSort() {
    document.querySelectorAll("th[onclick]").forEach(function (th) {
      if (th.hasAttribute("data-kbd-sort")) return;
      th.setAttribute("data-kbd-sort", "");
      th.tabIndex = 0;
      th.setAttribute("role", "columnheader button");
      th.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); }
      });
    });
  }

  // 2) Collapsible protocol headers (div + onclick) become real disclosure buttons.
  function disclosures() {
    document.querySelectorAll(".proto-sub-header[onclick]").forEach(function (h) {
      var box = h.parentElement;
      h.tabIndex = 0;
      h.setAttribute("role", "button");
      function sync() { h.setAttribute("aria-expanded", box.classList.contains("collapsed") ? "false" : "true"); }
      sync();
      h.addEventListener("click", function () { setTimeout(sync, 0); });
      h.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); h.click(); }
      });
    });
  }

  ready(function () { keyboardSort(); disclosures(); });
})();
