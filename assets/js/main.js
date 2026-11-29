/* Riddhiman Paul — portfolio interactions. No dependencies. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Word-by-word blur reveal (mirrors the Framer text effect) -------- */
  function splitWords(root) {
    var i = 0;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(function (node) {
      if (!node.nodeValue.trim()) return;
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          var span = document.createElement("span");
          span.className = "w";
          span.style.setProperty("--i", i++);
          span.textContent = part;
          frag.appendChild(span);
        }
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  document.querySelectorAll(".reveal-words").forEach(splitWords);

  // Trigger entrance on the next frame so transitions run.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.querySelectorAll(".left").forEach(function (el) { el.classList.add("is-in"); });
    });
  });

  /* ---- Rise-in for right-column blocks ---------------------------------- */
  var risers = document.querySelectorAll(".rise");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    risers.forEach(function (el) { io.observe(el); });
  } else {
    risers.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---- Cursor label that follows the pointer over [data-cursor] --------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer) {
    var cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);

    var x = -100, y = -100, cx = -100, cy = -100, raf = null;
    function loop() {
      cx += (x - cx) * (reduceMotion ? 1 : 0.22);
      cy += (y - cy) * (reduceMotion ? 1 : 0.22);
      cursor.style.transform = "translate3d(" + (cx + 16) + "px," + (cy + 18) + "px,0)";
      if (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) raf = requestAnimationFrame(loop);
      else raf = null;
    }
    window.addEventListener("pointermove", function (e) {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });

    document.querySelectorAll("[data-cursor]").forEach(function (el) {
      el.addEventListener("pointerenter", function () {
        cursor.textContent = el.getAttribute("data-cursor");
        cursor.classList.add("is-on");
      });
      el.addEventListener("pointerleave", function () { cursor.classList.remove("is-on"); });
    });
  }

  /* ---- Scroll-spy for the left index (About) ---------------------------- */
  var spyLinks = document.querySelectorAll("[data-spy] a[href^='#']");
  if (spyLinks.length && "IntersectionObserver" in window) {
    var map = {};
    spyLinks.forEach(function (a) {
      var t = document.querySelector(a.getAttribute("href"));
      if (t) map[t.id] = a;
    });
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var current = null;
      Object.keys(map).some(function (id) { if (visible[id]) { current = id; return true; } return false; });
      if (!current) return;
      spyLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      map[current].classList.add("is-active");
      map[current].setAttribute("aria-current", "true");
    }, { rootMargin: "-38px 0px -55% 0px", threshold: 0 });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* ---- Filters (Experiments) -------------------------------------------- */
  var filterBtns = document.querySelectorAll("[data-filter]");
  var items = document.querySelectorAll("[data-kind]");
  if (filterBtns.length && items.length) {
    // Fill counts
    filterBtns.forEach(function (btn) {
      var kind = btn.getAttribute("data-filter");
      var n = kind === "all" ? items.length : document.querySelectorAll('[data-kind~="' + kind + '"]').length;
      var c = btn.querySelector(".count");
      if (c) c.textContent = String(n).padStart(2, "0");
    });

    var empty = document.querySelector("[data-empty]");
    function apply(kind) {
      var shown = 0;
      items.forEach(function (it) {
        var match = kind === "all" || (" " + it.getAttribute("data-kind") + " ").indexOf(" " + kind + " ") > -1;
        it.hidden = !match;
        if (match) { shown++; it.classList.add("is-in"); }
      });
      if (empty) empty.hidden = shown > 0;
      filterBtns.forEach(function (b) {
        var on = b.getAttribute("data-filter") === kind;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-filter");
        apply(kind);
        if (history.replaceState) history.replaceState(null, "", kind === "all" ? location.pathname : "#" + kind);
        // On phones the list sits below the filters, so bring it into view.
        if (window.innerWidth < 810) {
          var grid = document.querySelector(".exp-grid");
          if (grid) grid.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }
      });
    });

    var initial = location.hash.replace("#", "");
    var valid = Array.prototype.some.call(filterBtns, function (b) { return b.getAttribute("data-filter") === initial; });
    apply(valid ? initial : "all");
  }

  /* ---- Footer year ------------------------------------------------------ */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
