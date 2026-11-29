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
  /* Browsers keep audio locked until the visitor clicks, taps or presses a key
     on the page. Scrolling or moving the mouse can't unlock it, and the lock
     resets on every page load. So the toggle says "click to enable" until the
     first click anywhere, then switches to "on". */
  var wantSound = store("sound") !== "off";
  var ctx = null;
  var noiseBuf = null;
  var paint = function () {};

  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    ctx.onstatechange = function () { paint(); };
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
    return ctx;
  }
  function unlock() {
    if (!wantSound) return;
    var c = ensureCtx();
    if (c && c.state !== "running") c.resume().then(paint, function () {});
  }
  ["pointerdown", "mousedown", "click", "keydown", "touchstart", "touchend", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, unlock, { passive: true, capture: true });
  });

  var lastClick = 0;
  function tick() {
    if (!wantSound || reduceMotion || isPhone() || !ctx || ctx.state !== "running") return;
    var now = ctx.currentTime;
    if (now - lastClick < 0.04) return; // never machine-gun
    lastClick = now;

    // short filtered noise burst = the "snap"
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 2800; bp.Q.value = 0.8;
    var g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.75, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    src.connect(bp); bp.connect(g1); g1.connect(ctx.destination);
    src.start(now);

    // tiny pitched tick = the "body" of the click
    var o = ctx.createOscillator();
    var g2 = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(1500, now);
    o.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    g2.gain.setValueAtTime(0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    o.connect(g2); g2.connect(ctx.destination);
    o.start(now); o.stop(now + 0.04);
  }

  /* Sound toggle in the top bar */
  var bar = document.querySelector(".topbar");
  if (bar && !document.querySelector(".sound")) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sound";
    paint = function () {
      var running = ctx && ctx.state === "running";
      btn.textContent = !wantSound ? "Sound: off" : running ? "Sound: on" : "Sound: click anywhere to enable";
      btn.setAttribute("aria-pressed", wantSound ? "true" : "false");
    };
    btn.addEventListener("click", function () {
      wantSound = !wantSound;
      store("sound", wantSound ? "on" : "off");
      if (wantSound) {
        var c = ensureCtx();
        if (c) c.resume().then(function () { paint(); tick(); }, paint);
      }
      paint();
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
  if (spyLinks.length) {
    var targets = [];
    spyLinks.forEach(function (a) {
      var t = document.querySelector(a.getAttribute("href"));
      if (t) targets.push({ el: t, link: a });
    });
    var activeIdx = -1;
    var update = function () {
      var line = window.innerHeight * 0.4;          // section "owns" the screen once it crosses this line
      var idx = 0;
      targets.forEach(function (t, i) { if (t.el.getBoundingClientRect().top <= line) idx = i; });
      var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) idx = targets.length - 1;        // last section can't reach the line, so pin it at the bottom
      if (idx === activeIdx) return;
      var first = activeIdx === -1;
      activeIdx = idx;
      spyLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      targets[idx].link.classList.add("is-active");
      targets[idx].link.setAttribute("aria-current", "true");
      if (!first) tick();
    };
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---- Click as each case study card scrolls into focus (Home) ---------- */
  var tickCards = document.querySelectorAll("[data-tick]");
  if (tickCards.length) {
    var cardIdx = -1;
    var cardUpdate = function () {
      var line = window.innerHeight * 0.4;
      var idx = 0;
      tickCards.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) idx = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = tickCards.length - 1;
      if (idx === cardIdx) return;
      var first = cardIdx === -1;
      cardIdx = idx;
      if (!first) tick();
    };
    var cardBusy = false;
    window.addEventListener("scroll", function () {
      if (cardBusy) return;
      cardBusy = true;
      requestAnimationFrame(function () { cardBusy = false; cardUpdate(); });
    }, { passive: true });
    cardUpdate();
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
