/* aadityakumawat.me: the shapes the liquid takes.

   Runs in a worker, so building them never holds up the page. Each shape is a
   small height map: red is height, green is a position along the thing (used to
   send pulses through it), blue marks what should glow.

   The numbers are real where they can be: Company Hub uses the question count
   of all 669 companies, and nanoserve plays back a small batching simulation. */
"use strict";
var LX = 1.9, LY = 1.425; // half the size of the pool, in scene units
var W = 768, H = 576;

function rng(seed) { return function () { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function map() { return new Float32Array(W * H * 4); }
function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function each(data, x0, y0, x1, y1, fn) {
  var i0 = Math.max(0, Math.floor((x0 / LX + 1) / 2 * W)), i1 = Math.min(W - 1, Math.ceil((x1 / LX + 1) / 2 * W));
  var j0 = Math.max(0, Math.floor((y0 / LY + 1) / 2 * H)), j1 = Math.min(H - 1, Math.ceil((y1 / LY + 1) / 2 * H));
  for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) fn((j * W + i) * 4, ((i + 0.5) / W * 2 - 1) * LX, ((j + 0.5) / H * 2 - 1) * LY);
}
// three box blurs make a good round blur; used to take the corners off
function blur(d, ch, r) {
  var t = new Float32Array(Math.max(W, H));
  for (var pass = 0; pass < 2; pass++) {
    for (var dir = 0; dir < 2; dir++) {
      var n = dir ? H : W, m = dir ? W : H, st = dir ? W * 4 : 4, ln = dir ? 4 : W * 4;
      for (var j = 0; j < m; j++) {
        var b = j * ln + ch, s = 0, i;
        for (i = -r; i <= r; i++) s += d[b + Math.max(0, Math.min(n - 1, i)) * st];
        for (i = 0; i < n; i++) { t[i] = s / (2 * r + 1); s += d[b + Math.min(n - 1, i + r + 1) * st] - d[b + Math.max(0, i - r) * st]; }
        for (i = 0; i < n; i++) d[b + i * st] = t[i];
      }
    }
  }
}

/* nanoserve: twelve lanes of work over time. The far six wait for the slowest
   request of each batch; the near six refill a slot the moment it is free. The
   strip repeats, and the shader slides it. Red: distance to the end of the bar. */
function lanes() {
  var N = 1024, rows = 12, d = new Float32Array(N * rows * 4), T = 60, r = rng(11);
  var job = function () { return Math.min(17, 2.2 + Math.exp(0.9 + 0.75 * (r() + r() + r() - 1.5) * 1.6)); };
  var put = function (row, a, b, mark) {
    for (var i = Math.floor(a / T * N) - 1; i <= Math.ceil(b / T * N) + 1; i++) {
      var x = (i + 0.5) / N * T, inside = Math.min(x - a, b - x);
      if (inside <= 0) continue;
      var k = (row * N + ((i % N) + N) % N) * 4;
      if (inside > d[k]) { d[k] = inside; d[k + 2] = mark; }
    }
  };
  for (var t = 0; t < T - 3;) {
    var L = [], m = 0, k;
    for (k = 0; k < 6; k++) { L.push(job()); m = Math.max(m, L[k]); }
    if (t + m > T - 7) m = T - t;
    for (k = 0; k < 6; k++) { var e = Math.min(L[k], m); put(11 - k, t + 0.12, t + e - 0.12, 0); if (m - e > 0.9) put(11 - k, t + e + 0.12, t + m - 0.12, 1); }
    t += m;
  }
  for (k = 0; k < 6; k++) for (t = 0; t < T - 0.01;) { var q = Math.min(job(), T - t); if (T - t - q < 1.6) q = T - t; put(k, t + 0.12, t + q - 0.12, 0); t += q; }
  return { w: N, h: rows, data: d, repeat: true };
}

/* Sextant: records from three sources run together into entities. */
function strands() {
  var d = map(), r = rng(5), groups = [[1.02, 0.30, 11], [0.10, 0.34, 13], [-0.92, 0.36, 14]], ends = [], list = [], i, g;
  for (i = 0; i < 24; i++) ends.push(1.12 - i / 23 * 2.24);
  groups.forEach(function (q, gi) { for (var k = 0; k < q[2]; k++) list.push({ y: q[0] + (0.5 - (k + 0.5) / q[2]) * 2 * q[1], g: gi, k: k }); });
  // each source covers the whole range of entities, so its lines have to cross the others
  list.forEach(function (s) { s.e = Math.round((s.k + 0.5) / groups[s.g][2] * 23 + (r() - 0.5) * 1.5); s.e = Math.max(0, Math.min(23, s.e)); });
  var marked = 9;
  list.sort(function (a, b) { return (a.e === marked) - (b.e === marked); });
  list.forEach(function (s, n) {
    var hot = s.e === marked, w = 0.034, steps = 900, bend = 0.75 + 0.1 * s.g;
    for (var i = 0; i <= steps; i++) {
      var u = i / steps, x = -1.72 + u * 3.44, v = smooth(0.14, bend + 0.08, u), y = s.y + (ends[s.e] - s.y) * v;
      var top = (hot ? 0.16 : 0.085 + 0.03 * Math.sin(n * 2.4 + u * 5)) * smooth(0, 0.07, u) * smooth(0, 0.07, 1 - u);
      each(d, x - 0.004, y - w, x + 0.004, y + w, function (k, px, py) {
        var q = Math.abs(py - y) / w, h = q < 1 ? top * Math.sqrt(1 - q * q) : 0;
        if (h > d[k]) { d[k] = h; d[k + 1] = u; d[k + 2] = hot ? 1 : 0; }
      });
    }
  });
  blur(d, 0, 1);
  return { w: W, h: H, data: d };
}

/* Legal audio: a transcript as a tray of type, one sentence per row. */
function rows() {
  var d = map(), r = rng(29), picks = { 3: 1, 6: 2, 7: 3, 11: 4 }, n = 14;
  for (var j = 0; j < n; j++) {
    var y = 1.16 - j * 0.178, x = -1.45 + (j % 3 === 1 ? 0.16 : 0), end = 0.75 + r() * 0.72;
    while (x < end) {
      var w = 0.07 + r() * 0.2, hh = 0.052, a = x, b = x + w;
      each(d, a, y - hh, b, y + hh, function (k, px, py) {
        var R = 0.03, dx = Math.max(0, R - Math.min(px - a, b - px)), dy = Math.max(0, R - (hh - Math.abs(py - y))), q = Math.min(1, Math.hypot(dx, dy) / R);
        d[k] = Math.sqrt(1 - q * q); d[k + 2] = (picks[j] || 0) / 4;
      });
      x = b + 0.034;
    }
    // position along the page, for the reading head that passes over it
    each(d, -LX, y - 0.089, LX, y + 0.089, function (k, px) { d[k + 1] = (j + (px + LX) / (2 * LX)) / n; });
  }
  blur(d, 0, 1);
  return { w: W, h: H, data: d };
}

/* Company Hub: one spike per company, height to scale, tallest in the middle. */
function spikes(companies) {
  var d = map(), sum = function (c) { return c[0] + c[1] + c[2]; }, list = companies.slice().sort(function (a, b) { return sum(b) - sum(a); }), top = sum(list[0]);
  list.forEach(function (c, i) {
    var rad = 0.0508 * Math.sqrt(i + (i < 6 ? 1.4 : 0.6)) * (1 + 0.5 / Math.sqrt(i + 1)), an = i * 2.39996, x = rad * Math.cos(an) * 1.02, y = rad * Math.sin(an) * 0.98;
    if (Math.hypot(x, y) > 1.38) return;
    var h = 0.03 + 0.98 * sum(c) / top, w = 0.036 + 0.075 * Math.sqrt(sum(c) / top), hard = c[2] / sum(c);
    each(d, x - w, y - w, x + w, y + w, function (k, px, py) {
      var q = Math.hypot(px - x, py - y) / w;
      if (q >= 1) return;
      var z = h * Math.pow(1 - q, 1.45) + 0.012 * (1 - q * q);
      if (z > d[k]) { d[k] = z; d[k + 1] = i / list.length; d[k + 2] = hard > 0.17 ? smooth(1 - hard * 1.7, 1, 1 - q) : 0; }
    });
  });
  blur(d, 0, 1);
  return { w: W, h: H, data: d };
}

onmessage = function (e) {
  var make = { lanes: lanes, strands: strands, rows: rows, spikes: function () { return spikes(e.data.companies); } };
  e.data.want.forEach(function (name) { var s = make[name](); s.name = name; postMessage(s, [s.data.buffer]); });
};
