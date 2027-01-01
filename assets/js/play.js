/* What comes out of the links when they are pointed at: birds from Twitter,
   people from LinkedIn, squares from GitHub, the CV itself from the CV button.
   Each is a little scene in real 3D, drawn on a canvas that only exists while it
   is playing. Things pass behind the button as well as in front of it.
   The links work the same without any of this. */
(function () {
  "use strict";
  var ties = Array.prototype.slice.call(document.querySelectorAll("[data-play]"));
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!ties.length || !document.createElement("canvas").getContext) return;
  var root = document.documentElement, TAU = Math.PI * 2, live = [], ticking = 0, last = 0, touch = window.matchMedia("(hover: none)").matches;
  var any = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var ease = function (x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
  var back = function (x) { x = clamp(x, 0, 1) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; }; // a little past the end, then home
  var mix = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  var rgb = function (c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; };
  var dark = function () { return root.getAttribute("data-theme") === "dark"; };

  /* ---- Birds ----
     x is forward, y is up, z is to the side; about two units from beak to tail. */
  var RINGS = [[1.02, 0.1, 0.06], [0.84, 0.15, 0.2], [0.56, 0.16, 0.29], [0.16, 0.02, 0.33], [-0.32, -0.02, 0.24], [-0.8, 0.05, 0.08]], SIDES = 6;
  var SKY = [29, 155, 240], DEEP = [9, 84, 148], PALE = [176, 222, 255], LIGHT = [-0.36, -0.78, 0.51];
  var birdShape = function (flap, glide) { // the wings are made again for every beat
    var f = [], i, k, a, b, ring = function (r, k) { var t = k / SIDES * TAU; return [r[0], r[1] + Math.sin(t) * r[2], Math.cos(t) * r[2] * 0.92]; };
    for (i = 0; i < RINGS.length - 1; i++) for (k = 0; k < SIDES; k++) {
      a = RINGS[i]; b = RINGS[i + 1];
      f.push({ p: [ring(a, k), ring(a, k + 1), ring(b, k + 1), ring(b, k)], belly: Math.sin((k + 0.5) / SIDES * TAU) < -0.3 ? 0.55 : 0, body: 1 });
    }
    f.push({ p: [[1, 0.17, 0.05], [1, 0.17, -0.05], [1.3, 0.07, 0]], deep: 0.7 }, { p: [[1, 0.04, 0.05], [1, 0.04, -0.05], [1.3, 0.07, 0]], deep: 0.9 });
    f.push({ p: [[-0.7, 0.08, 0], [-1.34, 0.2, 0.3], [-1.16, 0.12, 0]], deep: 0.15 }, { p: [[-0.7, 0.08, 0], [-1.34, 0.2, -0.3], [-1.16, 0.12, 0]], deep: 0.15 });
    var up = 0.2 + (0.25 + 0.72 * glide) * Math.sin(flap), tip = up - 0.1 + 0.75 * glide * Math.sin(flap - 1.05), c1 = Math.cos(up), s1 = Math.sin(up), c2 = Math.cos(tip), s2 = Math.sin(tip);
    [1, -1].forEach(function (s) {
      var at = function (x, out, far) { return [x, 0.14 + s1 * out + s2 * far, s * (0.2 + c1 * out + c2 * far)]; };
      f.push({ p: [at(0.5, 0, 0), at(0.62, 0.8, 0), at(-0.42, 0.72, 0), at(-0.4, 0, 0)], deep: 0.06 });
      f.push({ p: [at(0.62, 0.8, 0), at(0.28, 0.8, 0.62), at(-0.22, 0.8, 0.98), at(-0.5, 0.8, 0.5), at(-0.42, 0.72, 0)], deep: 0.2 });
    });
    return f;
  };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var unit = function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var see = function (p) { var s = 460 / (460 - p[2]); return [p[0] * s, p[1] * s, s]; };
  var drawBird = function (g, b, fade) {
    var F = b.head, S = unit(cross(F, [0, -1, 0])), U = cross(S, F), c = Math.cos(b.bank), s = Math.sin(b.bank), n = b.size * ease(b.age * 3.2);
    var S2 = [S[0] * c + U[0] * s, S[1] * c + U[1] * s, S[2] * c + U[2] * s], U2 = [U[0] * c - S[0] * s, U[1] * c - S[1] * s, U[2] * c - S[2] * s];
    var put = function (q) { return [0, 1, 2].map(function (k) { return b.p[k] + n * (q[0] * F[k] + q[1] * U2[k] + q[2] * S2[k]); }); };
    birdShape(b.flap, b.glide).map(function (f) {
      var w = f.p.map(put), m = unit(cross([w[1][0] - w[0][0], w[1][1] - w[0][1], w[1][2] - w[0][2]], [w[2][0] - w[0][0], w[2][1] - w[0][1], w[2][2] - w[0][2]]));
      var lit = m[0] * LIGHT[0] + m[1] * LIGHT[1] + m[2] * LIGHT[2];
      if (f.body) { // which way is out
        var o = [0, 1, 2].map(function (k) { return w[0][k] + w[2][k] - 2 * (b.p[k] + n * (f.p[0][0] + f.p[2][0]) / 2 * F[k]); });
        if (o[0] * m[0] + o[1] * m[1] + o[2] * m[2] < 0) lit = -lit;
      } else lit = Math.abs(lit) * 0.9 + 0.05;
      var col = lit > 0.3 ? mix(SKY, PALE, (lit - 0.3) * 0.85) : mix(DEEP, SKY, clamp((lit + 0.55) / 0.85, 0, 1));
      if (f.belly) col = mix(col, PALE, f.belly); if (f.deep) col = mix(col, DEEP, f.deep);
      return { w: w, c: col, z: w.reduce(function (t, q) { return t + q[2]; }, 0) / w.length };
    }).sort(function (x, y) { return x.z - y.z; }).forEach(function (f) {
      g.beginPath();
      f.w.forEach(function (q, k) { var e = see(q); if (k) g.lineTo(e[0], e[1]); else g.moveTo(e[0], e[1]); });
      g.closePath(); g.fillStyle = g.strokeStyle = rgb(f.c, fade); g.fill(); g.stroke();
    });
  };

  var ACTS = {
    birds: function (s) {
      var flock = [], wide = window.innerWidth > 700, want = wide ? 9 : 7, room = s.w / 2;
      s.reach = [room + 240, wide ? 310 : 260, room + 240, 180];
      var hatch = function (n) {
        for (var i = 0; i < n; i++) {
          var side = Math.random() < 0.5 ? -1 : 1;
          flock.push({
            wait: i * 0.07, age: 0, p: [side * any(0, 6), 0, 4], v: [side * any(60, 190), any(-240, -120), any(-80, 120)], head: [side, 0, 0.1], bank: 0,
            th: any(0, TAU), turn: any(1.5, 2.3) * (i % 4 === 3 ? -1 : 1), rx: room + any(34, 130), rz: any(70, 150), y: -any(-18, 84), dy: any(12, 34), ph: any(0, TAU),
            flap: any(0, TAU), beat: any(25, 33), glide: 1, size: any(12, 17) * (wide ? 1 : 0.82), off: 0
          });
        }
      };
      return {
        on: function () { hatch(want - flock.filter(function (b) { return !b.off; }).length); },
        off: function () { flock.forEach(function (b, i) { b.off = 0.001; b.wait = b.age ? 0 : 9; b.to = [(b.v[0] < 0 ? -1 : 1) * any(160, 420), -any(330, 560), any(-120, 200)]; }); },
        draw: function (g, dt) {
          flock = flock.filter(function (b) { return b.off < 0.95 && b.wait < 9; });
          flock.forEach(function (b) {
            if (b.wait > 0) { b.wait -= dt; return; }
            b.age += dt; b.th += b.turn * dt;
            var a, k;
            if (b.off) { b.off += dt; a = [0, 1, 2].map(function (k) { return (b.to[k] - b.v[k]) * 3.4; }); }
            else {
              var goal = [Math.cos(b.th) * b.rx + s.px * 0.22, b.y + Math.sin(b.th * 2 + b.ph) * b.dy + s.py * 0.3, Math.sin(b.th) * b.rz];
              a = [0, 1, 2].map(function (k) { return (goal[k] - b.p[k]) * 22 - b.v[k] * 4.6; });
            }
            for (k = 0; k < 3; k++) { b.v[k] += a[k] * dt; }
            var fast = Math.hypot(b.v[0], b.v[1], b.v[2]), cap = b.off ? 640 : 430; if (fast > cap) for (k = 0; k < 3; k++) b.v[k] *= cap / fast;
            for (k = 0; k < 3; k++) b.p[k] += b.v[k] * dt;
            b.head = unit(mix(b.head, unit([b.v[0], b.v[1] * 0.7, b.v[2]]), 1 - Math.exp(-dt * 9)));
            var side = unit(cross(b.head, [0, -1, 0])), pull = a[0] * side[0] + a[1] * side[1] + a[2] * side[2];
            b.bank += (clamp(pull * 0.0011, -0.85, 0.85) - b.bank) * (1 - Math.exp(-dt * 6));
            // beating hard going up, gliding on the way down
            var work = b.off || b.age < 0.6 ? 1 : clamp(0.55 - b.v[1] * 0.006 + 0.4 * Math.sin(b.age * 1.7 + b.ph), 0.1, 1);
            b.glide += (work - b.glide) * (1 - Math.exp(-dt * 5)); b.flap += b.beat * (0.45 + 0.55 * b.glide) * dt;
          });
          var up = flock.filter(function (b) { return b.age > 0; }).sort(function (x, y) { return x.p[2] - y.p[2]; }), cut = false;
          g.lineWidth = 0.6; g.lineJoin = "round";
          up.forEach(function (b) { if (b.p[2] > 0 && !cut) { s.hole(g); cut = true; } drawBird(g, b, b.off ? clamp(1.6 - b.off * 2, 0, 1) : 1); });
          if (!cut) s.hole(g);
          return flock.length > 0;
        }
      };
    },

    /* ---- People, and who knows whom ---- */
    people: function (s) {
      var N = 17, all = [], ways = [], t = 0, spin = any(0, TAU), BLUE = [10, 102, 194], rx = s.w / 2 + 64, ry = s.h / 2 + 56;
      s.reach = [rx + 50, ry + 46, rx + 50, ry + 46];
      for (var i = 0; i < N; i++) {
        var y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
        all.push({ q: [Math.cos(th) * r, y, Math.sin(th) * r], big: i % 3 === 1, r: i % 3 === 1 ? any(10, 13) : any(2.8, 4.8), k: 0, wait: any(0, 0.3), bob: any(0, TAU) });
      }
      all.forEach(function (a, i) {
        all.map(function (b, j) { return [Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1], a.q[2] - b.q[2]), j]; }).sort(function (x, y) { return x[0] - y[0]; }).slice(1, 4)
          .forEach(function (n) { if (!ways.some(function (w) { return (w.a === i && w.b === n[1]) || (w.a === n[1] && w.b === i); })) ways.push({ a: i, b: n[1], go: any(-1.6, 0.6), pace: any(0.9, 1.5) }); });
      });
      return {
        on: function () {}, off: function () {},
        draw: function (g, dt) {
          t += dt; spin += dt * (0.62 + s.px * 0.004);
          var night = dark(), line = night ? [92, 172, 255] : [10, 102, 194], spark = night ? [214, 236, 255] : [0, 62, 130], c = Math.cos(spin), n = Math.sin(spin), lean = 0.34 + s.py * 0.004, lc = Math.cos(lean), ls = Math.sin(lean);
          all.forEach(function (a) {
            if (a.wait > 0) a.wait -= dt; else a.k = clamp(a.k + dt * (s.active ? 1.7 : -3.2), 0, 1);
            var k = s.active ? back(a.k) : ease(a.k), x = a.q[0] * c + a.q[2] * n, z = a.q[2] * c - a.q[0] * n, yy = a.q[1] * lc - z * ls; z = z * lc + a.q[1] * ls;
            a.at = see([x * rx * k, yy * ry * k + Math.sin(t * 1.6 + a.bob) * 2, z * 92 * k]); a.z = z;
          });
          var bits = ways.map(function (w) { return { z: (all[w.a].z + all[w.b].z) / 2 - 0.01, w: w }; }).concat(all.map(function (a) { return { z: a.z, a: a }; })).sort(function (x, y) { return x.z - y.z; }), cut = false;
          g.lineCap = "round";
          bits.forEach(function (o) {
            if (o.z > 0 && !cut) { s.hole(g); cut = true; }
            var near = 0.5 + 0.5 * o.z;
            if (o.w) {
              var A = all[o.w.a], B = all[o.w.b], grown = ease(Math.min(A.k, B.k) * 2.2 - 1.1);
              if (!grown) return;
              g.strokeStyle = rgb(line, 0.22 + 0.5 * near); g.lineWidth = 0.9 + 0.7 * near;
              g.beginPath(); g.moveTo(A.at[0], A.at[1]); g.lineTo(A.at[0] + (B.at[0] - A.at[0]) * grown, A.at[1] + (B.at[1] - A.at[1]) * grown); g.stroke();
              o.w.go += dt * o.w.pace; if (o.w.go > 1) o.w.go = any(-2.4, -0.4); // a message goes down the line
              if (o.w.go > 0 && grown > 0.95) { g.fillStyle = rgb(spark, 0.5 + 0.5 * near); g.beginPath(); g.arc(A.at[0] + (B.at[0] - A.at[0]) * o.w.go, A.at[1] + (B.at[1] - A.at[1]) * o.w.go, 1.9, 0, TAU); g.fill(); }
              return;
            }
            var a = o.a, r = a.r * a.at[2] * (s.active ? back(a.k) : ease(a.k));
            if (r < 0.3) return;
            g.save(); g.translate(a.at[0], a.at[1]);
            g.fillStyle = rgb(mix(BLUE, night ? [4, 40, 82] : [120, 170, 220], (1 - near) * 0.6)); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
            if (a.big) {
              g.clip(); g.fillStyle = rgb([255, 255, 255], 0.62 + 0.38 * near);
              g.beginPath(); g.arc(0, -r * 0.2, r * 0.34, 0, TAU); g.fill();
              g.beginPath(); g.ellipse(0, r * 0.86, r * 0.64, r * 0.62, 0, 0, TAU); g.fill();
            }
            g.restore();
          });
          if (!cut) s.hole(g);
          return s.active || all.some(function (a) { return a.k > 0; });
        }
      };
    },

    /* ---- Squares, the way GitHub shows a year of work. They say hello: it is a
            greeting, not my contribution count. ---- */
    squares: function (s) {
      var WORD = ["1001011110100001000001100", "1001010000100001000010010", "1111011100100001000010010", "1001010000100001000010010", "1001011110111101111001100"];
      var cols = 26, rows = 7, step = Math.min(10, (window.innerWidth - 44) / cols), size = step - 2, wide = cols * step, high = rows * step, cells = [], t = 0, falling = false;
      var above = s.box.top > high + 50 && !(touch && window.innerHeight - s.box.bottom > high + 46), card = 0, gx = clamp(0, 20 + wide / 2 - s.cx, window.innerWidth - 20 - wide / 2 - s.cx), gy = (s.h / 2 + 24 + high / 2) * (above ? -1 : 1);
      s.reach = [Math.max(s.w / 2, wide / 2 - gx) + 50, above ? high + s.h / 2 + 90 : 90, Math.max(s.w / 2, wide / 2 + gx) + 50, above ? 130 : high + s.h / 2 + 130];
      var NIGHT = [[22, 27, 34], [14, 68, 41], [0, 109, 50], [38, 166, 65], [57, 211, 83]], DAY = [[226, 229, 233], [155, 233, 168], [64, 196, 99], [48, 161, 78], [33, 110, 57]];
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) cells.push({
        c: c, r: r, lit: r > 0 && r < 6 && c > 0 && WORD[r - 1].charAt(c - 1) === "1", x: gx + (c - cols / 2 + 0.5) * step, y: gy + (r - rows / 2 + 0.5) * step,
        sx: any(-0.3, 0.3) * s.w, arc: any(8, 54) * (above ? -1 : 1), wait: Math.abs((c - cols / 2) * step + gx) / 900 + (rows - r) * 0.012 + any(0, 0.1), k: 0, turns: Math.round(any(1, 3)) * (Math.random() < 0.5 ? -1 : 1), spin: any(-2.4, 2.4), v: null
      });
      return {
        on: function () { if (falling) { falling = false; cells.forEach(function (q) { q.v = null; q.k = 0; q.wait = any(0, 0.18); }); } },
        off: function () { falling = true; t = 0; cells.forEach(function (q) { q.v = [any(-70, 70), any(-210, -40), any(-9, 9)]; q.o = [0, 0, 0]; }); },
        draw: function (g, dt) {
          var night = dark(), pal = night ? NIGHT : DAY; t += dt;
          card = clamp(card + dt * (falling ? -7 : 2.4), 0, 1);
          if (card) { // the card they sit on swells out of the button
            var b = ease(card), cw = (wide + 18) * (0.3 + 0.7 * b), ch = (high + 18) * (0.3 + 0.7 * b);
            g.globalAlpha = b; g.fillStyle = night ? "#0d1117" : "#fff"; g.strokeStyle = night ? "#30363d" : "#d1d9e0"; g.lineWidth = 1;
            s.round(g, gx * b - cw / 2, gy * b - ch / 2, cw, ch, 9); g.fill(); g.stroke(); g.globalAlpha = 1;
          }
          cells.forEach(function (q) {
            if (q.wait > 0 && !falling) { q.wait -= dt; return; }
            if (!falling) q.k = Math.min(1, q.k + dt / 0.72);
            if (!q.k) return;
            var e = ease(q.k), x = q.sx + (q.x - q.sx) * e, y = q.y * e + Math.sin(Math.PI * e) * q.arc, turn = (1 - e) * q.spin, tip = Math.cos((1 - e) * q.turns * Math.PI), fade = 1;
            if (falling) { for (var k = 0; k < 3; k++) q.o[k] += q.v[k] * dt; q.v[1] += 1250 * dt; x += q.o[0]; y += q.o[1]; turn += q.o[2]; tip = Math.cos(q.o[2] * 1.3); fade = clamp(1.5 - t * 2, 0, 1); }
            var lvl = q.lit ? clamp(3.35 + 0.95 * Math.sin(s.t * 3.4 - q.c * 0.36 + q.r * 0.45), 2, 4) * ease(q.k * 2 - 1) : 0, a = Math.floor(lvl), col = mix(pal[a], pal[Math.min(4, a + 1)], lvl - a);
            var m = size * (0.45 + 0.55 * e), cs = Math.cos(turn), sn = Math.sin(turn);
            g.save(); g.transform(cs * tip, sn * tip, -sn, cs, x, y);
            g.fillStyle = rgb(tip < 0 ? mix(col, [0, 0, 0], 0.3) : col, fade); s.round(g, -m / 2, -m / 2, m, m, 1.8); g.fill(); g.restore();
          });
          s.hole(g);
          return !falling || t < 0.75;
        }
      };
    },

    /* ---- The CV: the page itself feeds out of the button, still hot ---- */
    paper: function (s) {
      var img = ACTS.cv, H = 284, above = s.box.top, below = window.innerHeight - s.box.bottom, up = above > H + 24 || above > below;
      H = Math.min(H, (up ? above : below) - 24); var W = H * 440 / 622, out = 0, v = 0, gx = clamp(0, 12 + W / 2 - s.cx, window.innerWidth - 12 - W / 2 - s.cx);
      s.reach = [W / 2 - gx + 60, up ? H + s.h / 2 + 50 : 40, W / 2 + gx + 60, up ? 40 : H + s.h / 2 + 60];
      return {
        on: function () {}, off: function () {},
        draw: function (g, dt) {
          if (!img.naturalWidth) return s.active; // still on its way
          for (var n = 0; n < 4; n++) { v += ((s.active ? 1 : -0.04) - out) * (s.active ? 74 : 190) * dt / 4 - v * (s.active ? 12.5 : 24) * dt / 4; out += v * dt / 4; }
          if (!s.active && out < 0.004) return false;
          // the page squeezes out through the button and is flat again once it is clear of it
          var whole = H + s.h / 2 + 9, e = Math.max(0, out) * whole, from = Math.max(0, e - H), y = from, z = 0, pts = [], d = 2.5, lean = clamp(s.px / 90, -1, 1) * 0.05, rush = clamp(Math.abs(v) * 0.5, 0, 1);
          var slot = Math.min(W, s.w - s.h * 0.8), tight = clamp((whole - e) / (H * 0.3), 0, 1);
          for (var q = from; q < e + d; q += d) { // q: how far this bit of the page is from the button
            var k = Math.max(0, q - s.h / 2) / H, a = (0.1 + 0.75 * rush) * Math.pow(k, 1.4) + 0.2 * k * Math.sin(k * 5 - s.t * 2.6);
            pts.push([y, z, a, Math.min(q, e)]); y += Math.cos(a) * d; z += Math.sin(a) * d;
          }
          if (pts.length < 2) return true;
          var dir = up ? -1 : 1, edge = pts.map(function (p) {
            var f = 620 / (620 - p[1]), open = ease((p[3] - s.h * 0.4) / 110), thin = 1 - tight * (1 - open);
            return [f * (slot + (W - slot) * thin) / 2, gx * (1 - tight * (1 - open)) + lean * p[3], dir * p[0] * (1 + (f - 1) * 0.3)];
          }), last = edge.length - 1;
          g.save(); g.shadowColor = dark() ? "rgba(255,90,20,.28)" : "rgba(20,14,8,.34)"; g.shadowBlur = 26 * s.dpr; g.shadowOffsetY = (dark() ? 0 : 8) * s.dpr;
          g.fillStyle = "#fff"; g.beginPath();
          edge.forEach(function (p, i) { if (i) g.lineTo(p[1] - p[0], p[2]); else g.moveTo(p[1] - p[0], p[2]); });
          for (var j = last; j >= 0; j--) g.lineTo(edge[j][1] + edge[j][0], edge[j][2]);
          g.closePath(); g.fill(); g.restore();
          for (j = 0; j < last; j++) {
            var A = edge[j], B = edge[j + 1], far = pts[j][3], sh = d / H * img.naturalHeight, sy = up ? (e - far - d) / H * img.naturalHeight : (1 - (e - far) / H) * img.naturalHeight;
            var x = A[1] - A[0], w = A[0] * 2, top = Math.min(A[2], B[2]), h = Math.abs(B[2] - A[2]) + 0.7;
            sy = clamp(sy, 0, img.naturalHeight - sh);
            g.drawImage(img, 0, sy, img.naturalWidth, sh, x, top, w, h);
            var dim = clamp(pts[j][2] * 0.5, -0.1, 0.34);
            if (dim > 0.01) { g.fillStyle = "rgba(20,12,6," + dim.toFixed(3) + ")"; g.fillRect(x, top, w, h); }
            var hot = clamp(1 - (far - s.h / 2) / 90, 0, 1) * clamp(Math.abs(v) * 0.34, 0, 0.9); // it cools as it leaves
            if (hot > 0.01) { g.fillStyle = "rgba(255,84,18," + (hot * hot * 0.95).toFixed(3) + ")"; g.fillRect(x, top, w, h); }
          }
          s.hole(g);
          return true;
        }
      };
    }
  };

  /* ---- One scene: a canvas that stays with its link ---- */
  var Scene = function (el) {
    var s = this, c = this.c = document.createElement("canvas"), g = c.getContext("2d");
    this.el = el; this.t = 0; this.px = this.py = 0; this.ex = this.ey = 0;
    this.measure(); this.act = ACTS[el.getAttribute("data-play")](this);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.wide = Math.ceil(this.reach[0] + this.reach[2]); this.high = Math.ceil(this.reach[1] + this.reach[3]);
    c.className = "play"; c.setAttribute("aria-hidden", "true");
    c.width = this.wide * this.dpr; c.height = this.high * this.dpr; c.style.width = this.wide + "px"; c.style.height = this.high + "px";
    (el.closest(".menu") || document.body).appendChild(c);
    this.step = function (dt) {
      s.t += dt; s.measure();
      s.px += (s.ex - s.px) * Math.min(1, dt * 6); s.py += (s.ey - s.py) * Math.min(1, dt * 6);
      c.style.transform = "translate(" + (s.cx - s.reach[0]).toFixed(1) + "px," + (s.cy - s.reach[1]).toFixed(1) + "px)";
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.setTransform(s.dpr, 0, 0, s.dpr, s.reach[0] * s.dpr, s.reach[1] * s.dpr);
      if (s.act.draw(g, dt) && s.box.width) return true;
      c.remove(); el.scene = null; el.classList.remove("playing");
      return false;
    };
  };
  Scene.prototype.measure = function () { var b = this.box = this.el.getBoundingClientRect(); this.w = b.width; this.h = b.height; this.cx = b.left + b.width / 2; this.cy = b.top + b.height / 2; };
  Scene.prototype.round = function (g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // whatever has been drawn so far is behind the button: cut the button's shape out of it
  Scene.prototype.hole = function (g) { g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; g.fillStyle = "#000"; this.round(g, -this.w / 2 - 1, -this.h / 2 - 1, this.w + 2, this.h + 2, this.h); g.fill(); g.restore(); };

  var frame = function (now) {
    ticking = 0;
    var dt = clamp((now - last) / 1000, 0.001, 0.04); last = now;
    live = live.filter(function (s) { return s.step(dt); });
    if (live.length) ticking = requestAnimationFrame(frame);
  };
  var start = function (el) {
    clearTimeout(el.ends);
    if (calm.matches || !el.offsetWidth) return;
    var s = el.scene;
    if (!s) { s = el.scene = new Scene(el); live.push(s); el.classList.add("playing"); }
    if (!s.active) { s.active = true; s.act.on(); }
    if (!ticking) { last = performance.now(); ticking = requestAnimationFrame(frame); }
  };
  var stop = function (el) { var s = el.scene; clearTimeout(el.ends); if (s && s.active) { s.active = false; s.ex = s.ey = 0; s.act.off(); } };
  var show = function (el, ms) { start(el); el.ends = setTimeout(function () { stop(el); }, ms); };

  ACTS.cv = new Image();
  var fetchCv = function () { if (!ACTS.cv.src) ACTS.cv.src = "/assets/img/cv.webp"; };

  ties.forEach(function (el) {
    el.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") { clearTimeout(el.soon); el.soon = setTimeout(function () { start(el); }, 70); } }); // not for a pointer that is only passing
    el.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") { clearTimeout(el.soon); stop(el); } });
    el.addEventListener("pointermove", function (e) { var s = el.scene; if (s && s.active && e.pointerType !== "touch") { s.ex = e.clientX - s.cx; s.ey = e.clientY - s.cy; } }, { passive: true });
    el.addEventListener("click", function () { if (!el.matches(":hover") || window.matchMedia("(hover: none)").matches) show(el, 2200); });
    el.addEventListener("focus", function () { try { if (el.matches(":focus-visible")) start(el); } catch (e) {} });
    el.addEventListener("blur", function () { if (!el.matches(":hover")) stop(el); });
  });
  window.addEventListener("pagehide", function () { ties.forEach(stop); });
  // the picture of the CV is only fetched once somebody is near a CV button
  document.addEventListener("pointermove", fetchCv, { once: true, passive: true });
  document.addEventListener("focusin", fetchCv, { once: true });

  /* ---- Nobody hovers on a phone, so there each one plays once by itself when
          its row comes into view. The birds also fly once after the opening. ---- */
  if (!("IntersectionObserver" in window) || calm.matches) return;
  if (touch) Array.prototype.forEach.call(document.querySelectorAll(".ties-big"), function (row) {
    var io = new IntersectionObserver(function (list) {
      if (!list[0].isIntersecting) return;
      io.disconnect(); fetchCv();
      var at = 500;
      Array.prototype.forEach.call(row.querySelectorAll("[data-play]"), function (el) {
        var ms = { birds: 2600, people: 2300, squares: 2500 }[el.getAttribute("data-play")];
        setTimeout(function () { if (!root.classList.contains("menu-open")) show(el, ms); }, at); at += ms + 250;
      });
    }, { threshold: 0.9 });
    io.observe(row);
  });
  var first = document.querySelector('.hero [data-play="birds"]');
  if (first && (touch || !root.classList.contains("seen"))) {
    var wait = setInterval(function () {
      if (!root.classList.contains("go")) return;
      clearInterval(wait);
      setTimeout(function () { var b = first.getBoundingClientRect(); if (b.top > 0 && b.bottom < window.innerHeight + 4 && !first.scene && !root.classList.contains("menu-open")) show(first, 2400); }, 2600);
    }, 300);
  }
})();
