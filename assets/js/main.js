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
  var wantSound = true; // always on: clicks play once the browser allows audio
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

  // Ask for audio straight away. Browsers allow this when they trust the site
  // (e.g. you've visited before, came from another page of the site, or allow
  // auto-play). Otherwise it stays suspended and the first click/tap/key unlocks it.
  if (wantSound) {
    var c0 = ensureCtx();
    if (c0 && c0.state !== "running") { try { c0.resume().catch(function () {}); } catch (e) {} }
  }

  var lastClick = 0;
  function tick() {
    if (!wantSound || reduceMotion || isPhone() || !ctx || ctx.state !== "running") return;
    var now = ctx.currentTime;
    if (now - lastClick < 0.04) return; // never machine-gun
    lastClick = now;

    // crisp but quiet mouse-click: a very short bright transient plus a tiny tick
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 3600; bp.Q.value = 1.1;
    var g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.5, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.009);
    src.connect(bp); bp.connect(g1); g1.connect(ctx.destination);
    src.start(now);

    var o = ctx.createOscillator();
    var g2 = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(1900, now);
    o.frequency.exponentialRampToValueAtTime(800, now + 0.012);
    g2.gain.setValueAtTime(0.09, now);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    o.connect(g2); g2.connect(ctx.destination);
    o.start(now); o.stop(now + 0.02);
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

  /* Word reveal: every block finishes in about 1.5s (0.15s start + stagger + 0.4s fade),
     however long the text is. */
  document.querySelectorAll(".reveal-words").forEach(function (root) {
    splitWords(root);
    var words = root.querySelectorAll(".w");
    var step = Math.min(40, 950 / Math.max(1, words.length)); // ms between words
    root.style.setProperty("--step", step + "ms");
  });

  /* ---- Page entrance: runs once the opening loader hands over ----------- */
  function boot() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.querySelectorAll(".left").forEach(function (el) { el.classList.add("is-in"); });
      });
    });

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
  }

  /* ---- Opening loader --------------------------------------------------- */
  /* Shown once per browser session (add ?loader to the URL to replay it).
     A stepped, blocky wipe reveals the RD mark while a counter and a segmented
     bar fill, then the whole screen wipes away in steps. */
  var LOGO_PATH = "M30.46,159.82C30.07,159.59 30.00,146.34 30.39,146.02C30.75,145.73 52.65,145.74 52.95,146.04C53.34,146.44 53.29,159.49 52.90,159.79C52.52,160.06 30.93,160.09 30.46,159.82ZM83.38,159.71C82.41,158.85 82.07,156.93 81.91,151.50C81.75,145.80 81.09,139.75 80.43,137.92C80.20,137.28 80.01,136.59 80.00,136.40C80.00,136.20 79.85,135.85 79.66,135.62C79.48,135.38 79.22,134.90 79.10,134.55C78.56,133.05 76.35,130.44 75.08,129.82C74.72,129.64 74.23,129.39 74.00,129.27C73.40,128.94 71.85,128.33 71.17,128.15C70.85,128.07 64.77,128.01 57.67,128.00C44.36,128.00 42.58,127.93 40.79,127.32C40.26,127.15 39.72,127.00 39.57,127.00C38.39,127.00 33.82,123.56 33.05,122.08C32.90,121.81 32.61,121.37 32.39,121.11C32.18,120.85 32.00,120.56 32.00,120.47C32.00,120.38 31.85,120.09 31.67,119.84C31.49,119.58 31.06,118.56 30.71,117.56L30.09,115.75L30.04,92.14C29.99,70.62 30.01,68.51 30.26,68.27C30.50,68.02 32.55,68.00 52.90,68.00C75.22,68.00 78.44,68.07 80.84,68.59C81.44,68.72 82.61,68.90 83.44,68.99C84.26,69.09 85.36,69.31 85.89,69.49C86.41,69.67 87.31,69.91 87.88,70.01C88.45,70.12 89.22,70.38 89.58,70.58C89.95,70.79 90.52,71.00 90.86,71.07C91.19,71.13 91.66,71.33 91.89,71.51C92.13,71.69 92.56,71.93 92.87,72.03C93.17,72.14 93.63,72.40 93.89,72.61C94.15,72.82 94.45,73.00 94.57,73.00C94.68,73.00 95.07,73.22 95.43,73.50C95.79,73.77 96.14,73.99 96.21,74.00C96.51,74.01 99.57,76.81 100.61,78.03C101.78,79.41 102.20,80.02 102.87,81.33C103.09,81.75 103.38,82.27 103.53,82.50C103.69,82.73 103.86,83.14 103.93,83.42C103.99,83.69 104.22,84.22 104.43,84.58C104.64,84.95 104.86,85.55 104.92,85.92C104.98,86.28 105.22,87.18 105.44,87.92C106.33,90.87 106.31,99.69 105.41,101.07C105.29,101.26 105.13,101.75 105.07,102.17C104.97,102.85 104.05,105.22 103.65,105.83C103.56,105.97 103.34,106.41 103.14,106.81C102.95,107.22 102.36,108.07 101.82,108.71C101.28,109.36 100.83,109.94 100.83,110.01C100.83,110.13 97.97,112.61 96.88,113.43C96.62,113.63 96.14,113.87 95.80,113.98C95.47,114.09 95.11,114.29 95.00,114.42C94.89,114.54 94.53,114.74 94.20,114.84C93.86,114.95 93.32,115.21 93.00,115.43C92.68,115.64 92.12,115.89 91.75,115.98C91.04,116.16 89.17,116.76 88.53,117.02C88.26,117.12 88.16,117.28 88.20,117.54C88.24,117.86 88.41,117.94 89.42,118.11C90.45,118.28 92.12,118.89 92.83,119.35C92.97,119.44 93.42,119.67 93.83,119.86C94.72,120.28 97.35,122.51 98.17,123.52C99.45,125.13 99.80,125.64 99.99,126.22C100.10,126.56 100.29,126.89 100.40,126.96C100.69,127.13 101.00,127.74 101.00,128.12C101.00,128.29 101.19,128.69 101.41,129.00C101.64,129.31 101.88,129.83 101.94,130.15C102.00,130.48 102.15,130.96 102.28,131.22C102.50,131.65 103.58,135.53 103.76,136.50C104.24,139.24 104.86,144.94 105.01,148.00C105.10,150.06 105.30,152.39 105.44,153.17C105.58,153.95 105.80,155.20 105.92,155.96C106.09,156.99 106.25,157.47 106.58,157.86C107.33,158.76 107.52,159.24 107.26,159.60C106.91,160.08 83.91,160.18 83.38,159.71ZM116.12,159.71C115.86,159.42 115.84,157.40 115.88,129.79C115.91,108.75 115.97,100.13 116.10,100.00C116.22,99.88 119.63,99.82 127.43,99.82C137.85,99.81 138.59,99.83 138.79,100.11C138.96,100.34 139.00,103.33 139.00,114.57C139.00,129.54 138.97,128.83 139.75,131.25C139.90,131.71 140.13,132.27 140.26,132.50C140.39,132.73 140.65,133.24 140.85,133.65C141.78,135.57 144.71,138.52 146.20,139.03C146.50,139.14 146.97,139.39 147.25,139.60C147.53,139.80 147.97,140.02 148.25,140.08C148.53,140.14 149.20,140.39 149.75,140.63C150.74,141.06 150.80,141.07 154.58,141.06C158.39,141.05 158.43,141.04 160.15,140.52C161.11,140.24 162.02,140.00 162.17,140.00C162.33,140.00 162.65,139.85 162.88,139.66C163.12,139.48 163.63,139.21 164.01,139.08C164.40,138.94 164.90,138.64 165.13,138.42C165.36,138.19 165.65,138.00 165.78,138.00C166.09,138.00 169.54,134.65 169.84,134.04C169.97,133.79 170.32,133.22 170.62,132.77C170.92,132.33 171.17,131.87 171.17,131.75C171.17,131.64 171.32,131.34 171.52,131.10C171.71,130.86 171.97,130.28 172.09,129.81C172.21,129.35 172.43,128.84 172.57,128.68C172.71,128.52 172.94,127.79 173.09,127.04C173.23,126.29 173.45,125.42 173.59,125.10C173.86,124.45 174.43,119.75 174.67,116.17C174.81,114.18 174.73,111.87 174.43,109.00C173.97,104.63 173.80,103.42 173.58,102.88C173.43,102.54 173.21,101.70 173.08,101.04C172.95,100.37 172.70,99.61 172.52,99.36C172.34,99.11 172.14,98.61 172.08,98.24C172.02,97.88 171.79,97.32 171.58,97.00C171.36,96.68 171.14,96.22 171.08,95.97C171.02,95.73 170.84,95.39 170.67,95.21C170.51,95.04 170.17,94.57 169.92,94.17C169.22,93.06 166.54,90.38 165.60,89.84C164.06,88.96 162.00,88.02 161.04,87.76C160.51,87.62 159.68,87.39 159.18,87.25C158.61,87.10 157.05,86.97 154.85,86.90C152.96,86.84 151.32,86.71 151.21,86.62C151.05,86.50 151.00,84.45 151.00,77.40C151.00,68.62 151.01,68.34 151.32,68.17C152.17,67.72 161.35,68.07 164.25,68.66C165.08,68.83 166.28,69.02 166.92,69.08C167.56,69.14 168.41,69.34 168.80,69.51C169.19,69.68 169.98,69.91 170.54,70.01C171.10,70.11 171.91,70.37 172.32,70.60C172.74,70.82 173.28,71.00 173.52,71.00C173.76,71.00 174.36,71.21 174.85,71.48C175.35,71.74 175.97,72.00 176.25,72.07C176.53,72.14 176.86,72.29 177.00,72.42C177.14,72.54 177.56,72.81 177.93,73.03C178.60,73.41 178.86,73.57 180.55,74.62C182.60,75.88 185.86,78.75 187.20,80.46C187.59,80.96 188.18,81.70 188.50,82.09C188.82,82.49 189.25,83.06 189.46,83.36C189.67,83.67 190.03,84.18 190.25,84.50C190.47,84.82 190.77,85.34 190.92,85.66C191.06,85.98 191.29,86.36 191.42,86.50C191.55,86.65 191.77,87.10 191.92,87.50C192.06,87.90 192.28,88.35 192.42,88.50C192.55,88.65 192.77,89.09 192.91,89.48C193.05,89.87 193.30,90.37 193.48,90.60C193.66,90.82 193.86,91.33 193.92,91.71C193.98,92.10 194.20,92.76 194.42,93.18C194.63,93.60 194.88,94.36 194.98,94.88C195.07,95.40 195.30,96.10 195.47,96.45C195.65,96.80 195.85,97.50 195.91,98.00C195.97,98.50 196.17,99.44 196.34,100.08C196.76,101.66 197.10,104.36 197.51,109.33C197.65,111.12 197.70,117.40 197.58,118.92C197.33,122.02 196.63,127.73 196.44,128.18C196.31,128.49 196.11,129.33 196.01,130.04C195.90,130.74 195.67,131.74 195.49,132.25C195.31,132.76 195.05,133.66 194.91,134.25C194.77,134.84 194.52,135.57 194.35,135.87C194.18,136.17 193.99,136.70 193.93,137.05C193.87,137.39 193.63,137.95 193.41,138.28C193.18,138.61 192.92,139.15 192.82,139.48C192.72,139.81 192.39,140.53 192.08,141.08C191.76,141.63 191.35,142.42 191.15,142.83C190.95,143.25 190.59,143.82 190.35,144.10C189.94,144.59 189.58,145.14 189.00,146.18C188.35,147.34 183.07,152.46 181.92,153.05C181.64,153.19 181.27,153.46 181.10,153.65C180.92,153.84 180.71,154.00 180.61,154.00C180.52,154.00 180.22,154.18 179.93,154.39C179.65,154.61 179.14,154.87 178.79,154.99C178.45,155.10 178.11,155.29 178.04,155.40C177.87,155.69 177.26,156.00 176.87,156.00C176.69,156.00 176.34,156.16 176.09,156.35C175.85,156.55 175.18,156.85 174.61,157.03C174.05,157.21 173.42,157.46 173.21,157.59C173.01,157.73 172.28,157.94 171.60,158.08C170.91,158.21 170.14,158.42 169.89,158.55C169.63,158.68 168.97,158.84 168.42,158.91C167.87,158.97 166.78,159.14 166.00,159.28C165.22,159.42 164.17,159.62 163.67,159.71C163.11,159.81 153.73,159.90 139.58,159.94C117.10,160.02 116.39,160.01 116.12,159.71ZM74.92,108.55C75.38,108.36 76.02,108.15 76.35,108.09C76.67,108.04 77.19,107.81 77.49,107.59C77.79,107.37 78.28,107.13 78.56,107.07C79.46,106.87 81.33,104.83 82.16,103.13C82.84,101.72 82.87,101.60 83.00,99.46C83.16,96.85 82.99,94.87 82.52,93.83C82.33,93.42 82.17,92.97 82.17,92.83C82.16,92.18 79.79,89.50 78.74,88.94C75.04,86.99 73.95,86.86 61.47,86.84C54.46,86.83 53.49,86.86 53.26,87.10C53.03,87.33 53.00,88.32 53.00,95.53L53.00,103.69L53.50,104.94C54.23,106.76 55.66,108.23 57.33,108.89C57.47,108.94 61.30,108.97 65.83,108.95C73.90,108.92 74.10,108.91 74.92,108.55ZM122.83,87.31C121.11,86.74 118.54,85.05 118.09,84.19C117.97,83.95 117.71,83.61 117.52,83.44C117.33,83.27 117.09,82.85 116.98,82.52C116.88,82.19 116.64,81.71 116.47,81.46C116.00,80.80 115.74,78.18 115.97,76.43C116.40,73.13 118.80,69.98 121.72,68.90C122.10,68.76 122.72,68.52 123.08,68.38C123.92,68.06 128.93,67.89 130.50,68.13C132.44,68.43 134.42,69.46 136.03,71.00C136.77,71.71 138.00,73.33 138.00,73.60C138.00,73.71 138.21,74.23 138.46,74.77C138.88,75.68 138.91,75.90 138.92,77.92C138.92,80.20 138.86,80.41 137.62,82.99C137.31,83.63 135.01,85.86 134.13,86.39C132.41,87.41 131.06,87.69 127.58,87.77L124.42,87.84L122.83,87.31Z";
  var LOGO_VB = "28 66 172 96";

  function runLoader(done) {
    var overlay = null;
    if (reduceMotion) { doc.classList.remove("is-loading"); done(); return; }
    if (!doc.classList.contains("is-loading")) { done(); return; }
    try { sessionStorage.setItem("rp-loaded", "1"); } catch (e) {}

    var svg = function (cls) {
      return '<svg class="' + cls + '" viewBox="' + LOGO_VB + '" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + LOGO_PATH + '"/></svg>';
    };

    overlay = document.createElement("div");
    overlay.className = "ld";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-label", "Loading");
    overlay.innerHTML =
      '<div class="ld__stack">' +
        '<div class="ld__logo">' + svg("ld__ghost") + svg("ld__mark") + '</div>' +
        '<span class="ld__pct">000</span>' +
      '</div>';
    document.body.appendChild(overlay);
    doc.classList.add("ld-ready"); // overlay is in place; hide the pre-JS cover

    var mark = overlay.querySelector(".ld__mark");
    var pctEl = overlay.querySelector(".ld__pct");
    var STEPS = 10;                 // the mark appears in 10 horizontal slices
    var DURATION = 1400;
    var loaded = document.readyState === "complete";
    if (!loaded) window.addEventListener("load", function () { loaded = true; });

    var start = performance.now();
    var finished = false;

    function paint(p) {
      var snap = Math.min(100, Math.ceil(p / (100 / STEPS)) * (100 / STEPS));
      mark.style.clipPath = "inset(0 0 " + (100 - snap) + "% 0)";
      pctEl.textContent = String(Math.floor(p)).padStart(3, "0");
    }

    function finish() {
      if (finished) return;
      finished = true;
      paint(100);
      overlay.classList.add("is-ready");
      setTimeout(function () {
        doc.classList.remove("is-loading", "ld-ready");
        overlay.classList.add("is-out");           // soft fade
        done();
        setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 700);
      }, 260);
    }

    function frame(now) {
      var t = Math.min((now - start) / DURATION, 1);
      var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var p = eased * 100;
      if (!loaded) p = Math.min(p, 92);            // hold near the end until everything has loaded
      if (now - start > 4500) loaded = true;       // never hang
      paint(p);
      if (p >= 100) finish(); else requestAnimationFrame(frame);
    }
    paint(0);
    requestAnimationFrame(frame);
  }

  runLoader(boot);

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

  /* ---- Experiments: open image cards in a popup viewer ------------------ */
  var lbLinks = Array.prototype.slice.call(document.querySelectorAll('a.exp[href$=".webp"]'));
  if (lbLinks.length && window.HTMLDialogElement) {
    var lb = document.createElement("dialog");
    lb.className = "lb";
    lb.setAttribute("aria-label", "Image viewer");
    lb.innerHTML =
      '<div class="lb__bar"><span class="lb__count"></span><button type="button" data-lb-close>Close</button></div>' +
      '<figure class="lb__stage"><img class="lb__img" alt=""></figure>' +
      '<div class="lb__foot"><div><p class="lb__title"></p><p class="lb__desc"></p></div>' +
      '<div class="lb__nav"><button type="button" data-lb-step="-1">← Prev</button><button type="button" data-lb-step="1">Next →</button></div></div>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector(".lb__img");
    var lbCount = lb.querySelector(".lb__count");
    var lbTitle = lb.querySelector(".lb__title");
    var lbDesc = lb.querySelector(".lb__desc");
    var lbPrev = lb.querySelector('[data-lb-step="-1"]');
    var lbNext = lb.querySelector('[data-lb-step="1"]');
    var lbSet = [], lbAt = 0, lbFrom = null, lbPushed = false;
    var txt = function (a, sel) { var el = a.querySelector(sel); return el ? el.textContent : ""; };
    var preload = function (a) { if (a) { var im = new Image(); im.src = a.href; } };

    var lbShow = function (i) {
      lbAt = (i + lbSet.length) % lbSet.length;
      var a = lbSet[lbAt];
      var thumb = a.querySelector("img");
      if (lbImg.getAttribute("src") !== a.href) {
        lbImg.classList.add("is-loading");
        lbImg.src = a.href;
      }
      lbImg.alt = thumb ? thumb.alt : "";
      lbCount.textContent = "[" + txt(a, ".exp__id") + "] / " + String(lbSet.length).padStart(3, "0");
      lbTitle.textContent = txt(a, ".exp__title");
      lbDesc.textContent = txt(a, ".exp__desc");
      lbPrev.disabled = lbNext.disabled = lbSet.length < 2;
      preload(lbSet[(lbAt + 1) % lbSet.length]);
      preload(lbSet[(lbAt - 1 + lbSet.length) % lbSet.length]);
    };
    var lbStep = function (d) { if (lbSet.length > 1) { lbShow(lbAt + d); tick(); } };
    lbImg.addEventListener("load", function () { lbImg.classList.remove("is-loading"); });
    lbImg.addEventListener("error", function () { lbImg.classList.remove("is-loading"); });

    lbLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" work
        e.preventDefault();
        lbSet = lbLinks.filter(function (l) { return !l.hidden; });
        lbFrom = a;
        lbShow(lbSet.indexOf(a));
        doc.classList.add("lb-lock");
        lb.showModal();
        // Give the popup its own history entry, so the browser's Back
        // (button, two-finger swipe) closes it instead of leaving the page.
        if (!lbPushed && history.pushState) { history.pushState({ lb: 1 }, ""); lbPushed = true; }
        lb.querySelector("[data-lb-close]").focus({ preventScroll: true });
        tick();
      });
      a.addEventListener("pointerenter", function () { preload(a); }, { once: true });
    });

    window.addEventListener("popstate", function () {
      if (lbPushed) { lbPushed = false; if (lb.open) lb.close(); }
    });
    lb.addEventListener("close", function () {
      doc.classList.remove("lb-lock");
      if (lbPushed) { lbPushed = false; history.back(); } // drop the popup's history entry
      if (lbFrom) lbFrom.focus({ preventScroll: true });
    });
    lb.querySelector("[data-lb-close]").addEventListener("click", function () { lb.close(); tick(); });
    lbPrev.addEventListener("click", function () { lbStep(-1); });
    lbNext.addEventListener("click", function () { lbStep(1); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); lbStep(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); lbStep(1); }
    });

    // Click on empty space around the picture closes the viewer.
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.classList.contains("lb__stage")) { lb.close(); return; }
      if (e.target !== lbImg || !lbImg.naturalWidth) return;
      var r = lbImg.getBoundingClientRect();
      var s = Math.min(r.width / lbImg.naturalWidth, r.height / lbImg.naturalHeight);
      var w = lbImg.naturalWidth * s, h = lbImg.naturalHeight * s;
      var x = e.clientX - r.left - (r.width - w) / 2, y = e.clientY - r.top - (r.height - h) / 2;
      if (x < 0 || y < 0 || x > w || y > h) lb.close();
    });

    // Swipe left/right on touch screens.
    var sx = null, sy = 0;
    lb.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) lbStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---- Album previews (About) ----------------------------------------- */
  /* Clicking the small label on a cover plays Apple's official 30-second preview of one track.
     The preview URL is looked up in the visitor's browser through the public
     iTunes Search API (JSONP, no key needed). If nothing is found, the album
     opens on Spotify instead. Only one preview plays at a time. */
  var albums = document.querySelectorAll(".album[data-track]");
  if (albums.length) {
    var audio = new Audio();
    audio.preload = "none";
    audio.volume = 0.85;
    var current = null;
    var cache = {};

    var fmt = function (t) { t = Math.max(0, Math.floor(t)); return "0:" + String(t).padStart(2, "0"); };
    var norm = function (x) { return (x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };

    var jsonp = function (url, cb) {
      var name = "__itunes" + Math.random().toString(36).slice(2);
      var script = document.createElement("script");
      var done = false;
      var finish = function (data) {
        if (done) return;
        done = true;
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        cb(data);
      };
      window[name] = finish;
      script.onerror = function () { finish(null); };
      setTimeout(function () { finish(null); }, 6000);
      script.src = url + "&callback=" + name;
      document.head.appendChild(script);
    };

    var findPreview = function (el, cb) {
      var key = el.dataset.track + "|" + el.dataset.artist;
      if (cache[key] !== undefined) { cb(cache[key]); return; }
      var countries = (el.dataset.countries || "US").split(",");
      var want = norm(el.dataset.track), artist = norm(el.dataset.artist);
      var tryNext = function (i) {
        if (i >= countries.length) { cache[key] = null; cb(null); return; }
        var url = "https://itunes.apple.com/search?media=music&entity=song&limit=25&country=" + countries[i] +
                  "&term=" + encodeURIComponent(el.dataset.artist + " " + el.dataset.track);
        jsonp(url, function (data) {
          var hit = null;
          (data && data.results || []).some(function (r) {
            var name = norm(r.trackName);
            if (r.previewUrl && norm(r.artistName).indexOf(artist.split(" ")[0]) > -1 &&
                (name === want || name.indexOf(want) === 0)) { hit = r.previewUrl; return true; }
            return false;
          });
          if (hit) { cache[key] = hit; cb(hit); } else { tryNext(i + 1); }
        });
      };
      tryNext(0);
    };

    var setState = function (el, state) {
      el.classList.toggle("is-loading", state === "loading");
      el.classList.toggle("is-playing", state === "playing");
      var btn = el.querySelector(".album__pill");
      var label = (state === "playing" ? "Pause" : "Play 30-second preview of") + " " + el.dataset.track + " by " + el.dataset.artist;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", state === "playing" ? "true" : "false");
      if (state === "idle") {
        el.querySelector(".album__time").textContent = "";
        el.querySelector(".album__progress").style.width = "0";
      }
    };

    var stop = function () {
      if (!current) return;
      audio.pause();
      setState(current, "idle");
      current = null;
    };

    audio.addEventListener("timeupdate", function () {
      if (!current) return;
      var d = audio.duration || 30;
      current.querySelector(".album__time").textContent = fmt(audio.currentTime) + " / " + fmt(d);
      current.querySelector(".album__progress").style.width = Math.min(100, (audio.currentTime / d) * 100) + "%";
    });
    audio.addEventListener("ended", stop);

    albums.forEach(function (el) {
      // phones: the whole cover is the play/pause target
      el.querySelector(".album__cover").addEventListener("click", function (e) {
        if (window.innerWidth >= 810 || e.target.closest(".album__pill")) return;
        el.querySelector(".album__pill").click();
      });
      el.querySelector(".album__pill").addEventListener("click", function () {
        if (el.classList.contains("no-preview")) { window.open(el.dataset.fallback, "_blank", "noopener"); return; }
        if (current === el) {                       // toggle pause / resume on the same album
          if (audio.paused) { audio.play(); setState(el, "playing"); }
          else { audio.pause(); el.classList.remove("is-playing"); el.querySelector(".album__pill").setAttribute("aria-pressed", "false"); }
          return;
        }
        stop();
        current = el;
        setState(el, "loading");
        findPreview(el, function (url) {
          if (current !== el) return;               // another album was clicked meanwhile
          if (!url) {                               // no preview: next click opens Spotify instead
            setState(el, "idle");
            current = null;
            el.classList.add("no-preview");
            el.querySelector(".album__song").textContent = "Listen on Spotify";
            el.querySelector(".album__pill").setAttribute("aria-label", "Listen to " + el.dataset.track + " on Spotify");
            return;
          }
          audio.src = url;
          var p = audio.play();
          if (p && p.then) {
            p.then(function () { if (current === el) setState(el, "playing"); },
                   function () { setState(el, "idle"); current = null; });
          } else { setState(el, "playing"); }
        });
      });
    });
  }

  /* ---- Reading progress (case studies) --------------------------------- */
  var progEls = document.querySelectorAll("[data-progress]");
  if (progEls.length) {
    var progBusy = false;
    var progUpdate = function () {
      progBusy = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      progEls.forEach(function (el) { el.textContent = p + "%"; });
    };
    window.addEventListener("scroll", function () {
      if (progBusy) return;
      progBusy = true;
      requestAnimationFrame(progUpdate);
    }, { passive: true });
    window.addEventListener("resize", progUpdate);
    progUpdate();
  }

  /* ---- Prefetch internal pages on hover/touch so navigation feels instant -- */
  var prefetched = {};
  function prefetch(e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.origin !== location.origin || a.target === "_blank") return;
    var url = a.href.split("#")[0];
    if (!url || url === location.href.split("#")[0] || prefetched[url]) return;
    prefetched[url] = true;
    var l = document.createElement("link");
    l.rel = "prefetch"; l.href = url;
    document.head.appendChild(l);
  }
  document.addEventListener("pointerover", prefetch, { passive: true });
  document.addEventListener("touchstart", prefetch, { passive: true });

  /* ---- Footer year ------------------------------------------------------ */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
