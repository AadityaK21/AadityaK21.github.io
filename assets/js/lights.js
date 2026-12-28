/* aadityakumawat.me: the light switch.

   Changing the theme presses a thumbprint onto the page. The other theme shows
   through its ridges, which spread from the core, swell and run together until
   they are the whole screen. It lands on whatever the liquid is doing at the
   moment, and the liquid takes the hit: black metal turns into white porcelain.

   It is a View Transition whose clip-path is the print: about 80 ridges, each a
   closed outline that keeps the same number of points from start to finish, so
   the browser can do the in-between frames itself. Browsers without View
   Transitions, and people who ask for less motion, get a plain switch. */
(function () {
  "use strict";
  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var toggles = Array.prototype.slice.call(document.querySelectorAll("[data-theme-toggle]"));
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var isDark = function () { return root.getAttribute("data-theme") === "dark"; };

  var sync = function () {
    var dark = isDark();
    toggles.forEach(function (b) {
      b.setAttribute("aria-label", dark ? "Lights on: switch to the white theme" : "Lights off: switch to the black theme");
      var word = b.querySelector("span");
      if (word) word.textContent = dark ? "Lights on" : "Lights off";
    });
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#000000" : "#f3f3f1");
  };

  var apply = function (dark) {
    root.setAttribute("data-theme", dark ? "dark" : "light");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    sync();
    window.dispatchEvent(new Event("themechange"));
  };

  /* ---- the press ---- */
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  var ridges = null;
  var readRidges = function (skip) {
    return window.FIELD_DATA.print.map(function (p) {
      var x = 0, y = 0, pts = [], n = p.length / 3;
      for (var i = 0; i < n; i++) {
        x += p[i * 3]; y += p[i * 3 + 1];
        if (i % skip === 0 || i === n - 1) pts.push({ x: x / 1000, y: y / 1000, w: p[i * 3 + 2] * 0.0006 });
      }
      for (i = 0; i < pts.length; i++) { // unit normal at every point
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        pts[i].nx = -(b.y - a.y) / l; pts[i].ny = (b.x - a.x) / l;
        pts[i].r = Math.hypot(pts[i].x, pts[i].y - 0.06);
      }
      return pts.length > 1 ? pts : null;
    }).filter(Boolean);
  };

  var STEPS = 16, TIME = 1350;
  var frames = function () {
    var W = window.innerWidth, H = window.innerHeight, small = Math.min(W, H) < 620;
    if (!ridges) ridges = readRidges(small ? 4 : 3);
    var from = window.LIQUID && window.LIQUID.print();
    var big = 0.44 * Math.min(H, W * 1.25);
    var at = from || { x: W / 2, y: H / 2, S: big, rot: [0, 0, 0] };
    // the same small turn the drawing has, so the outlines start on its ridges
    var a = Math.cos(at.rot[0]), b = Math.sin(at.rot[0]), c = Math.cos(at.rot[1]), d = Math.sin(at.rot[1]), e = Math.cos(at.rot[2]), f = Math.sin(at.rot[2]);
    var turn = function (x, y) {
      var z = 0.36 * (1 - 0.8 * x * x - 0.62 * y * y), k = 4.4 / (4.4 - (b * f - a * d * e) * x - (b * e + a * d * f) * y - a * c * z);
      return [(c * e * x - c * f * y + d * z) * k, -((a * f + b * d * e) * x + (a * e - b * d * f) * y - b * c * z) * k];
    };
    // how much bigger the print has to get before its edge passes every corner
    var need = 1;
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(function (p) { need = Math.max(need, Math.hypot((p[0] - at.x) / (0.66 * at.S), (p[1] - at.y) / (0.86 * at.S))); });
    var out = [];
    for (var s = 0; s <= STEPS; s++) {
      var u = s / STEPS;
      var front = 1.5 * (1 - Math.pow(1 - Math.min(1, u / 0.5), 1.8));  // the ridges fill in from the core
      var swell = 1 + 3.2 * Math.pow(Math.max(0, (u - 0.34) / 0.66), 1.6); // then thicken
      var zoom = at.S * Math.pow(need, Math.pow(Math.max(0, (u - 0.2) / 0.8), 1.7)); // while the print comes closer
      var path = "";
      for (var i = 0; i < ridges.length; i++) {
        var pts = ridges[i], n = pts.length, back = "";
        for (var j = 0; j < n; j++) {
          var q = pts[j], w = q.w * swell * ease((front - q.r) / 0.2 + 0.02);
          // the two ends come to a point, and reach out as the ridge thickens
          var tip = j === 0 ? 1 : j === n - 1 ? -1 : 0, X = q.x - q.ny * tip * (swell - 1) * 0.009, Y = q.y + q.nx * tip * (swell - 1) * 0.009;
          if (tip) w *= Math.min(1, 0.25 + (swell - 1) * 0.5);
          var l = turn(X + q.nx * w, Y + q.ny * w), r = turn(X - q.nx * w, Y - q.ny * w);
          path += (j ? "L" : "M") + (at.x + l[0] * zoom).toFixed(1) + " " + (at.y + l[1] * zoom).toFixed(1);
          back = "L" + (at.x + r[0] * zoom).toFixed(1) + " " + (at.y + r[1] * zoom).toFixed(1) + back;
        }
        path += back + "Z";
      }
      // the print's own shape closes the last gaps between the ridges
      var h = Math.pow(Math.max(0, (u - 0.56) / 0.44), 1.5), R = [0.74 * h * zoom * 1.12, 0.96 * h * zoom * 1.12];
      for (var g = 0; g < 28; g++) path += (g ? "L" : "M") + (at.x + Math.cos(g / 14 * Math.PI) * R[0]).toFixed(1) + " " + (at.y + Math.sin(g / 14 * Math.PI) * R[1]).toFixed(1);
      out.push('path("' + path + 'Z")');
    }
    return out;
  };

  var busy = false;
  var change = function () {
    if (busy) return;
    var dark = !isDark();
    if (!document.startViewTransition || calm.matches || !window.FIELD_DATA || document.hidden) { apply(dark); return; }
    busy = true;
    var clip = frames();
    root.classList.add("pressing");
    var liquid = window.LIQUID;
    var vt = document.startViewTransition(function () { apply(dark); if (liquid) { liquid.now(); liquid.drop(2.5, 0, 0); } });
    vt.ready.then(function () {
      root.animate({ clipPath: clip }, { duration: TIME, easing: "linear", fill: "both", pseudoElement: "::view-transition-new(root)" });
    }).catch(function () {});
    vt.finished.catch(function () {}).then(function () { root.classList.remove("pressing"); busy = false; });
  };

  sync();
  toggles.forEach(function (b) { b.addEventListener("click", change); });
  window.addEventListener("lights", change); // sent by the print when it is held
  window.addEventListener("storage", function (e) { // keep other open tabs in step
    if (e.key === "theme" && e.newValue && (e.newValue === "dark") !== isDark()) apply(e.newValue === "dark");
  });
})();
