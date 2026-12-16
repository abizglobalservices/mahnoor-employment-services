/* Mahnoor Employment Services interaction layer v1.
   Framer appear states recreated: word spans + containers reveal on scroll,
   cards wait until fully in view (Sardar scroll rule), services section pins
   while scroll drives the card row, safety timers never leave content blank. */
(function () {
  "use strict";
  var WHATSAPP_NUMBER = ""; /* Sardar se number milte hi yahan likh dein, WhatsApp send on ho jayega */
  var EASE = "cubic-bezier(.22,1,.36,1)";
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
    var dur = window.innerWidth <= 809 ? ".45s" : ".7s";
    el.style.filter = "none";
    el.style.transition = "opacity " + dur + " " + EASE + " " + (delay || 0) + "ms, transform " + dur + " " + EASE + " " + (delay || 0) + "ms";
    el.style.opacity = "1";
    el.style.transform = "none";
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
      if (dn === "Drawer" || dn === "Label Hover" || dn === "Hover Fill") return;
      pending.push({ el: el, spans: null, card: isCard(el), seenAt: 0 });
    });
    function show(item) {
      if (item.done) return;
      item.done = true;
      var STAG = window.innerWidth <= 809 ? 16 : 45;
      if (item.spans) {
        item.spans.forEach(function (sp, i) { reveal(sp, i * STAG); });
        setTimeout(function () {
          item.spans.forEach(function (sp) {
            if (sp.getClientRects().length) sp.style.display = "inline";
            sp.style.transform = "none";
          });
        }, item.spans.length * STAG + 1000);
      } else reveal(item.el, 0);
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
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function () { check(); }, { threshold: [0, 0.25, 0.6, 0.9, 1] });
      pending.forEach(function (item) { try { io.observe(item.el); } catch (e) {} });
    }
    window.addEventListener("scroll", check, { passive: true });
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
      var down = false, startX = 0, startScroll = 0;
      slider.addEventListener("pointerdown", function (e) {
        down = true; startX = e.clientX; startScroll = slider.scrollLeft;
        slider.classList.add("mh-dragging");
      });
      window.addEventListener("pointermove", function (e) {
        if (!down) return;
        slider.scrollLeft = startScroll - (e.clientX - startX);
      });
      window.addEventListener("pointerup", function () { down = false; slider.classList.remove("mh-dragging"); });
    });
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
    function go(i) {
      index = (i + count) % count;
      var pitch = slider.children[0] ? slider.children[0].offsetWidth + 20 : wrap.clientWidth;
      slider.style.transform = "translateX(" + (-index * pitch) + "px)";
    }
    function auto() { timer = setInterval(function () { go(index + 1); }, 6000); }
    function stop() { if (timer) clearInterval(timer); }
    var prev = $('[data-framer-name="Previous"]'), next = $('[data-framer-name="Next"]');
    if (prev) prev.addEventListener("click", function () { stop(); go(index - 1); auto(); });
    if (next) next.addEventListener("click", function () { stop(); go(index + 1); auto(); });
    wrap.addEventListener("mouseenter", stop);
    wrap.addEventListener("mouseleave", auto);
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
      var dragging = false;
      comp.addEventListener("pointerdown", function (e) { dragging = true; comp.setPointerCapture(e.pointerId); setPos(e.clientX); });
      comp.addEventListener("pointermove", function (e) { if (dragging) setPos(e.clientX); });
      comp.addEventListener("pointerup", function () { dragging = false; });
      comp.addEventListener("pointercancel", function () { dragging = false; });
      setTimeout(init, 300);
      window.addEventListener("resize", init);
    });
  });

  /* ---------- FAQ accordion ---------- */
  safe(function () {
    $all('[data-framer-name="Questions"]').forEach(function (box) {
      var items = Array.prototype.slice.call(box.children).filter(function (c) {
        return c.querySelector('[data-framer-name="Question Row"]');
      });
      if (!items.length) items = $all('[data-framer-name="Question Row"]', box).map(function (r) { return r.parentElement; });
      function setOpen(item, open) {
        var ans = item.querySelector('[data-framer-name="Answer"]');
        if (!ans) return;
        item.classList.toggle("mh-faq-open", open);
        ans.style.maxHeight = open ? ans.scrollHeight + "px" : "0px";
        ans.style.opacity = open ? "1" : "0";
        ans.style.display = "block";
      }
      items.forEach(function (item, i) {
        var row = item.querySelector('[data-framer-name="Question Row"]');
        if (!row) return;
        setOpen(item, i === 0);
        setTimeout(function () { if (item.classList.contains("mh-faq-open")) setOpen(item, true); }, 700);
        row.addEventListener("click", function () {
          var isOpen = item.classList.contains("mh-faq-open");
          items.forEach(function (x) { setOpen(x, false); });
          setOpen(item, !isOpen);
        });
      });
    });
  });

  /* ---------- Plans tabs ---------- */
  safe(function () {
    $all(".mh-plan-tab").forEach(function (t) { if (t.textContent.trim().length >= 40) t.classList.remove("mh-plan-tab"); });
    var tabs = $all(".mh-plan-tab");
    var cards = $all(".mh-plan-card");
    if (!tabs.length || cards.length < 2) return;
    var DATA = {
      "homestaff": [
        { title: "Monthly Placement", level: "Monthly staff", intro: "For homes hiring staff on a monthly basis with clear duties and timings.", feats: ["Shortlisted profiles", "Interviews arranged", "Clear duties and timings", "Salary agreed with candidate", "Support after placement"] },
        { title: "Live-In Placement", level: "Live-in staff", intro: "For families who need round the clock home support with a staff member living at home.", feats: ["Everything in Monthly", "Live-in arrangement", "Rest hours agreed clearly", "Priority shortlisting", "Replacement support discussion"] }
      ],
      "patientcare": [
        { title: "Care Placement", level: "Monthly care", intro: "For families arranging patient attendants and elder caretakers at home.", feats: ["Patient and elder profiles", "Care routine discussion", "Medicine reminder support", "Family updates", "Replacement support discussion"] },
        { title: "Round the Clock Care", level: "Live-in care", intro: "For elders and patients who need attentive support through day and night.", feats: ["Everything in Care Placement", "Night duty arrangement", "Rest hours agreed clearly", "Priority shortlisting", "Ongoing family contact"] }
      ],
      "officestaff": [
        { title: "Office Placement", level: "Monthly staff", intro: "For offices hiring assistants, receptionists and personal assistants.", feats: ["Assistant and receptionist profiles", "Skills discussion", "Interview arranged", "Salary agreed clearly", "Support after placement"] },
        { title: "Contract Placement", level: "Contract staff", intro: "For businesses hiring multiple office staff with clear contract terms.", feats: ["Everything in Office Placement", "Multiple staff hiring", "Priority shortlisting", "Clear contract terms", "Ongoing support"] }
      ],
      "driverssecurity": [
        { title: "Driver Placement", level: "Monthly driver", intro: "For families and offices hiring a personal driver for daily travel.", feats: ["Licensed driver profiles", "Route knowledge check", "Interview arranged", "Salary agreed clearly", "Support after placement"] },
        { title: "Guard Placement", level: "Monthly guard", intro: "For homes and premises hiring security guards and chowkidars.", feats: ["Disciplined guard profiles", "Duty hours agreed", "Gate routine discussion", "Night duty options", "Support after placement"] }
      ]
    };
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
    function activate(tab) {
      tabs.forEach(function (x) { x.classList.toggle("mh-active", x === tab); });
      var key = tab.getAttribute("data-plan");
      var d = DATA[key] || DATA.homestaff;
      setCard(cards[0], d[0]);
      setCard(cards[1], d[1]);
    }
    tabs.forEach(function (tab) { tab.addEventListener("click", function () { activate(tab); }); });
    activate(tabs[0]);
  });

  /* ---------- Guides filter ---------- */
  safe(function () {
    var buttons = $all("[data-filter]");
    var posts = $all("[data-cat]");
    if (!buttons.length || !posts.length) return;
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        buttons.forEach(function (x) { x.classList.toggle("mh-active", x === b); });
        var f = b.getAttribute("data-filter");
        posts.forEach(function (p) {
          p.style.display = (f === "all" || p.getAttribute("data-cat") === f) ? "" : "none";
        });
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
      form.insertAdjacentElement("afterend", panel);
    }
    panel.hidden = false;
    var text = lines.filter(Boolean).join("\n");
    var ta = $("#mh-summary-text", panel);
    if (ta) ta.value = text;
    var wa = $("#mh-whatsapp", panel);
    var note = $("#mh-summary-note", panel);
    if (WHATSAPP_NUMBER) {
      if (wa) { wa.hidden = false; wa.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text); }
      if (note) note.textContent = "Tap Send on WhatsApp to share this enquiry with Mahnoor Employment Services.";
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
        var svcLabels = { "house-maids": "House Maids & Housekeeping", "nannies": "Nannies & Babysitters", "cooks": "Cooks & Khansamas", "patient-care": "Patient Care", "elder-caretaker": "Elder Caretaker", "personal-driver": "Personal Driver", "office-assistants": "Office Assistants", "receptionists": "Receptionists", "personal-assistants": "Personal Assistants", "office-boys": "Office Boys", "security-guards": "Security Guards / Chowkidars", "house-managers": "House Managers" };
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
            "Assalamualaikum, I want to hire staff through Mahnoor Employment Services.",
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
          "Assalamualaikum, I want to hire staff through Mahnoor Employment Services.",
          "Name: " + fieldVal(form, "name"),
          "Email: " + fieldVal(form, "email"),
          "Phone: " + fieldVal(form, "phone"),
          "Staff needed: " + fieldVal(form, "subject"),
          "Requirement: " + fieldVal(form, "requirement")
        ]);
      });
    });
    var floatBtn = $("#mh-wa-float");
    if (floatBtn && WHATSAPP_NUMBER) {
      floatBtn.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Assalamualaikum, I want to hire staff through Mahnoor Employment Services.");
      floatBtn.querySelector("span").textContent = "WhatsApp";
    }
  });
})();
