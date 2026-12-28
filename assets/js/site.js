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
    root.style.scrollBehavior = far || calm.matches ? "auto" : "smooth";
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
    });
  }

  // a project taller than the screen is held by its last line, not its first
  var holds = all(".chapter-in");
  var hold = function () { holds.forEach(function (el) { el.style.top = Math.min(0, window.innerHeight - el.offsetHeight) + "px"; }); };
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

  /* ---- Phone menu ---- */
  var menu = document.getElementById("menu");
  if (menu && menu.showPopover) {
    var x = document.createElement("button");
    x.type = "button";
    x.className = "icon-btn menu-close";
    x.setAttribute("aria-label", "Close menu");
    x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 3.5l13 13M16.5 3.5l-13 13" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    x.addEventListener("click", function () { menu.hidePopover(); });
    menu.insertBefore(x, menu.firstChild);
    all("a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.hidePopover(); }); });
  }

  /* ---- Number slips: open next to the number that was pressed ---- */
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
    window.addEventListener("scroll", function () { if (slip.matches(":popover-open") && Math.abs(window.scrollY - y0) > 140) slip.hidePopover(); }, { passive: true });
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
