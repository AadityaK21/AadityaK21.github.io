/* aadityakumawat.me: everything that isn't the drawing. No dependencies. */
(function () {
  "use strict";
  var root = document.documentElement;
  var all = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };

  /* ---- Light / dark ---- */
  var toggles = all("[data-theme-toggle]"), themeMeta = document.querySelector('meta[name="theme-color"]');
  var sync = function () {
    var dark = root.getAttribute("data-theme") === "dark";
    toggles.forEach(function (b) {
      b.setAttribute("aria-pressed", dark ? "true" : "false");
      b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    });
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#120c2c" : "#e8ede4");
  };
  sync();
  toggles.forEach(function (b) {
    b.addEventListener("click", function () {
      var dark = root.getAttribute("data-theme") !== "dark";
      if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
      sync();
      window.dispatchEvent(new Event("themechange"));
    });
  });

  /* ---- Header: out of the way going down, back going up, and dressed for the
          section underneath it ---- */
  var header = document.querySelector(".site-header");
  if (header) {
    var inks = all("[data-ink]"), lastY = window.scrollY, queued = false;
    var place = function () {
      queued = false;
      var y = window.scrollY, h = header.offsetHeight / 2;
      header.classList.toggle("at-top", y < 40);
      if (Math.abs(y - lastY) > 6) { header.classList.toggle("away", y > lastY && y > 240); lastY = y; }
      header.classList.toggle("ink", inks.some(function (el) { var r = el.getBoundingClientRect(); return r.top <= h && r.bottom > h; }));
    };
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(place); } }, { passive: true });
    window.addEventListener("resize", place);
    place();
  }

  /* ---- Jumps within the page: glide to something close by, cut to anything
          further, and let the strokes do the travelling ---- */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.pathname !== location.pathname || a.hash.length < 2) return;
    var to = document.getElementById(a.hash.slice(1));
    var far = !to || Math.abs(to.getBoundingClientRect().top) > window.innerHeight * 1.8; // "#top" has no element
    root.style.scrollBehavior = far || calm.matches ? "auto" : "smooth";
  });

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
