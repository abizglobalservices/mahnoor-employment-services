/* Mahnoor Employment Services interaction layer v1.
   Framer appear states recreated: word spans + containers reveal on scroll,
   cards wait until fully in view (Sardar scroll rule), services section pins
   while scroll drives the card row, safety timers never leave content blank. */
(function () {
  "use strict";
  var WHATSAPP_NUMBER = ""; /* Sardar se number milte hi yahan likh dein, WhatsApp send on ho jayega */
  var EASE = "cubic-bezier(.22,1,.36,1)";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn(e); } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function visible(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }

  /* ---------- Reveal animations ---------- */
  function reveal(el, delay) {
    var r0 = el.getBoundingClientRect();
    if (!r0.width && !r0.height) {
      var kid = el.querySelector("*");
      var kr = kid ? kid.getBoundingClientRect() : null;
      if (!kr || (!kr.width && !kr.height)) return;
    }
    if (REDUCED) { el.style.transition = "none"; el.style.opacity = "1"; el.style.transform = "none"; el.style.filter = "none"; el.dataset.mhShown = "1"; return; }
    var dur = window.innerWidth <= 809 ? ".5s" : ".85s";
    el.style.transition = "opacity " + dur + " " + EASE + " " + (delay || 0) + "ms, transform " + dur + " " + EASE + " " + (delay || 0) + "ms, filter " + dur + " " + EASE + " " + (delay || 0) + "ms";
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      el.style.opacity = "1";
      el.style.transform = "none";
      el.style.filter = "blur(0px)";
    }); });
    el.dataset.mhShown = "1";
  }
  function fullyInView(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.height > vh) return r.top < vh * 0.5;
    return r.top >= -2 && r.bottom <= vh + 2;
  }
  function isCard(el) {
    var n = el.getAttribute("data-framer-name") || "";
    return /Card|Default|Step|Milestone|Member|Post|Work Item/.test(n);
  }
  safe(function () {
    var wordSpans = [], containers = [];
    $all("[style]").forEach(function (el) {
      var s = el.getAttribute("style") || "";
      if (/opacity:\s*0\.001/.test(s)) wordSpans.push(el);
      else if (/opacity:\s*0(?![\d.])/.test(s) || el.hasAttribute("data-framer-appear-id")) containers.push(el);
    });
    var groups = new Map();
    wordSpans.forEach(function (sp) {
      var p = sp.closest("h1,h2,h3,h4,h5,p") || sp.parentNode;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(sp);
    });
    var pending = [];
    groups.forEach(function (spans, parent) { pending.push({ el: parent, spans: spans, card: false, seenAt: 0 }); });
    containers.forEach(function (el) {
      var dn = el.getAttribute("data-framer-name") || "";
      if (dn === "Drawer" || dn === "Label Hover" || dn === "Hover Fill" || dn === "Answer") return;
      if (window.innerWidth <= 809 && el.closest && (el.closest('[data-framer-name="Card Row"]') || el.closest('[data-framer-name="List"]') || el.closest('[data-cat]') || el.closest('[data-framer-name="Member"]') || el.closest('[data-framer-name="Milestone"]') || el.closest('[data-framer-name="Questions"]') || el.closest('a[href^="blog.html#"]'))) {
        /* These cards get their motion from the phone sticky-stack code, so they skip the reveal queue. They must still be shown: their Framer appear state is opacity:0 with a 24px drop, and skipping the queue without showing them left whole cards invisible on phones (Services page list cards sat at opacity 0). */
        el.style.opacity = "1";
        el.style.transform = "none";
        el.style.filter = "none";
        return;
      }
      pending.push({ el: el, spans: null, card: isCard(el), seenAt: 0 });
    });
    $all(".mh-guide").forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(24px)";
      pending.push({ el: el, spans: null, card: true, seenAt: 0 });
    });
    function show(item) {
      if (item.done) return;
      item.done = true;
      var STAG = window.innerWidth <= 809 ? 20 : 60;
      var base = 0;
      var dn = item.el.getAttribute && item.el.getAttribute("data-framer-name");
      if (item.el.closest && item.el.closest('[data-framer-name="Hero"]')) {
        if (dn === "Buttons") base = 300;
        else if (dn === "Booking Card") base = 450;
        else if (item.spans) base = 80;
      }
      if (item.spans) {
        item.spans.forEach(function (sp, i) { reveal(sp, base + i * STAG); });
        setTimeout(function () {
          item.spans.forEach(function (sp) {
            if (sp.getClientRects().length) sp.style.display = "inline";
            sp.style.transform = "none";
          });
        }, item.spans.length * STAG + 1000);
      } else {
        var delay = base;
        if (item.el.hasAttribute && item.el.hasAttribute("data-cat")) {
          var sibs = $all("[data-cat]");
          var idx = sibs.indexOf(item.el);
          delay = window.innerWidth <= 809 ? Math.min(idx * 60, 240) : (idx % 3) * 80;
        }
        reveal(item.el, delay);
      }
    }
    function rectOf(item) {
      var r = item.el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0 && item.spans && item.spans.length) r = item.spans[0].getBoundingClientRect();
      return r;
    }
    function check() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var now = Date.now();
      pending.forEach(function (item) {
        if (item.done) return;
        var r = rectOf(item);
        if (r.height === 0 && r.width === 0) return;
        var inView = r.bottom > 0 && r.top < vh;
        if (!inView) return;
        if (!item.seenAt) item.seenAt = now;
        if (item.card) {
          var mobile = window.innerWidth <= 809;
          var visH = Math.min(r.bottom, vh) - Math.max(r.top, 0);
          var ratio = r.height > 0 ? visH / r.height : 0;
          var ready = mobile ? (r.top < vh * 0.85 && r.bottom > vh * 0.1) : (fullyInView(item.el) || ratio >= 0.85);
          if (ready) show(item);
          else if (now - item.seenAt > (mobile ? 600 : 900)) show(item);
        } else if (r.top < vh * 0.92) show(item);
      });
    }
    var checkQueued = false;
    function queueCheck() {
      if (checkQueued) return;
      checkQueued = true;
      requestAnimationFrame(function () { checkQueued = false; check(); });
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function () { queueCheck(); }, { rootMargin: "0px 0px -8% 0px", threshold: [0, 0.05, 0.25, 0.6, 0.9, 1] });
      pending.forEach(function (item) {
        try { io.observe(item.el); } catch (e) {}
        if (item.spans && item.spans.length) { try { io.observe(item.spans[0]); } catch (e) {} }
      });
    }
    window.addEventListener("scroll", queueCheck, { passive: true });
    window.addEventListener("resize", check);
    setTimeout(check, 250);
    setInterval(check, 500);
    setInterval(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      wordSpans.forEach(function (sp) {
        if (sp.dataset.mhShown) return;
        var r = sp.getBoundingClientRect();
        if ((r.height || r.width) && r.bottom > 0 && r.top < vh) reveal(sp, 0);
      });
    }, 2000);
    setTimeout(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      pending.forEach(function (item) {
        if (item.done) return;
        var r = rectOf(item);
        if ((r.height || r.width) && r.bottom > 0 && r.top < vh) show(item);
      });
    }, 15000);
  });

  /* ---------- Marquee speed ---------- */
  safe(function () {
    var track = $(".mh-marquee-track");
    if (!track || REDUCED) return;
    function setSpeed() {
      var half = track.scrollWidth / 2;
      if (half > 0) track.style.animationDuration = (half / 70) + "s";
    }
    setSpeed();
    window.addEventListener("resize", setSpeed);
    setTimeout(setSpeed, 600);
  });

  /* ---------- Methodology covered-card scale/dim + photo parallax ---------- */
  safe(function () {
    if (REDUCED) return;
    var stepCards = $all('[data-framer-name="Purple"],[data-framer-name="Yellow"],[data-framer-name="Dark"]').filter(visible);
    var photos = [];
    $all('[data-framer-name="Photo"] img').forEach(function (img) {
      if (!img.closest('[data-framer-name="Slider Wrap"]') && !img.closest('[data-framer-name="Work Slider"]') && !img.closest('a[href^="#article-"]')) photos.push(img);
    });
    $all('[data-framer-name="List"] [data-framer-name="Image"] img').forEach(function (img) { photos.push(img); });
    if (!stepCards.length && !photos.length) return;
    var queued = false;
    function update() {
      queued = false;
      var vh = window.innerHeight || 800;
      stepCards.forEach(function (card, i) {
        var next = stepCards[i + 1];
        if (!next) return;
        var r = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (r.bottom - nr.top) / r.height));
        card.style.transform = "scale(" + (1 - 0.02 * p) + ") rotate(" + (-0.6 * p) + "deg)";
        card.style.transformOrigin = "top center";
      });
      photos.forEach(function (img) {
        var frame = img.parentElement;
        var r = (frame || img).getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = (vh - r.top) / (vh + r.height);
        img.style.transform = "translateY(" + ((p - 0.5) * 12) + "px) scale(1.08)";
      });
    }
    window.addEventListener("scroll", function () {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  });

  /* ---------- Page transition fade ---------- */
  safe(function () {
    if (REDUCED) return;
    document.body.style.transition = "opacity .2s ease";
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (!/\.html($|\?|#)/.test(href) || a.target === "_blank") return;
      if (href.split("#")[0] === location.pathname.split("/").pop() && href.indexOf("#") >= 0) return;
      e.preventDefault();
      document.body.style.opacity = "0";
      setTimeout(function () { window.location.href = href; }, 160);
    });
    window.addEventListener("pageshow", function () { document.body.style.opacity = "1"; });
  });

  /* ---------- About photo scrub (desktop) ---------- */
  safe(function () {
    if (REDUCED || window.innerWidth <= 809) return;
    var stats = $('[data-framer-name="Stats"]');
    if (!stats) return;
    var section = stats.closest("section") || stats.parentElement;
    var photo = section ? section.querySelector('[data-framer-name="Photo"] img') : null;
    if (!photo) return;
    var queued2 = false;
    function scrub() {
      queued2 = false;
      var r = section.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
      photo.style.transform = "translateX(" + (40 * (1 - p)) + "px) rotate(" + (3 * (1 - p)) + "deg) scale(1.05)";
    }
    window.addEventListener("scroll", function () { if (!queued2) { queued2 = true; requestAnimationFrame(scrub); } }, { passive: true });
    scrub();
  });

  /* ---------- CTA video play/pause on view ---------- */
  safe(function () {
    $all(".mh-cta-video").forEach(function (v) {
      v.muted = true;
      if (REDUCED) { v.removeAttribute("autoplay"); v.pause(); return; }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); });
        }, { threshold: 0.15 }).observe(v);
      }
    });
  });

  /* ---------- Button label colours by fill luminance ---------- */
  safe(function () {
    function lum(rgb) {
      var m = /\d+/g.exec(rgb || "");
      if (!m) return 1;
      var parts = (rgb.match(/\d+/g) || [255, 255, 255]).map(Number);
      return (0.299 * parts[0] + 0.587 * parts[1] + 0.114 * parts[2]) / 255;
    }
    $all("a").forEach(function (a) {
      var hf = a.querySelector('[data-framer-name="Hover Fill"]');
      if (!hf) return;
      var fillLum = lum(getComputedStyle(hf).backgroundColor);
      var btnLum = lum(getComputedStyle(a).backgroundColor);
      var label = a.querySelector('[data-framer-name="Label"]');
      var hover = a.querySelector('[data-framer-name="Label Hover"]');
      if (label) label.style.color = btnLum < 0.45 ? "#ffffff" : "#0a1f44";
      if (hover) hover.style.color = fillLum < 0.45 ? "#ffffff" : "#0a1f44";
    });
  });

  /* ---------- Phone service cards: sticky stack like steps ---------- */
  safe(function () {
    if (window.innerWidth > 809) return;
    var groups = [];
    $all('[data-framer-name="Card Row"]').forEach(function (row) {
      /* Sticky only sticks to the screen when no ancestor is its own scroll box. The Framer row ships overflow:auto, which trapped the sticky cards inside the row (first card shifted down over the second, titles cut, no stacking on scroll). Force it visible on phones. */
      row.style.overflow = "visible";
      var kids = Array.prototype.slice.call(row.children).filter(function (c) { return c.offsetWidth > 0; });
      if (kids.length) groups.push(kids);
    });
    var listCards = $all('[data-framer-name="List"] a.framer-HmiYp').filter(function (c) { return c.offsetWidth > 0; });
    if (listCards.length) groups.push(listCards);
    if (!groups.length) return;
    groups.forEach(function (cards) {
      cards.forEach(function (card, i) {
        card.style.position = "sticky";
        card.style.top = (86 + i * 14) + "px";
        card.style.zIndex = String(i + 1);
        card.style.transformOrigin = "top center";
        card.style.willChange = "transform";
        card.style.opacity = "1";
      });
    });
    if (REDUCED) return;
    var queued3 = false;
    function stackFx() {
      queued3 = false;
      groups.forEach(function (cards) {
        cards.forEach(function (card, i) {
          var next = cards[i + 1];
          if (!next) { card.style.transform = "none"; return; }
          var r = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
          var p = Math.min(1, Math.max(0, (r.bottom - nr.top) / r.height));
          card.style.transform = "scale(" + (1 - 0.03 * p) + ") rotate(" + (-0.7 * p) + "deg)";
        });
      });
    }
    window.addEventListener("scroll", function () { if (!queued3) { queued3 = true; requestAnimationFrame(stackFx); } }, { passive: true });
    window.addEventListener("resize", stackFx);
    stackFx();
  });

  /* ---------- Phone cards: sticky stack like services (blog, team, journey, insights) + FAQ rise ---------- */
  safe(function () {
    if (window.innerWidth > 809) return;
    var groups = [];
    var blog = $all("[data-cat]");
    if (blog.length) groups.push(blog);
    var team = $all('[data-framer-name="Member"]');
    if (team.length) groups.push(team);
    var journey = $all('[data-framer-name="Milestone"]');
    if (journey.length) groups.push(journey);
    var insights = $all('a[href^="blog.html#"]');
    if (insights.length) groups.push(insights);
    groups.forEach(function (cards) {
      cards.forEach(function (card, i) {
        card.style.position = "sticky";
        card.style.top = (86 + (i % 6) * 14) + "px";
        card.style.zIndex = String(i + 1);
        card.style.transformOrigin = "top center";
        card.style.willChange = "transform";
        card.style.opacity = "1";
      });
    });
    var faqItems = [];
    $all('[data-framer-name="Question Row"]').forEach(function (row) {
      var item = row.parentElement;
      while (item && !item.querySelector('[data-framer-name="Answer"]')) item = item.parentElement;
      if (item && faqItems.indexOf(item) < 0) faqItems.push(item);
    });
    if (REDUCED) return;
    var queued4 = false;
    function fx() {
      queued4 = false;
      var vh = window.innerHeight || 800;
      groups.forEach(function (cards) {
        cards.forEach(function (card, i) {
          if (!card.offsetWidth) return;
          if (card.hasAttribute && card.hasAttribute("data-cat") && card.style.display === "none") return;
          var next = null;
          for (var j = i + 1; j < cards.length; j++) {
            if (cards[j].offsetWidth && !(cards[j].hasAttribute && cards[j].hasAttribute("data-cat") && cards[j].style.display === "none")) { next = cards[j]; break; }
          }
          if (!next) { card.style.transform = "none"; return; }
          var r = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
          var p = Math.min(1, Math.max(0, (r.bottom - nr.top) / r.height));
          card.style.transform = "scale(" + (1 - 0.04 * p) + ") rotate(" + (-0.8 * p) + "deg)";
        });
      });
      faqItems.forEach(function (card) {
        if (!card.offsetWidth) return;
        var r = card.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) return;
        var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.7)));
        var e = 1 - Math.pow(1 - p, 2);
        card.style.transform = "translateY(" + ((1 - e) * 90) + "px) scale(" + (0.95 + 0.05 * e) + ")";
        card.style.opacity = String(0.15 + 0.85 * e);
      });
    }
    window.addEventListener("scroll", function () { if (!queued4) { queued4 = true; requestAnimationFrame(fx); } }, { passive: true });
    window.addEventListener("resize", fx);
    fx();
  });

  /* ---------- Image loading priority ---------- */
  safe(function () {
    $all("img").forEach(function (img) {
      img.decoding = "async";
      if (img.closest('[data-framer-name="Card Row"]') || img.closest('[data-framer-name="List"]') || img.closest('[data-framer-name="Work Slider"]')) {
        img.loading = "eager";
      }
    });
  });

  /* ---------- Counters ---------- */
  safe(function () {
    function animate(el) {
      var end = parseInt(el.getAttribute("data-target"), 10);
      if (isNaN(end)) { el.textContent = el.getAttribute("data-target"); return; }
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 1500, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    var counters = $all(".mh-counter");
    function checkC() {
      counters.forEach(function (el) {
        if (el.dataset.done) return;
        var r = el.getBoundingClientRect();
        var vh2 = window.innerHeight || 800;
        if ((r.top >= 0 && r.bottom <= vh2) || r.top < vh2 * 0.5 && r.bottom > 0) { el.dataset.done = "1"; animate(el); }
      });
    }
    window.addEventListener("scroll", checkC, { passive: true });
    setTimeout(checkC, 500);
    setInterval(checkC, 600);
  });

  /* ---------- Header drawer (mega menu + mobile) ---------- */
  safe(function () {
    var drawers = $all('[data-framer-name="Drawer"]');
    if (!drawers.length) return;
    var triggers = $all('[data-framer-name="Home Trigger"],[data-framer-name="Services Trigger"],[data-framer-name="Pages Trigger"]');
    var desktopNav = $('[data-framer-name="Desktop"]');
    var mega = null;
    if (desktopNav && triggers.length && !desktopNav.querySelector('[data-framer-name="Drawer"]')) {
      mega = document.createElement("div");
      mega.className = "mh-mega";
      mega.innerHTML = drawers[0].innerHTML;
      desktopNav.appendChild(mega);
    }
    function openDrawer(d) {
      if (mega) { mega.classList.add("mh-open"); return; }
      drawers.forEach(function (x) { x.classList.toggle("mh-open", x === d); });
    }
    function closeDrawers() {
      drawers.forEach(function (x) { x.classList.remove("mh-open"); });
      if (mega) mega.classList.remove("mh-open");
    }
    triggers.forEach(function (t) {
      t.style.cursor = "pointer";
      t.addEventListener("mouseenter", function () { openDrawer(drawers[0]); });
      t.addEventListener("click", function () {
        var name = t.getAttribute("data-framer-name");
        if (name === "Services Trigger") { window.location.href = "services.html"; return; }
        if (name === "Home Trigger") { window.location.href = "index.html"; return; }
        if (mega) { mega.classList.toggle("mh-open"); return; }
        drawers[0].classList.toggle("mh-open");
      });
    });
    var nav = $('[data-framer-name="Desktop"]');
    if (nav) nav.addEventListener("mouseleave", closeDrawers);
    $all('[data-framer-name="Menu Button"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        var d = drawers[drawers.length - 1];
        d.classList.toggle("mh-open");
      });
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest('[data-framer-name="Drawer"]') && !e.target.closest('[data-framer-name="Menu Button"]') &&
          !e.target.closest('[data-framer-name="Pages Trigger"]')) closeDrawers();
    });
  });

  /* ---------- Pinned services scroll track ---------- */
  safe(function () {
    var track = $('[data-framer-name="Services Scroll Track"]');
    if (!track) return;
    var section = track.querySelector('[data-framer-name="Services"]') || track.firstElementChild;
    if (!section) return;
    var state = { row: null, overflow: 0, pin: false };
    function measure() {
      var rows = $all('[data-framer-name="Card Row"]', track).filter(visible);
      var row = rows[0] || null;
      state.row = row;
      if (!row) { state.pin = false; return; }
      var slider = row.closest('[data-framer-name="Service Slider"]') || row.parentElement;
      var viewW = slider ? slider.clientWidth : window.innerWidth;
      state.overflow = Math.max(0, row.scrollWidth - viewW);
      var mobile = window.innerWidth <= 809;
      state.pin = !mobile && state.overflow > 40;
      if (state.pin) {
        section.classList.add("mh-pin-section");
        track.style.height = (section.offsetHeight + state.overflow) + "px";
        row.style.overflow = "visible";
      } else {
        section.classList.remove("mh-pin-section");
        track.style.height = "";
        row.style.transform = "";
        if (mobile) { row.style.overflowX = "auto"; }
      }
    }
    var targetP = 0, shownP = 0, rafId = null;
    function applyP() {
      shownP += (targetP - shownP) * 0.14;
      if (Math.abs(targetP - shownP) < 0.0005) shownP = targetP;
      if (state.row) state.row.style.transform = "translateX(" + (-shownP * state.overflow) + "px)";
      var bar = $('[data-framer-name="Progress"]', track);
      if (bar) bar.style.transform = "scaleX(" + shownP + ")";
      if (shownP !== targetP) rafId = requestAnimationFrame(applyP); else rafId = null;
    }
    function onScroll() {
      if (!state.pin || !state.row) return;
      var rect = track.getBoundingClientRect();
      var total = track.offsetHeight - section.offsetHeight;
      if (total <= 0) return;
      targetP = Math.min(1, Math.max(0, -rect.top / total));
      if (!rafId) rafId = requestAnimationFrame(applyP);
    }
    measure();
    window.addEventListener("resize", function () { measure(); onScroll(); });
    window.addEventListener("scroll", onScroll, { passive: true });
    setTimeout(function () { measure(); onScroll(); }, 600);
    setTimeout(function () { measure(); onScroll(); }, 2000);
  });

  /* ---------- Work slider drag scroll ---------- */
  safe(function () {
    $all('[data-framer-name="Work Slider"]').forEach(function (slider) {
      slider.style.cursor = "grab";
      slider.addEventListener("dragstart", function (e) { e.preventDefault(); });
      $all("a,img", slider).forEach(function (el) { el.setAttribute("draggable", "false"); });
      var down = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, raf = null;
      function pitch() {
        var first = slider.children[0];
        if (!first) return 320;
        var gap = parseFloat(getComputedStyle(slider).columnGap || getComputedStyle(slider).gap) || 20;
        return first.offsetWidth + gap;
      }
      function snap() {
        var p = pitch();
        var target = Math.round(slider.scrollLeft / p) * p;
        var from = slider.scrollLeft, t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var pr = Math.min((ts - t0) / 250, 1);
          slider.scrollLeft = from + (target - from) * (1 - Math.pow(1 - pr, 3));
          if (pr < 1) raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
      }
      slider.addEventListener("pointerdown", function (e) {
        down = true; startX = lastX = e.clientX; startScroll = slider.scrollLeft; vel = 0; lastT = performance.now();
        if (raf) cancelAnimationFrame(raf);
        try { slider.setPointerCapture(e.pointerId); } catch (err) {}
        slider.classList.add("mh-dragging");
        slider.style.cursor = "grabbing";
      });
      slider.addEventListener("pointermove", function (e) {
        if (!down) return;
        var now = performance.now();
        var dx = e.clientX - lastX;
        if (now > lastT) vel = -dx / (now - lastT) * 16;
        lastX = e.clientX; lastT = now;
        slider.scrollLeft = startScroll - (e.clientX - startX);
      });
      function release() {
        if (!down) return;
        down = false;
        slider.classList.remove("mh-dragging");
        slider.style.cursor = "grab";
        if (REDUCED || Math.abs(vel) < 1) { snap(); return; }
        function glide() {
          slider.scrollLeft += vel;
          vel *= 0.95;
          if (Math.abs(vel) > 0.5) raf = requestAnimationFrame(glide); else snap();
        }
        raf = requestAnimationFrame(glide);
      }
      slider.addEventListener("pointerup", release);
      slider.addEventListener("pointercancel", release);
      if (!REDUCED) {
        var originals = Array.prototype.slice.call(slider.children);
        originals.forEach(function (c) { slider.appendChild(c.cloneNode(true)); });
        var halfW = 0, autoOn = true, resumeAt = 0;
        function measureHalf() { halfW = slider.scrollWidth / 2; }
        measureHalf();
        window.addEventListener("resize", measureHalf);
        setTimeout(measureHalf, 800);
        slider.addEventListener("pointerdown", function () { autoOn = false; });
        slider.addEventListener("pointerup", function () { resumeAt = performance.now() + 3000; });
        function centerScale() {
          if (window.innerWidth > 809) {
            Array.prototype.forEach.call(slider.children, function (card) { card.style.transform = "scale(1)"; card.style.opacity = "1"; });
            return;
          }
          var r = slider.getBoundingClientRect();
          var cx = r.left + r.width / 2;
          Array.prototype.forEach.call(slider.children, function (card) {
            var cr = card.getBoundingClientRect();
            var d = Math.min(Math.abs(cr.left + cr.width / 2 - cx) / (r.width / 2), 1);
            card.style.transform = "scale(" + (1 - 0.08 * d) + ")";
            card.style.opacity = String(1 - 0.25 * d);
          });
        }
        (function drift() {
          requestAnimationFrame(drift);
          if (!autoOn && performance.now() > resumeAt) autoOn = true;
          if (autoOn && !down) {
            slider.scrollLeft += 1.1;
            if (halfW > 0 && slider.scrollLeft >= halfW) slider.scrollLeft -= halfW;
          }
          centerScale();
        })();
      }
    });
  });


  /* ---------- About image animation: reference code (Maidly) applied directly ----------
     Reference logic (extracted from the reference site bundle): the photo in the
     Scroll Down slot (e) starts in its container (n) rotated -6deg at scale .85.
     Progress S (scroll to start-centre) straightens/scales it; progress C (start-centre
     to About-centre) morphs width/height and translates it diagonally into the
     About Image slot, then swaps visibility. Smoothing 1-exp(-9dt), easeInOutQuad.
     Phone (<810px): animation off, slot photo static. */
  safe(function () {
    var dests = $all('[data-framer-name="About Image"]');
    var slot = document.querySelector('[data-framer-name="Image Slot"]');
    if (!dests.length || !slot) return;
    var e = slot.querySelector('[data-framer-name="Image"]') || slot.firstElementChild;
    var n = slot;
    if (!e) return;
    var dest = dests.filter(function (d) { return d.getBoundingClientRect().width > 0; })[0] || dests[0];
    e.style.transformOrigin = "50% 50%";
    e.style.willChange = "transform, width, height";
    e.style.position = "relative";
    e.style.zIndex = "6";
    var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var easeInOut = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
    var c = -1, l = -1, swapped = false, mode = "", last = 0, lastKey = "";
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (window.innerWidth < 810) {
        if (mode !== "phone") {
          mode = "phone"; c = -1; swapped = false;
          e.style.width = ""; e.style.height = ""; e.style.transform = ""; e.style.visibility = "";
          dests.forEach(function (d) { d.style.opacity = ""; });
        }
        return;
      }
      mode = "desktop";
      var vh = window.innerHeight, sy = window.scrollY;
      var gr = n.getBoundingClientRect(), dr = dest.getBoundingClientRect();
      var v = gr.top + sy, y = dr.top + sy;
      var b = v + gr.height / 2 - vh / 2;
      var x = y + dr.height / 2 - vh / 2;
      var S = b > 0 ? clamp(sy / b) : 1;
      var C = x > b ? clamp((sy - b) / (x - b)) : 1;
      if (c < 0) { c = C; l = S; }
      else {
        var f = 1 - Math.exp(-9 * dt);
        c += (C - c) * f; l += (S - l) * f;
        if (Math.abs(C - c) < 5e-4) c = C;
        if (Math.abs(S - l) < 5e-4) l = S;
      }
      var w = easeInOut(c);
      var T = lerp(gr.width, dr.width, w);
      var E = lerp(gr.height, dr.height, w);
      var D = lerp(0, dr.left - gr.left, w);
      var O = lerp(0, y - v, w);
      var ee = 1 - (1 - l) * (1 - w);
      var k = 0.85 + 0.15 * ee;
      var te = -6 * (1 - ee);
      if (!swapped && c >= 0.999) swapped = true;
      else if (swapped && c < 0.99) swapped = false;
      var key = [T, E, D, O, k, te, swapped].map(function (v2) { return typeof v2 === "number" ? v2.toFixed(2) : v2; }).join("|");
      if (key !== lastKey) {
        lastKey = key;
        e.style.width = T + "px";
        e.style.height = E + "px";
        e.style.transform = "translate3d(" + D + "px, " + O + "px, 0) rotate(" + te + "deg) scale(" + k + ")";
        e.style.visibility = swapped ? "hidden" : "visible";
        dests.forEach(function (d) { d.style.opacity = swapped ? "1" : "0"; });
      }
    }
    requestAnimationFrame(frame);
  });

  /* ---------- Promise heading below its pill ---------- */
  safe(function () {
    var heads = $all("h1,h2,h3,div,p").filter(function (e) { return e.children.length && e.textContent.indexOf("Hiring made clear") > -1 && e.textContent.length < 80; });
    var h = heads[heads.length - 1];
    if (!h) return;
    var e = h;
    for (var i = 0; i < 6 && e; i++) {
      if (/our promise/i.test(e.textContent) && e !== h) { e.classList.add("mh-promise-head"); break; }
      e = e.parentElement;
    }
  });

  /* ---------- Promise (testimonial) slider ---------- */
  safe(function () {
    var wraps = $all('[data-framer-name="Slider Wrap"]').filter(visible);
    var wrap = wraps[0] || $('[data-framer-name="Slider Wrap"]');
    if (!wrap) return;
    var slider = wrap.querySelector('[data-framer-name="Testimonial Slider"]');
    if (!slider) return;
    var count = slider.children.length;
    if (count < 2) return;
    var index = 0, timer = null;
    function pitch() {
      for (var i = 0; i < slider.children.length; i++) {
        if (slider.children[i].offsetWidth > 0) return slider.children[i].offsetWidth + 20;
      }
      return wrap.clientWidth;
    }
    function go(i) {
      index = (i + count) % count;
      slider.style.transform = "translateX(" + (-index * pitch()) + "px)";
    }
    function auto() { /* reference slider is manual only */ }
    function stop() { if (timer) clearInterval(timer); }
    var prev = $('[data-framer-name="Previous"]'), next = $('[data-framer-name="Next"]');
    if (prev) prev.addEventListener("click", function () { stop(); go(index - 1); auto(); });
    if (next) next.addEventListener("click", function () { stop(); go(index + 1); auto(); });
    window.addEventListener("resize", function () { go(index); });
    var dragX = null, dragBase = 0;
    wrap.style.cursor = "grab";
    wrap.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      dragX = e.clientX;
      var m = /translateX\((-?[\d.]+)px\)/.exec(slider.style.transform || "");
      dragBase = m ? parseFloat(m[1]) : 0;
      slider.style.transition = "none";
      stop();
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    });
    wrap.addEventListener("pointermove", function (e) {
      if (dragX === null) return;
      slider.style.transform = "translateX(" + (dragBase + (e.clientX - dragX)) + "px)";
    });
    function endDrag(e) {
      if (dragX === null) return;
      var dx = e.clientX - dragX;
      dragX = null;
      slider.style.transition = "";
      go(index + (dx < -60 ? 1 : dx > 60 ? -1 : 0));
      auto();
    }
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);
    var touchX = null;
    wrap.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    wrap.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
    go(0); auto();
  });

  /* ---------- Before / After comparison ---------- */
  safe(function () {
    $all(".mh-comparison").forEach(function (comp) {
      var after = comp.querySelector('[data-framer-name="After"]');
      var divider = comp.querySelector('[data-framer-name="Divider Layer"]');
      if (!after) return;
      function setPos(clientX) {
        var r = comp.getBoundingClientRect();
        var p = Math.min(0.96, Math.max(0.04, (clientX - r.left) / r.width));
        after.style.clipPath = "inset(0 0 0 " + (p * 100) + "%)";
        if (divider) { divider.style.left = (p * 100) + "%"; divider.style.transform = "translateX(-50%)"; }
      }
      function init() {
        var r = comp.getBoundingClientRect();
        setPos(r.left + r.width * 0.5);
      }
      var dragging = false, hinted = false, hintRaf = null;
      comp.addEventListener("pointerdown", function (e) {
        dragging = true; hinted = true;
        if (hintRaf) cancelAnimationFrame(hintRaf);
        comp.classList.add("mh-dragging");
        comp.setPointerCapture(e.pointerId); setPos(e.clientX);
      });
      comp.addEventListener("pointermove", function (e) { if (dragging) setPos(e.clientX); });
      comp.addEventListener("pointerup", function () { dragging = false; comp.classList.remove("mh-dragging"); });
      comp.addEventListener("pointercancel", function () { dragging = false; comp.classList.remove("mh-dragging"); });
      if (!REDUCED && "IntersectionObserver" in window) {
        var io2 = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting || hinted) return;
            hinted = true;
            io2.disconnect();
            var r0 = comp.getBoundingClientRect();
            var t0 = null;
            function hint(ts) {
              if (!t0) t0 = ts;
              var pr = Math.min((ts - t0) / 1200, 1);
              var p = 0.5 + Math.sin(pr * Math.PI) * 0.16;
              setPos(r0.left + r0.width * p);
              if (pr < 1) hintRaf = requestAnimationFrame(hint);
            }
            hintRaf = requestAnimationFrame(hint);
          });
        }, { threshold: 0.85 });
        io2.observe(comp);
      }
      setTimeout(init, 300);
      window.addEventListener("resize", init);
    });
  });

  /* ---------- FAQ accordion ---------- */
  safe(function () {
    var items = [];
    $all('[data-framer-name="Question Row"]').forEach(function (row) {
      var item = row.parentElement;
      while (item && !item.querySelector('[data-framer-name="Answer"]')) item = item.parentElement;
      if (item && items.indexOf(item) < 0) items.push(item);
    });
    if (!items.length) return;
    function qText(item) {
      var row = item.querySelector('[data-framer-name="Question Row"]');
      return row ? row.textContent.replace(/\s+/g, " ").trim().toLowerCase() : "";
    }
    var groups = new Map();
    items.forEach(function (item) {
      var k = qText(item);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
      var ans = item.querySelector('[data-framer-name="Answer"]');
      if (ans) {
        ans.style.display = "block";
        ans.style.overflow = "hidden";
        ans.style.transition = REDUCED ? "none" : "height .45s cubic-bezier(.22,1,.36,1), opacity .35s ease .08s";
        ans.addEventListener("transitionend", function (e) {
          if (e.propertyName === "height" && item.classList.contains("mh-faq-open")) ans.style.height = "auto";
        });
      }
      $all('[data-framer-name="Vertical"]', item).forEach(function (v) { v.style.transform = ""; });
      var row = item.querySelector('[data-framer-name="Question Row"]');
      if (row) {
        row.setAttribute("tabindex", "0");
        row.setAttribute("role", "button");
        row.setAttribute("aria-expanded", "false");
        row.style.cursor = "pointer";
      }
    });
    function setOpen(item, open) {
      var ans = item.querySelector('[data-framer-name="Answer"]');
      item.classList.toggle("mh-faq-open", open);
      var row = item.querySelector('[data-framer-name="Question Row"]');
      if (row) row.setAttribute("aria-expanded", open ? "true" : "false");
      item.querySelectorAll(".framer-v-qmpf2l,.framer-v-a6gtko").forEach(function (el) {
        el.classList.toggle("framer-v-qmpf2l", open);
        el.classList.toggle("framer-v-a6gtko", !open);
      });
      if (!ans) return;
      if (open) {
        ans.style.height = "auto";
        var h = ans.scrollHeight;
        ans.style.height = "0px";
        void ans.offsetHeight;
        ans.style.height = h + "px";
        ans.style.opacity = "1";
      } else {
        ans.style.height = ans.scrollHeight + "px";
        void ans.offsetHeight;
        ans.style.height = "0px";
        ans.style.opacity = "0";
      }
    }
    function setGroup(key, open) { groups.get(key).forEach(function (it) { setOpen(it, open); }); }
    var keys = Array.from(groups.keys());
    items.forEach(function (item) {
      var row = item.querySelector('[data-framer-name="Question Row"]');
      if (!row) return;
      var key = qText(item);
      function toggle() {
        var willOpen = !item.classList.contains("mh-faq-open");
        keys.forEach(function (k) { if (k !== key) setGroup(k, false); });
        setGroup(key, willOpen);
      }
      row.addEventListener("click", toggle);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });
    keys.forEach(function (k, i) { setGroup(k, i === 0); });
  });

  /* ---------- Work slider Fade overlay: move out of the moving track ---------- */
  safe(function () {
    var sliders = $all('[data-framer-name="Work Slider"]');
    if (!sliders.length) return;
    var s = sliders.filter(function (x) { return x.getBoundingClientRect().width > 0; })[0] || sliders[0];
    var sliderImgs = { "Households": "assets/hero-maid-slider.jpg", "Families": "assets/nanny-slider.jpg", "Nurses": "assets/nurse-slider.jpg", "Quran teachers": "assets/quran-slider.jpg", "Patient care": "assets/patient-slider.jpg", "Offices": "assets/receptionist-slider.jpg" };
    sliders.forEach(function (sl) { $all("img", sl).forEach(function (img) {
      var card = img.closest("a") || img.parentElement;
      var tagEl = card ? card.querySelector('[data-framer-name="Tag"]') : null;
      var tag = tagEl ? tagEl.textContent.trim() : "";
      if (sliderImgs[tag]) { img.loading = "eager"; img.setAttribute("fetchpriority", "high"); img.src = sliderImgs[tag] + "?v=25"; img.style.objectFit = "cover"; }
    }); });
    var fade = s.querySelector(':scope > [data-framer-name="Fade"]');
    if (fade && s.parentElement) {
      s.parentElement.style.position = "relative";
      fade.style.display = "none";
    }
  });

  /* ---------- Universal hiring plans (no category filter) ---------- */
  safe(function () {
    $all(".mh-plan-tab").forEach(function (t) { if (t.textContent.trim().length >= 40) t.classList.remove("mh-plan-tab"); });
    var tabs = $all(".mh-plan-tab");
    tabs.forEach(function (t) { t.style.display = "none"; });
    // hide the tab bar container only when it holds tabs and nothing else
    var seen = [];
    tabs.forEach(function (t) {
      var bar = t.parentElement;
      if (bar && seen.indexOf(bar) < 0) {
        seen.push(bar);
        if (!bar.querySelector(".mh-plan-card") && bar.textContent.trim().length < 120) bar.style.display = "none";
      }
    });
    var cards = $all(".mh-plan-card");
    if (cards.length < 2) return;
    var DATA = [
      { title: "Monthly Placement", level: "Monthly staff", intro: "For homes and offices hiring staff on a monthly basis with clear duties and timings.", feats: ["Shortlisted profiles", "Interviews arranged", "Clear duties and timings", "Salary agreed with candidate", "Support after placement"] },
      { title: "Live-In Placement", level: "Live-in staff", intro: "For families and workplaces that need round the clock support with staff living on site.", feats: ["Everything in Monthly", "Live-in arrangement", "Rest hours agreed clearly", "Priority shortlisting", "Replacement support discussion"] }
    ];
    function setCard(card, d) {
      var t = card.querySelector(".mh-plan-title");
      if (!t) { var tb = card.querySelector('[data-framer-name="Title"]'); if (tb) t = tb.querySelector("h2,h3,h4,h5,h6,p"); }
      if (t) t.textContent = d.title;
      var intro = card.querySelector(".mh-plan-intro");
      if (intro) intro.textContent = d.intro;
      var level = null;
      $all("p", card).forEach(function (p) {
        var tx = p.textContent.trim();
        if (/^(Monthly staff|Live-in staff|Monthly care|Live-in care|Contract staff|Monthly driver|Monthly guard)$/.test(tx)) level = p;
      });
      if (level) level.textContent = d.level;
      var featsBox = card.querySelector(".mh-plan-features");
      if (featsBox) {
        var ps = $all("p", featsBox).filter(function (p) { return p.textContent.trim(); });
        ps.forEach(function (p, i) { if (d.feats[i]) p.textContent = d.feats[i]; });
      }
    }
    setCard(cards[0], DATA[0]);
    setCard(cards[1], DATA[1]);
  });

  /* ---------- Guides filter ---------- */
  safe(function () {
    var buttons = $all("[data-filter]");
    var posts = $all("[data-cat]");
    if (!buttons.length || !posts.length) return;
    var list = posts[0].parentElement;
    function applyFilter(f) {
      var show = [], hide = [];
      posts.forEach(function (p) { (f === "all" || p.getAttribute("data-cat") === f ? show : hide).push(p); });
      if (REDUCED) {
        posts.forEach(function (p) { p.style.display = show.indexOf(p) >= 0 ? "" : "none"; });
        return;
      }
      var h0 = list ? list.offsetHeight : 0;
      hide.forEach(function (p) {
        if (p.style.display === "none") return;
        p.style.transition = "opacity .18s ease, transform .18s ease";
        p.style.opacity = "0";
        p.style.transform = "translateY(8px)";
      });
      setTimeout(function () {
        hide.forEach(function (p) { p.style.display = "none"; p.style.transition = ""; p.style.transform = ""; });
        show.forEach(function (p, i) {
          p.style.display = "";
          p.style.opacity = "0";
          p.style.transform = "translateY(24px)";
          p.style.transition = "opacity .45s cubic-bezier(.22,1,.36,1) " + ((i % 3) * 60) + "ms, transform .45s cubic-bezier(.22,1,.36,1) " + ((i % 3) * 60) + "ms";
          var inner = p.querySelector("*");
          p.dataset.mhShown = "1";
          if (inner) inner.dataset.mhShown = "1";
        });
        if (list) {
          var h1 = list.offsetHeight;
          list.style.height = h0 + "px";
          list.style.transition = "height .35s cubic-bezier(.22,1,.36,1)";
          void list.offsetHeight;
          list.style.height = h1 + "px";
          setTimeout(function () { list.style.height = ""; list.style.transition = ""; }, 380);
        }
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          show.forEach(function (p) { p.style.opacity = "1"; p.style.transform = "none"; });
        }); });
        setTimeout(function () { show.forEach(function (p) { p.style.transition = ""; }); }, 800);
      }, 190);
    }
    function markActive(btn) {
      buttons.forEach(function (x) {
        var on = x === btn;
        x.classList.toggle("mh-active", on);
        x.classList.toggle("framer-v-2bngsd", on);
        x.classList.toggle("framer-v-1t49m51", !on);
      });
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        markActive(b);
        applyFilter(b.getAttribute("data-filter"));
      });
    });
    markActive(buttons[0]);
    $all('a[href^="#article-"]').forEach(function (a) {
      a.addEventListener("click", function () {
        var t = document.querySelector(a.getAttribute("href"));
        if (!t) return;
        var h = t.querySelector("h2,h3");
        if (h) { h.setAttribute("tabindex", "-1"); setTimeout(function () { h.focus({ preventScroll: true }); }, 650); }
      });
    });
  });

  /* ---------- Forms ---------- */
  function fieldVal(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? (el.value || "").trim() : "";
  }
  function selectLabel(form, name) {
    var el = form.querySelector('select[name="' + name + '"]');
    if (!el) return "";
    var o = el.options[el.selectedIndex];
    return o ? o.textContent.trim() : "";
  }
  function showSummary(form, lines) {
    var panel = $("#mh-summary");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "mh-summary";
      panel.id = "mh-summary";
      panel.innerHTML = '<h3>Your enquiry is ready</h3><p>Copy this summary and send it to Mahnoor Employment Services, or keep it ready for your call.</p><textarea id="mh-summary-text" rows="10" readonly></textarea><div class="mh-summary-actions"><button type="button" id="mh-copy">Copy enquiry</button><a id="mh-whatsapp" href="#" target="_blank" rel="noopener" hidden>Send on WhatsApp</a></div><p class="mh-summary-note" id="mh-summary-note"></p>';
      form.appendChild(panel);
    }
    panel.hidden = false;
    if (!REDUCED) {
      panel.style.transition = "none";
      panel.style.opacity = "0";
      panel.style.transform = "translateY(24px)";
      void panel.offsetHeight;
      panel.style.transition = "opacity .6s cubic-bezier(.22,1,.36,1) .05s, transform .6s cubic-bezier(.22,1,.36,1) .05s";
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        panel.style.opacity = "1";
        panel.style.transform = "none";
      }); });
    }
    var text = lines.filter(Boolean).join("\n");
    var ta = $("#mh-summary-text", panel);
    if (ta) ta.value = text;
    var wa = $("#mh-whatsapp", panel);
    var note = $("#mh-summary-note", panel);
    if (WHATSAPP_NUMBER) {
      if (wa) { wa.hidden = false; wa.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text); }
      if (note) note.textContent = "Tap Send on WhatsApp to share this enquiry with Mahnoor Home Maid Service.";
    } else if (note) {
      note.textContent = "Our WhatsApp number will be added here soon. Please copy your enquiry for now.";
    }
    var copyBtn = $("#mh-copy", panel);
    if (copyBtn) copyBtn.onclick = function () {
      if (ta) { ta.select(); }
      if (navigator.clipboard) navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied";
      setTimeout(function () { copyBtn.textContent = "Copy enquiry"; }, 2000);
    };
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  safe(function () {
    var params = new URLSearchParams(window.location.search);
    $all("form").forEach(function (form) {
      form.noValidate = true;
      var isHire = form.id === "mh-hire-form";
      var isBooking = !!form.closest('[data-framer-name="Booking Card"]');
      var isNewsletter = !!form.closest('[data-framer-name="Newsletter"]') || !!form.querySelector('input[type="email"][placeholder*="email" i]') && form.querySelectorAll("input,select,textarea").length <= 2;
      if (!isHire && !isBooking && !isNewsletter) {
        var svcLabels = { "house-maids": "House Maids & Housekeeping", "nannies": "Nannies & Babysitters", "cooks": "Cook / Chef", "patient-care": "Patient Care", "elder-caretaker": "Elder Caretaker", "personal-driver": "Personal Driver", "office-assistants": "Office Assistants", "receptionists": "Receptionists", "personal-assistants": "Personal Assistants", "office-boys": "Office Boys", "security-guards": "Security Guards / Chowkidars", "house-managers": "House Managers", "nurses": "Nurses", "parlour-staff": "Parlour Staff", "quran-teacher": "Quran Teachers" };
        var startLabels = { "asap": "As soon as possible", "as-soon-as-possible": "As soon as possible", "this-week": "This week", "this-month": "This month", "just-enquiring": "Just enquiring", "enquiring": "Just enquiring" };
        var svc = params.get("service"), city = params.get("city"), start = params.get("start");
        if (svc || city || start) {
          var subj = form.querySelector('[name="subject"]');
          if (subj && svc) subj.value = svcLabels[svc] || svc;
          var req = form.querySelector('[name="requirement"]');
          if (req && !req.value) {
            var lines = [];
            if (svc) lines.push("Staff needed: " + (svcLabels[svc] || svc));
            if (city) lines.push("City / area: " + city);
            if (start) lines.push("Preferred start: " + (startLabels[start] || start));
            req.value = lines.join("\n");
          }
        }
      }
      // prefill hire form
      if (isHire) {
        var svc = params.get("service");
        var sel = form.querySelector('select[name="service"]');
        if (svc && sel) sel.value = svc;
        var city = params.get("city");
        var cityEl = form.querySelector('[name="city"]');
        if (city && cityEl) cityEl.value = city;
        var start = params.get("start");
        var startEl = form.querySelector('select[name="start"]');
        if (start && startEl) startEl.value = start;
        // steps
        $all("p,button,a", form).forEach(function (el) {
          var t = el.textContent.trim();
          if (t === "Continue to details") {
            el.style.cursor = "pointer";
            el.addEventListener("click", function (e) { e.preventDefault(); form.classList.add("mh-form-steps-2"); var s2 = form.querySelector(".mh-step-2"); if (s2) { s2.style.opacity = "1"; s2.style.height = "auto"; s2.style.transform = "none"; setTimeout(function () { s2.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); } });
          }
          if (t === "Check previous details") {
            el.style.cursor = "pointer";
            el.addEventListener("click", function (e) { e.preventDefault(); form.classList.remove("mh-form-steps-2"); });
          }
        });
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (isBooking) {
          var q = new URLSearchParams();
          var s = form.querySelector('select[name="service"]');
          if (s) q.set("service", s.value);
          var c = form.querySelector('[name="city"]');
          if (c && c.value) q.set("city", c.value);
          var st = form.querySelector('select[name="start"]');
          if (st) q.set("start", st.value);
          window.location.href = "contact.html?" + q.toString();
          return;
        }
        if (isNewsletter && !isHire) {
          var btn = form.querySelector("button");
          if (btn) btn.textContent = "Subscribed";
          var note = document.createElement("p");
          note.textContent = "Thank you. Hiring tips will be shared soon.";
          note.style.cssText = "margin-top:10px;font-weight:700;color:#0a1f44";
          form.appendChild(note);
          return;
        }
        if (isHire) {
          var name = fieldVal(form, "name"), phone = fieldVal(form, "phone");
          if (!name || !phone) {
            form.classList.add("mh-form-steps-2");
            alert("Please add your name and phone number so we can contact you.");
            return;
          }
          showSummary(form, [
            "Assalamualaikum, I want to hire staff through Mahnoor Home Maid Service.",
            "Staff needed: " + selectLabel(form, "service"),
            "City / area: " + fieldVal(form, "city"),
            "Preferred start: " + selectLabel(form, "start"),
            "Type of placement: " + fieldVal(form, "placement-type"),
            "Experience needed: " + selectLabel(form, "experience"),
            "Staff members needed: " + selectLabel(form, "count"),
            "Working hours: " + selectLabel(form, "hours"),
            "Placement type: " + selectLabel(form, "placement"),
            "Name: " + name,
            "Email: " + fieldVal(form, "email"),
            "Phone: " + phone,
            "Preferred start date: " + fieldVal(form, "startdate")
          ]);
          return;
        }
        // contact form
        showSummary(form, [
          "Assalamualaikum, I want to hire staff through Mahnoor Home Maid Service.",
          "Name: " + fieldVal(form, "name"),
          "Email: " + fieldVal(form, "email"),
          "Phone: " + fieldVal(form, "phone"),
          "Staff needed: " + fieldVal(form, "subject"),
          "Requirement: " + fieldVal(form, "requirement")
        ]);
      });
    });
    var floatBtn = $("#mh-wa-float");
    if (floatBtn) { var fspan = floatBtn.querySelector("span"); if (fspan) fspan.textContent = "WhatsApp"; floatBtn.setAttribute("aria-label", "Chat on WhatsApp"); }
    if (floatBtn && WHATSAPP_NUMBER) {
      floatBtn.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Assalamualaikum, I want to hire staff through Mahnoor Home Maid Service.");
      floatBtn.querySelector("span").textContent = "WhatsApp";
    }

    /* Top WhatsApp + Call buttons (client request 2026-12-20) */
    (function () {
      var waSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>';
      var callSvg = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.5 2.9.7a2 2 0 0 1 1.6 1.9z"/></svg>';
      function mkBtn(cls, href, label, svg, text) {
        var a = document.createElement("a");
        a.className = "mh-top-btn " + cls; a.href = href; a.setAttribute("aria-label", label);
        a.innerHTML = svg + "<span>" + text + "</span>";
        return a;
      }
      var waHref = WHATSAPP_NUMBER ? "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Assalamualaikum, I want to hire staff through Mahnoor Home Maid Service.") : "contact.html";
      var callHref = WHATSAPP_NUMBER ? "tel:+" + WHATSAPP_NUMBER : "contact.html";
      var logos = $all(".mh-logo");
      logos.forEach(function (logo) {
        var row = logo.closest('[data-framer-name="Row"]') || (logo.parentElement && logo.parentElement.parentElement);
        if (!row || row.querySelector(".mh-top-btns")) return;
        var wrap = document.createElement("div");
        wrap.className = "mh-top-btns";
        wrap.appendChild(mkBtn("mh-top-call", callHref, "Call Mahnoor Home Maid Service", callSvg, "Call"));
        wrap.appendChild(mkBtn("mh-top-wa", waHref, "WhatsApp Mahnoor Home Maid Service", waSvg, "WhatsApp"));
        row.appendChild(wrap);
      });
    })();
    /* Categories-count (stats) section to the lower part of the homepage (client request) */
    (function () {
      if (!/index\.html$|\/$/.test(location.pathname) && location.pathname.indexOf("services") > -1) return;
      var statEl = null;
      $all("p, span, h3, div").forEach(function (el) {
        if (!statEl && el.children.length === 0 && el.textContent.trim() === "Staff Categories") statEl = el;
      });
      if (!statEl) return;
      var row = statEl;
      for (var i = 0; i < 10 && row.parentElement; i++) {
        row = row.parentElement;
        var t = row.textContent || "";
        if (t.indexOf("Staff Categories") > -1 && t.indexOf("Home Care Roles") > -1 && t.indexOf("Office Support Roles") > -1) break;
      }
      var cta = $(".mh-cta-kb");
      var ctaSec = null;
      if (cta) { ctaSec = cta; for (var k = 0; k < 4 && ctaSec.parentElement; k++) ctaSec = ctaSec.parentElement; }
      if (row && ctaSec && row !== ctaSec && !ctaSec.contains(row)) {
        var wrap = document.createElement("section");
        wrap.className = "mh-stats-wrap";
        var head = document.createElement("h2");
        head.className = "mh-stats-head";
        head.textContent = "Staff categories we cover";
        wrap.appendChild(head);
        row.classList.add("mh-stats-moved");
        wrap.appendChild(row);
        ctaSec.parentNode.insertBefore(wrap, ctaSec);
      }
    })();
  });
})();
