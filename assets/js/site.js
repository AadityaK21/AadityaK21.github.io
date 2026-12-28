/* aadityakumawat.me: everything that isn't the liquid (liquid.js) or the theme
   (lights.js). No dependencies. */
(function () {
  "use strict";
  var root = document.documentElement;
  var all = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };

  /* ---- Header: out of the way going down, back going up ---- */
  var header = document.querySelector(".site-header");
  if (header) {
    var lastY = window.scrollY, queued = false;
    var place = function () {
      queued = false;
      var y = window.scrollY;
      header.classList.toggle("at-top", y < 40);
      if (Math.abs(y - lastY) > 6) { header.classList.toggle("away", y > lastY && y > 240); lastY = y; }
    };
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(place); } }, { passive: true });
    window.addEventListener("resize", place);
    place();
  }

  /* ---- Jumps within the page: glide to something close by, cut to anything
          further, and let the liquid do the travelling ---- */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.pathname !== location.pathname || a.hash.length < 2) return;
    var to = document.getElementById(a.hash.slice(1));
    var far = !to || Math.abs(to.getBoundingClientRect().top) > window.innerHeight * 1.8; // "#top" has no element
    root.style.scrollBehavior = far || calm.matches || root.classList.contains("menu-open") ? "auto" : "smooth";
  });

  /* ---- Letters, numbers and lines that move ----
     Everything is readable without this: the classes that hide things are only
     added here, and only to what is still below the fold. */
  var moving = !calm.matches && "IntersectionObserver" in window;
  all("[data-letters]").forEach(function (el) {
    // the words stay as they are for screen readers; the letters are for the eye
    var text = el.textContent, n = 0, show = document.createElement("span"), read = document.createElement("span");
    read.className = "sr"; read.textContent = text;
    show.setAttribute("aria-hidden", "true");
    text.split(" ").forEach(function (word, i) {
      if (i) show.appendChild(document.createTextNode(" "));
      var w = document.createElement("span"); w.className = "w";
      Array.from(word).forEach(function (c) { var l = document.createElement("span"); l.className = "l"; l.style.setProperty("--i", n++); l.textContent = c; w.appendChild(l); });
      show.appendChild(w);
    });
    el.textContent = ""; el.appendChild(read); el.appendChild(show);
  });
  var roll = function (el) { // 1,935 becomes a row of little counters
    var text = el.textContent, k = 0, r = document.createElement("span"), read = document.createElement("span");
    read.className = "sr"; read.textContent = text;
    r.className = "roll"; r.setAttribute("aria-hidden", "true");
    Array.from(text).forEach(function (c) {
      var s = document.createElement("span");
      if (/\d/.test(c)) {
        s.className = "d";
        var room = document.createElement("i"); room.textContent = c; s.appendChild(room); // as wide as the digit it lands on
        var col = document.createElement("span"); col.textContent = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9";
        col.style.setProperty("--n", c); col.style.setProperty("--k", k++);
        var view = document.createElement("span"); view.appendChild(col); s.appendChild(view);
      } else s.textContent = c;
      r.appendChild(s);
    });
    el.textContent = ""; el.appendChild(read); el.appendChild(r);
  };
  if (moving) {
    all(".stat-v > span, .cs-facts dd").forEach(roll);
    var fonts = document.fonts && document.fonts.load ? Promise.race([document.fonts.load("500 1em 'Mona Sans'"), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    fonts.catch(function () {}).then(function () {
      var seen = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove("wait"); seen.unobserve(e.target); } });
      }, { threshold: 0.35 });
      var drawn = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.remove("wait"); drawn.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -9% 0px" });
      var later = function (el) { if (el.getBoundingClientRect().top > window.innerHeight * 0.9) el.classList.add("wait"); seen.observe(el); };
      all(".title[data-letters], .chapter-title [data-letters]").forEach(function (el) {
        // hold each word at its full width, so nothing below moves while the letters stretch
        var size = parseFloat(getComputedStyle(el).fontSize);
        all(".w", el).forEach(function (w) { w.style.width = (w.getBoundingClientRect().width / size + 0.004).toFixed(3) + "em"; });
        el.classList.add("split");
        if (el.classList.contains("title")) later(el);
      });
      all(".chapter-text").forEach(function (box) {
        all(".chapter-kind, .chapter-lede, .stats, .actions", box).forEach(function (el, i) { el.classList.add("rise"); el.style.setProperty("--d", 0.25 + i * 0.11 + "s"); });
        var t = box.querySelector("[data-letters]");
        if (box.getBoundingClientRect().top > window.innerHeight * 0.9) { box.classList.add("wait"); t.classList.add("wait"); }
        var io = new IntersectionObserver(function (list) { if (list[0].isIntersecting) { box.classList.remove("wait"); t.classList.remove("wait"); io.disconnect(); } }, { threshold: 0.45 });
        io.observe(box);
      });
      all(".cs-facts").forEach(later);
      // lists: the line draws across, then what stands under it comes up
      all(".index li, .entry, .look li, .note-card, .facts div, .honors, .cs-section, .cs-meta, .next .wrap, .contact-in").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
        if (el.matches(".look li")) { var all_ = document.createElement("div"); while (el.firstChild) all_.appendChild(el.firstChild); el.appendChild(all_); } // its words are loose, so they move as one
        var parts = el.matches(".entry") ? all(".entry-head > *, .entry-body > *", el) : el.matches(".honors") ? all("li", el) : el.matches(".cs-section") ? all(":scope > h2", el) : el.matches(".contact-in") ? all(".say, .email, .contact-row > *", el) : el.matches(".index li") ? all("a > *", el) : Array.prototype.slice.call(el.children);
        parts.forEach(function (k, i) { k.classList.add("rise"); k.style.setProperty("--d", (0.08 + Math.min(i, 6) * 0.07).toFixed(2) + "s"); });
        el.classList.add("draws", "wait");
        drawn.observe(el);
      });
    });
  }

  // a project taller than the screen is held by its last line, not its first
  var holds = all(".chapter-in");
  var hold = function () { holds.forEach(function (el) { el.style.top = "min(0px, 100vh - " + el.offsetHeight + "px)"; el.style.top = "min(0px, 100svh - " + el.offsetHeight + "px)"; }); };
  hold();
  window.addEventListener("resize", hold);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(hold);

  /* ---- The statement lights up word by word as you scroll through it ---- */
  var lit = document.querySelector("[data-lit]");
  if (lit && !calm.matches) {
    var words = lit.textContent.split(" "), stage = lit.closest("section");
    lit.innerHTML = '<span class="sr"></span><span class="lit" aria-hidden="true"></span>';
    lit.firstChild.textContent = words.join(" ");
    words.forEach(function (w, i) { var s = document.createElement("span"); s.textContent = w; s.style.setProperty("--i", i); lit.lastChild.appendChild(s); lit.lastChild.appendChild(document.createTextNode(" ")); });
    lit.lastChild.style.setProperty("--n", words.length + 1);
    var light = function () {
      var r = stage.getBoundingClientRect(), h = window.innerHeight, room = r.height - h;
      if (r.top > h || r.bottom < 0) return;
      lit.lastChild.style.setProperty("--p", room < h * 0.3 ? 1 : Math.max(0, Math.min(1, (h * 0.35 - r.top) / (room * 0.8 + h * 0.35))).toFixed(3));
    };
    window.addEventListener("scroll", light, { passive: true });
    window.addEventListener("resize", light);
    lit.lastChild.style.setProperty("--p", 0);
    light();
  }

  /* ---- The big name fills the line exactly, and its letters put on weight as
          the pointer comes near ---- */
  var name = document.querySelector(".name");
  if (name) {
    var ls = all(".l", name), mid = [], weight = ls.map(function () { return 0; }), px = -9999, py = -9999, going = 0;
    var line = name.firstElementChild;
    var fit = function () {
      name.style.removeProperty("--name");
      if (window.matchMedia("(max-width: 859px), (max-aspect-ratio: 1/1)").matches) return;
      var box = name.parentNode, cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      // measured on a copy, because the real letters may still be stretching
      var copy = name.cloneNode(true); copy.style.cssText = "position:absolute;visibility:hidden;width:max-content;font-size:100px";
      all(".l", copy).forEach(function (l) { l.style.animation = "none"; });
      box.appendChild(copy);
      var w = copy.getBoundingClientRect().width; box.removeChild(copy);
      if (w > 200) name.style.setProperty("--name", Math.min(room / w * 98.5, window.innerHeight * 0.34).toFixed(2) + "px");
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fit);
    window.addEventListener("resize", fit);
    if (moving && window.matchMedia("(hover: hover)").matches) {
      var step = function () {
        going = 0;
        var busy = false;
        ls.forEach(function (l, i) {
          var d = Math.hypot(mid[i][0] - px, (mid[i][1] - py) * 1.3), to = Math.max(0, 1 - d / mid.reach);
          to = to * to * (3 - 2 * to);
          weight[i] += (to - weight[i]) * 0.14;
          if (Math.abs(to - weight[i]) > 0.004) busy = true; else weight[i] = to;
          l.style.fontVariationSettings = weight[i] ? '"wght" ' + (500 + 400 * weight[i]).toFixed(0) + ', "wdth" ' + (125 - 22 * weight[i]).toFixed(1) : "";
        });
        if (busy) going = requestAnimationFrame(step);
      };
      window.addEventListener("pointermove", function (e) {
        if (window.scrollY > window.innerHeight || performance.now() < 3500) return;
        px = e.clientX; py = e.clientY;
        mid = ls.map(function (l) { var r = l.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; });
        mid.reach = window.innerWidth * 0.17;
        if (!going) going = requestAnimationFrame(step);
      }, { passive: true });
    }
  }

  /* ---- Buttons fill from where they are touched ---- */
  var spot = function (e) {
    var b = e.target.closest && e.target.closest(".btn");
    if (!b || (e.type === "pointerout" && b.contains(e.relatedTarget)) || (e.type === "pointerover" && b.contains(e.relatedTarget))) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty("--x", (e.clientX - r.left).toFixed(0) + "px"); b.style.setProperty("--y", (e.clientY - r.top).toFixed(0) + "px");
  };
  ["pointerover", "pointerout", "pointerdown"].forEach(function (n) { document.addEventListener(n, spot, { passive: true }); });

  /* ---- The list of work on a touch screen: there is nothing to hover with, so
          whichever name is passing the middle of the screen takes its shape ---- */
  var index = document.querySelector(".index");
  if (index && moving && window.matchMedia("(hover: none)").matches) {
    var names = all("a[data-show]", index), lead = null;
    var pass = function () {
      var box = index.getBoundingClientRect(), mid = window.innerHeight * 0.46, best = null, least = 1e9;
      if (box.top < mid + 20 && box.bottom > mid - 20) names.forEach(function (a) { var r = a.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < least) { least = d; best = a; } });
      if (best === lead) return;
      if (lead) lead.classList.remove("on");
      if (best) best.classList.add("on");
      index.classList.toggle("live", !!best);
      lead = best;
      if (window.LIQUID && !root.classList.contains("menu-open")) window.LIQUID.show(best && best.getAttribute("data-show"));
    };
    window.addEventListener("scroll", pass, { passive: true });
    pass();
  }

  /* ---- Phone menu ----
     Molten metal wells up out of the button, runs across the screen and cools
     to the colour of the page; closing it runs the same liquid back. One number,
     t, says how far it has got, so it can turn round at any moment. */
  var menu = document.getElementById("menu"), opener = document.querySelector(".menu-btn");
  var pops = "showPopover" in HTMLElement.prototype;
  if (menu && opener) {
    var shut = menu.querySelector(".menu-close"), hot = all(".melt-hot", menu), skin = menu.querySelector(".melt-skin"), heat = menu.querySelector("radialGradient");
    var rest = all("main, .site-header, .site-footer, .skip"), flow = 0, way = 0, turning = 0, was = 0, from = [0, 0], far = 1, lobes = [0, 0, 0, 0], watcher = null;
    // the edge: a circle with fingers that reach out, swell and are caught up again
    var edge = function (u) {
      u = Math.max(0, Math.min(1, u));
      if (!u) return "";
      var R = far * (0.05 * Math.min(1, u * 12) + 1.17 * Math.pow(u, 1.5)), a = 0.34 * Math.sin(Math.PI * Math.pow(u, 0.7)), n = 132, p = [];
      for (var i = 0; i < n; i++) {
        var th = i / n * Math.PI * 2, w = th + 0.24 * Math.sin(3 * th + lobes[3]) + 0.09 * Math.sin(8 * th + lobes[1]); // uneven, so it never looks like a flower
        var f = 0.62 * Math.sin(5 * w + lobes[0] + u * 1.2) + 0.5 * Math.min(1, u * 2.4) * Math.sin(11 * w + lobes[1] - u * 1.8) + 0.24 * Math.min(1, u * 1.6) * Math.sin(18 * w + lobes[2] + u * 2.4);
        var k = R * (1 + a * f + 0.16 * a * Math.sin(th)); // and it runs a little faster downhill
        p.push([from[0] + Math.cos(th) * k, from[1] + Math.sin(th) * k]);
      }
      var d = "";
      for (i = 0; i < n; i++) { var c = p[i], e = p[(i + 1) % n], mx = ((c[0] + e[0]) / 2).toFixed(1), my = ((c[1] + e[1]) / 2).toFixed(1); d += (i ? "Q" + c[0].toFixed(1) + " " + c[1].toFixed(1) + " " : "M") + mx + " " + my; }
      return d + "Q" + p[0][0].toFixed(1) + " " + p[0][1].toFixed(1) + " " + ((p[0][0] + p[1][0]) / 2).toFixed(1) + " " + ((p[0][1] + p[1][1]) / 2).toFixed(1) + "Z";
    };
    var pour = function () {
      var d = edge(flow / 0.8);
      hot.forEach(function (h) { h.setAttribute("d", d); });
      skin.setAttribute("d", edge((flow - 0.2) / 0.8));
      heat.setAttribute("r", Math.max(40, far * (0.06 + 1.42 * Math.pow(flow / 0.8, 1.5))).toFixed(0));
    };
    var gone = function () {
      if (pops) { if (menu.matches(":popover-open")) menu.hidePopover(); } else menu.classList.remove("shown");
    };
    var turn = function (now) {
      turning = 0;
      flow = Math.max(0, Math.min(1, flow + way * Math.min(0.05, (now - was) / 1000) / (way > 0 ? 0.9 : 0.6))); was = now;
      pour();
      if (way > 0 && flow === 1) root.classList.add("menu-set");
      else if (way < 0 && flow === 0) gone();
      else turning = requestAnimationFrame(turn);
    };
    var go = function (to) {
      way = to;
      if (calm.matches) { flow = to > 0 ? 1 : 0; pour(); if (to < 0) gone(); return; }
      if (!turning) { was = performance.now(); turning = requestAnimationFrame(turn); }
    };
    var here = function () { // which part of the page is behind the menu
      var now = null;
      all(".menu-list a").forEach(function (a) {
        a.removeAttribute("aria-current");
        var part = a.pathname === location.pathname && document.getElementById(a.hash.slice(1));
        if (part && part.getBoundingClientRect().top < window.innerHeight * 0.5) now = a;
      });
      if (now) now.setAttribute("aria-current", "true");
    };
    var show = function () {
      if (way > 0) return;
      var b = opener.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      from = b.width ? [b.left + b.width / 2, b.top + b.height / 2] : [W - 40, 30];
      far = Math.hypot(Math.max(from[0], W - from[0]), Math.max(from[1], H - from[1])) * 1.04;
      heat.setAttribute("cx", from[0]); heat.setAttribute("cy", from[1]);
      lobes = lobes.map(function () { return Math.random() * 6.28; });
      here();
      if (pops) { if (!menu.matches(":popover-open")) menu.showPopover(); } else menu.classList.add("shown");
      menu.offsetWidth; // so the letters start from below
      menu.classList.add("open"); root.classList.add("menu-open");
      opener.setAttribute("aria-expanded", "true");
      rest.forEach(function (el) { el.inert = true; });
      shut.focus({ preventScroll: true });
      if (window.LIQUID) window.LIQUID.show("menu");
      // Escape, and the back button on Android
      if (window.CloseWatcher) try { watcher = new CloseWatcher(); watcher.onclose = function () { watcher = null; hide(); }; } catch (e) { watcher = null; }
      go(1);
    };
    var hide = function (e) {
      if (way < 1) return;
      if (watcher) { watcher.onclose = null; watcher.destroy(); watcher = null; }
      root.classList.remove("menu-set", "menu-open"); menu.classList.remove("open");
      opener.setAttribute("aria-expanded", "false");
      rest.forEach(function (el) { el.inert = false; });
      if (!e || e.currentTarget === shut) opener.focus({ preventScroll: true });
      if (window.LIQUID) window.LIQUID.show(null);
      go(-1);
    };
    if (pops) menu.setAttribute("popover", "manual"); // it closes itself, so that it can be seen to
    [opener, shut].forEach(function (b) { b.removeAttribute("popovertarget"); b.removeAttribute("popovertargetaction"); });
    opener.setAttribute("aria-expanded", "false"); opener.setAttribute("aria-controls", "menu");
    opener.addEventListener("click", show);
    shut.addEventListener("click", hide);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && way > 0 && !watcher) hide(); });
    all("a", menu).forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (a.pathname !== location.pathname || a.hasAttribute("download") || !(a.hash || a.pathname === "/")) return; // another page: the menu stays until it arrives
        if (!a.hash) { e.preventDefault(); root.style.scrollBehavior = "auto"; window.scrollTo(0, 0); }
        requestAnimationFrame(function () { requestAnimationFrame(function () { hide({}); }); }); // the page has jumped underneath by now
      });
    });
    ["wheel", "touchmove"].forEach(function (n) { menu.addEventListener(n, function (e) { if (menu.scrollHeight <= menu.clientHeight + 1) e.preventDefault(); }, { passive: false }); });
    window.matchMedia("(min-width: 1081px)").addEventListener("change", function (e) { if (e.matches) hide({}); });
    window.addEventListener("pageshow", function (e) { if (e.persisted && way > 0) { hide({}); flow = 0; pour(); gone(); } });
  }

  /* ---- Number slips: open next to the number that was pressed ---- */
  if (!pops) document.addEventListener("click", function (e) { // older phones have no popovers
    var b = e.target.closest && e.target.closest('[popovertarget^="slip-"]');
    all(".slip.shown").forEach(function (o) { if (!o.contains(e.target)) o.classList.remove("shown"); });
    if (b && b.getAttribute("popovertarget")) document.getElementById(b.getAttribute("popovertarget")).classList.add("shown");
  });
  all(".slip").forEach(function (slip) {
    var opener = null;
    all('[popovertarget="' + slip.id + '"]').forEach(function (b) {
      b.setAttribute("aria-haspopup", "dialog");
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () { opener = b; });
    });
    slip.addEventListener("toggle", function (e) {
      var open = e.newState === "open";
      if (opener) opener.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open || !opener) return;
      var r = opener.getBoundingClientRect(), w = slip.offsetWidth, h = slip.offsetHeight, m = 12;
      var top = r.bottom + 10;
      if (top + h > window.innerHeight - m) top = r.top - h - 10;
      slip.style.left = Math.max(m, Math.min(r.left, window.innerWidth - w - m)) + "px";
      slip.style.top = Math.max(m, Math.min(top, window.innerHeight - h - m)) + "px";
    });
    // a fixed slip would drift away from its number, so scrolling on closes it
    var y0 = 0;
    slip.addEventListener("beforetoggle", function (e) { if (e.newState === "open") y0 = window.scrollY; });
    window.addEventListener("scroll", function () { if (pops && slip.matches(":popover-open") && Math.abs(window.scrollY - y0) > 140) slip.hidePopover(); }, { passive: true });
  });

  /* ---- Copy email ---- */
  all("[data-copy]").forEach(function (b) {
    var label = b.querySelector("span"), idle = label.textContent, timer;
    b.addEventListener("click", function () {
      var say = function (t) { label.textContent = t; clearTimeout(timer); timer = setTimeout(function () { label.textContent = idle; }, 2000); };
      if (!navigator.clipboard) return say("Copy it from the line above");
      navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () { say("Copied"); }, function () { say("Copy it from the line above"); });
    });
  });

  /* ---- Clock and year ---- */
  var clocks = all("[data-clock]");
  if (clocks.length) {
    var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    var tick = function () { clocks.forEach(function (c) { c.textContent = fmt.format(new Date()) + " IST"; }); };
    tick();
    setInterval(tick, 15000);
  }
  all("[data-year]").forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* ---- Last public push on GitHub (skips this site's own repo) ---- */
  var push = document.querySelector("[data-lastpush]");
  if (push && window.fetch && Intl.RelativeTimeFormat) {
    var user = push.getAttribute("data-lastpush"), KEY = "lastpush:" + user;
    var show = function (d) {
      var s = (new Date(d.at).getTime() - Date.now()) / 1000, rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
      var u = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]].filter(function (x) { return Math.abs(s) >= x[1]; })[0] || ["minute", 60];
      var a = push.querySelector("a");
      a.textContent = d.repo;
      a.href = "https://github.com/" + user + "/" + d.repo;
      push.querySelector("[data-ago]").textContent = rtf.format(Math.round(s / u[1]), u[0]);
      push.hidden = false;
    };
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    if (saved && Date.now() - saved.t < 6e5) show(saved.d);
    else fetch("https://api.github.com/users/" + user + "/repos?sort=pushed&per_page=10", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (list) {
        var r = list.filter(function (x) { return !x.fork && !/\.github\.io$/i.test(x.name); })[0];
        if (!r) return;
        var d = { repo: r.name, at: r.pushed_at };
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
        show(d);
      }).catch(function () { /* the line stays hidden */ });
  }
})();
