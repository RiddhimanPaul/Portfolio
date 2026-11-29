/* Riddhiman Paul — portfolio interactions. No dependencies. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isPhone = function () { return window.innerWidth < 810; };

  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) {}
    return null;
  }

  /* ---- Click sound (synthesised, no audio files) ------------------------ */
  /* Browsers only allow audio after a real interaction (click / key / tap),
     so the AudioContext is created on the first one. Scrolling alone can't
     unlock it. */
  var soundOn = store("sound") !== "off";
  var ctx = null;
  var noiseBuf = null;

  function unlock() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  ["pointerdown", "keydown", "touchend"].forEach(function (ev) {
    window.addEventListener(ev, unlock, { passive: true });
  });

  var lastClick = 0;
  function tick() {
    if (!soundOn || reduceMotion || isPhone() || !ctx || ctx.state !== "running") return;
    var now = ctx.currentTime;
    if (now - lastClick < 0.04) return; // never machine-gun
    lastClick = now;

    // short filtered noise burst = the "snap"
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter();
    hp.type = "bandpass"; hp.frequency.value = 3200; hp.Q.value = 0.9;
    var g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.5, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    src.connect(hp); hp.connect(g1); g1.connect(ctx.destination);
    src.start(now);

    // tiny pitched tick = the "body" of the click
    var o = ctx.createOscillator();
    var g2 = ctx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1900, now);
    o.frequency.exponentialRampToValueAtTime(700, now + 0.02);
    g2.gain.setValueAtTime(0.06, now);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    o.connect(g2); g2.connect(ctx.destination);
    o.start(now); o.stop(now + 0.03);
  }

  /* Sound toggle in the top bar */
  var bar = document.querySelector(".topbar");
  if (bar && !document.querySelector(".sound")) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sound";
    var paint = function () {
      btn.textContent = "Sound: " + (soundOn ? "on" : "off");
      btn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    };
    btn.addEventListener("click", function () {
      soundOn = !soundOn;
      store("sound", soundOn ? "on" : "off");
      paint();
      if (soundOn) { unlock(); setTimeout(tick, 30); }
    });
    paint();
    bar.insertBefore(btn, bar.firstChild);
  }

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

  /* ---- Scroll-spy for the left index (About) + click on change ---------- */
  var spyLinks = document.querySelectorAll("[data-spy] a[href^='#']");
  if (spyLinks.length && "IntersectionObserver" in window) {
    var map = {};
    spyLinks.forEach(function (a) {
      var t = document.querySelector(a.getAttribute("href"));
      if (t) map[t.id] = a;
    });
    var visible = {};
    var activeId = null;
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var current = null;
      Object.keys(map).some(function (id) { if (visible[id]) { current = id; return true; } return false; });
      if (!current || current === activeId) return;
      var first = activeId === null;
      activeId = current;
      spyLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      map[current].classList.add("is-active");
      map[current].setAttribute("aria-current", "true");
      if (!first) tick();
    }, { rootMargin: "-38px 0px -55% 0px", threshold: 0 });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* ---- Experiments: filter + grid/list view ----------------------------- */
  var list = document.querySelector("[data-view]");
  var filterBtns = document.querySelectorAll("[data-filter]");
  var items = document.querySelectorAll("[data-kind]");

  if (list) {
    var viewBtns = document.querySelectorAll("[data-set-view]");
    var setView = function (v) {
      list.setAttribute("data-view", v);
      viewBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-set-view") === v ? "true" : "false"); });
      store("expView", v);
    };
    var saved = store("expView");
    setView(saved === "list" || saved === "grid" ? saved : "grid");
    viewBtns.forEach(function (b) {
      b.addEventListener("click", function () { setView(b.getAttribute("data-set-view")); tick(); });
    });
  }

  if (filterBtns.length && items.length) {
    var countEl = document.querySelector("[data-shown]");
    var empty = document.querySelector("[data-empty]");

    filterBtns.forEach(function (btn) {
      var kind = btn.getAttribute("data-filter");
      var n = kind === "all" ? items.length : document.querySelectorAll('[data-kind~="' + kind + '"]').length;
      var c = btn.querySelector(".count");
      if (c) c.textContent = String(n).padStart(2, "0");
    });

    var apply = function (kind) {
      var shown = 0;
      items.forEach(function (it) {
        var match = kind === "all" || (" " + it.getAttribute("data-kind") + " ").indexOf(" " + kind + " ") > -1;
        it.hidden = !match;
        if (match) { shown++; it.classList.add("is-in"); }
      });
      if (empty) empty.hidden = shown > 0;
      if (countEl) countEl.textContent = String(shown).padStart(2, "0");
      filterBtns.forEach(function (b) {
        var on = b.getAttribute("data-filter") === kind;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-filter");
        apply(kind);
        tick();
        if (history.replaceState) history.replaceState(null, "", kind === "all" ? location.pathname : "#" + kind);
        if (isPhone()) {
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
