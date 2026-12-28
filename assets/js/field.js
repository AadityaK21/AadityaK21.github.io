/* aadityakumawat.me: the field.

   One fixed set of strokes draws everything on the site. In the hero it is a
   thumbprint; as the page scrolls, the same strokes rebuild themselves into the
   mechanism behind each project. No libraries.

   How it fits together
   - An element with data-form="<name>" is a slot: an empty box in the layout.
     The shape is fitted to that box, so the CSS decides where drawings go.
   - A shape fills four arrays: P (stroke centre), Q (half-vector along the
     stroke), W (width) and A (accent, 0 to 1), in units where 2 is about the
     height of the slot.
   - Each frame projects the shape on screen and the one arriving next, and
     blends the two stroke by stroke.
   - On paper the strokes are ink. In the black theme they are the light source:
     each takes its colour from the way it points, so a print shows its own
     orientation map, and the pointer works as a lamp.
   - WebGL draws the strokes. If it is missing, a 2D canvas does the same job. */
(function () {
  "use strict";

  var DATA = window.FIELD_DATA;
  var slots = Array.prototype.slice.call(document.querySelectorAll("[data-form]"));
  if (!DATA || !slots.length) return;

  var root = document.documentElement;
  var stillQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var still = stillQuery.matches;
  var N = Math.min(window.innerWidth, window.innerHeight) < 620 ? 5400 : 9000;
  var PI = Math.PI;

  /* ---------- small maths ---------- */
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var random = function (seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  var gauss = function (r) { return Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * PI * r()); };

  /* ---------- shapes ---------- */
  var shapes = {};
  var makeShape = function (name) {
    var s = { P: new Float32Array(N * 3), Q: new Float32Array(N * 3), W: new Float32Array(N), A: new Float32Array(N), box: [2.2, 2.1], rot: [0, 0, 0] };
    build[name](s);
    if (s.update) s.update(s, 0, 0.85, 1);
    // Strokes are matched left to right between shapes, so they stream across
    // the page together instead of exploding.
    var idx = new Array(N);
    for (var i = 0; i < N; i++) idx[i] = i;
    idx.sort(function (a, b) { return s.P[a * 3] - s.P[b * 3] || a - b; });
    s.order = new Uint16Array(idx);
    return s;
  };
  var getShape = function (name) { return shapes[name] || (shapes[name] = makeShape(name)); };

  // set stroke i to run from one point to another
  var put = function (s, i, x0, y0, z0, x1, y1, z1, w, a) {
    var k = i * 3;
    s.P[k] = (x0 + x1) / 2; s.P[k + 1] = (y0 + y1) / 2; s.P[k + 2] = (z0 + z1) / 2;
    s.Q[k] = (x1 - x0) / 2; s.Q[k + 1] = (y1 - y0) / 2; s.Q[k + 2] = (z1 - z0) / 2;
    s.W[i] = w; s.A[i] = a;
  };

  // walk the stored ridges and cut them into n strokes of equal length
  var ridges = null;
  var cutPrint = function (n) {
    if (!ridges) {
      ridges = DATA.print.map(function (p) {
        var x = 0, y = 0, out = [];
        for (var i = 0; i < p.length; i += 3) { x += p[i]; y += p[i + 1]; out.push([x / 1000, y / 1000, p[i + 2] * 0.0012]); }
        return out;
      });
    }
    var total = 0, i, j;
    for (i = 0; i < ridges.length; i++) for (j = 1; j < ridges[i].length; j++) total += Math.hypot(ridges[i][j][0] - ridges[i][j - 1][0], ridges[i][j][1] - ridges[i][j - 1][1]);
    var step = total / n, out = [], next = step / 2, run = 0;
    for (i = 0; i < ridges.length; i++) {
      var first = run, last = run;
      for (j = 1; j < ridges[i].length; j++) last += Math.hypot(ridges[i][j][0] - ridges[i][j - 1][0], ridges[i][j][1] - ridges[i][j - 1][1]);
      for (j = 1; j < ridges[i].length; j++) {
        var a = ridges[i][j - 1], b = ridges[i][j];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (out.length < n && next <= run + len) {
          var t = len ? (next - run) / len : 0;
          out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), len ? (b[0] - a[0]) / len : 1, len ? (b[1] - a[1]) / len : 0, mix(a[2], b[2], t) * (0.3 + 0.7 * smooth(0, 0.028, Math.min(next - first, last - next)))]);
          next += step;
        }
        run += len;
      }
    }
    while (out.length < n) out.push(out[out.length - 1]);
    out.half = step * 0.5;
    return out;
  };

  var lens = { x: 0, y: 0, on: 0, want: 0, angle: 0 };
  var ripple = { x: 0, y: 0, t: -99 };
  var press = { on: false, v: 0, go: null }; // a finger held on the print, 0 to 1
  var intro = still ? 1 : 0;

  var build = {
    /* The thumbprint: ridges on a shallow dome. A slow wave runs outward, the
       pointer reads the local ridge direction, and a press sends a ripple. */
    print: function (s) {
      var c = cutPrint(N), i;
      var r0 = new Float32Array(N);
      for (i = 0; i < N; i++) r0[i] = Math.hypot(c[i][0], c[i][1] - 0.06);
      s.box = [1.62, 2.06];
      s.rot = [0.1, -0.3, 0];
      s.touch = true;
      s.at = function (x, y) { // ridge direction near a point, in degrees
        var best = 9, k = -1;
        for (var j = 0; j < N; j += 2) { var d = Math.abs(c[j][0] - x) + Math.abs(c[j][1] - y); if (d < best) { best = d; k = j; } }
        if (best > 0.09) return null;
        var a = Math.round(Math.atan2(c[k][3], c[k][2]) * 180 / PI);
        return ((a % 180) + 180) % 180;
      };
      s.update = function (s, t) {
        var P = s.P, Q = s.Q, age = t - ripple.t, front = (1 - Math.pow(1 - intro, 1.7)) * 1.45;
        var ringOn = age > 0 && age < 2.6, fade = Math.exp(-age * 1.3), hl = c.half;
        for (var j = 0; j < N; j++) {
          var p = c[j], x = p[0], y = p[1], k = j * 3, r = r0[j];
          var wave = Math.sin(r * 10 - t * 1.2);
          var z = 0.36 * (1 - 0.8 * x * x - 0.62 * y * y) * (1 - 0.55 * press.v) + 0.012 * wave;
          var a = press.v > 0 ? smooth(0, 0.1, press.v * 1.3 - r) : 0, grow = 1 + 0.3 * a;
          if (lens.on > 0.01) {
            var lx = x - lens.x, ly = y - lens.y, q = Math.exp(-(lx * lx + ly * ly) / 0.03) * lens.on;
            z += 0.1 * q; a = Math.max(a, smooth(0.25, 0.6, q)); grow += 0.25 * q;
          }
          if (ringOn) {
            var d = Math.hypot(x - ripple.x, y - ripple.y) - age * 1.05;
            var g = Math.exp(-d * d / 0.012) * fade;
            z += 0.2 * g; a = Math.max(a, smooth(0.12, 0.5, g));
          }
          P[k] = x; P[k + 1] = y; P[k + 2] = z;
          Q[k] = p[2] * hl; Q[k + 1] = p[3] * hl; Q[k + 2] = -(0.576 * x * p[2] + 0.446 * y * p[3]) * hl;
          s.W[j] = p[4] * (1 + 0.12 * wave) * grow * (front > 1.4 ? 1 : smooth(0, 0.16, front - r));
          s.A[j] = a;
        }
      };
    },

    /* Aalborg: four speakers in one meeting. Lines swell when someone talks;
       accent where two people talk at once. */
    speech: function (s) {
      var S = 4, L = 9, M = Math.floor(N / (S * L)), SPAN = 2.5, PER = 9, RES = 1800;
      var amp = [], both = new Float32Array(RES), r = random(11), i, j, gate = [];
      for (i = 0; i < S; i++) { amp.push(new Float32Array(RES)); gate.push(new Float32Array(RES)); }
      var t = 0, who = 0;
      while (t < PER - 0.5) {
        var len = Math.min(0.55 + r() * 0.85, PER - t - 0.05);
        for (i = 0; i < RES; i++) { var u = i / RES * PER; gate[who][i] = Math.max(gate[who][i], smooth(t, t + 0.07, u) * (1 - smooth(t + len - 0.07, t + len, u))); }
        t += r() < 0.6 ? len - (0.2 + r() * 0.24) : len + 0.05;
        who = (who + 1 + Math.floor(r() * (S - 1))) % S;
      }
      for (i = 0; i < RES; i++) {
        var on = 0;
        for (j = 0; j < S; j++) if (gate[j][i] > 0.4) on++;
        both[i] = on > 1 ? 1 : 0;
        for (j = 0; j < S; j++) {
          var ph = i / RES * 2 * PI;
          var syl = Math.abs(0.6 * Math.sin(ph * (31 + j * 3) + j) + 0.4 * Math.sin(ph * (53 - j * 4) + 2 * j));
          amp[j][i] = gate[j][i] * (0.3 + 0.8 * syl);
        }
      }
      s.box = [2.5, 2.2];
      s.rot = [0.18, -0.34, 0];
      s.update = function (s, time) {
        var n = 0, off = time * 0.13;
        for (var a = 0; a < S; a++) {
          var row = 0.81 - a * 0.54;
          for (var l = 0; l < L; l++) {
            var ang = (l / (L - 1) - 0.5) * PI * 0.96, sy = Math.sin(ang) * 0.235, cz = Math.cos(ang) * 0.235;
            var px, py, pz;
            for (var m = 0; m <= M; m++) {
              var x = -SPAN / 2 + SPAN * m / M;
              var k = Math.floor((((x + 5 + off) % PER) / PER) * RES) % RES;
              var h = amp[a][k], y = row + sy * h, z = cz * h;
              if (m) put(s, n++, px, py, pz, x, y, z, 0.0085 * (l === 4 ? 1 : smooth(0, 0.08, h)) * smooth(0, 0.12, SPAN / 2 - Math.abs(x)), both[k] * (gate[a][k] > 0.25 ? 1 : 0));
              px = x; py = y; pz = z;
            }
          }
        }
        while (n < N) s.W[n++] = 0;
      };
    },

    /* nanoserve: one queue of requests, two schedulers, six slots each. Tubes
       are slots doing work; accent lines are slots waiting. */
    nanoserve: function (s) {
      var LANES = 12, L = 5, M = Math.floor(N / (LANES * L)), SPAN = 2.5, PER = 18, RES = 3600;
      var busy = [], r = random(5), queue = [], i, j;
      for (i = 0; i < 700; i++) queue.push(clamp(Math.exp(-0.95 + 0.72 * gauss(r)), 0.14, 1.7));
      for (i = 0; i < LANES; i++) busy.push(new Float32Array(RES));
      var paint = function (lane, a, b) {
        for (var q = Math.floor(a / PER * RES); q < Math.min(RES, b / PER * RES); q++) {
          var u = q / RES * PER;
          busy[lane][q] = Math.sqrt(smooth(a, a + 0.035, u) * (1 - smooth(b - 0.035, b, u)));
        }
      };
      var T = 0, q = 0;
      while (T < PER) { // static: nobody new until the whole batch is done
        var batch = queue.slice(q, q + 6), end = Math.min(PER, T + Math.max.apply(null, batch));
        q += 6;
        for (j = 0; j < 6; j++) paint(j, T, Math.min(end, T + batch[j]));
        T = end + 0.03;
      }
      var free = [0, 0, 0, 0, 0, 0];
      q = 0;
      while (Math.min.apply(null, free) < PER) { // continuous: a freed slot takes the next request
        j = free.indexOf(Math.min.apply(null, free));
        paint(6 + j, free[j], Math.min(PER, free[j] + queue[q]));
        free[j] += queue[q++] + 0.012;
      }
      s.box = [2.5, 2.2];
      s.rot = [0.22, -0.4, 0];
      s.update = function (s, time) {
        var n = 0, off = time * 0.16;
        for (var a = 0; a < LANES; a++) {
          var row = a < 6 ? 0.97 - a * 0.152 : -0.21 - (a - 6) * 0.152;
          for (var l = 0; l < L; l++) {
            var ang = (l / (L - 1) - 0.5) * PI * 0.8, sy = Math.sin(ang) * 0.058, cz = Math.cos(ang) * 0.058;
            var px, py, pz, pb;
            for (var m = 0; m <= M; m++) {
              var x = -SPAN / 2 + SPAN * m / M;
              var b = busy[a][Math.floor((((x + 5 + off) % PER) / PER) * RES) % RES];
              var y = row + sy * b, z = cz * b;
              if (m) {
                var wait = a < 6 && b < 0.05 && pb < 0.05;
                put(s, n++, px, py, pz, x, y, z, (wait ? (l === 2 ? 0.013 : 0) : 0.0105) * smooth(0, 0.12, SPAN / 2 - Math.abs(x)), wait ? 1 : 0);
              }
              px = x; py = y; pz = z; pb = b;
            }
          }
        }
        while (n < N) s.W[n++] = 0;
      };
    },

    /* Sextant: 1,451 source records on the left resolve into 1,187 entities on
       the right, about one line per seven. Accent traces a value back. */
    sextant: function (s) {
      var LN = 200, J = Math.floor(N / LN), r = random(8), i, j;
      var ent = [], merged = [], e = -1;
      var skip = {};
      for (i = 0; i < 37; i++) { var k = 1 + Math.floor((i + 0.2 + 0.6 * r()) * 198 / 37); while (skip[k] || skip[k - 1] || skip[k + 1]) k = (k + 1) % 199 + 1; skip[k] = 1; }
      for (i = 0; i < LN; i++) { if (!skip[i]) e++; else merged.push(e); ent.push(e); }
      var E = e + 1;
      for (i = 0; i < LN; i++) {
        var src = i % 3, rank = Math.floor(i / 3) / 66;
        var y0 = 0.98 - src * 0.7 - rank * 0.56, z0 = (src - 1) * 0.5, y1 = 0.98 - 1.96 * ent[i] / (E - 1);
        var px, py, pz;
        for (j = 0; j <= J; j++) {
          var u = j / J, v = smooth(0.06, 0.94, u);
          var x = -1.2 + 2.4 * u, y = mix(y0, y1, v), z = mix(z0, 0, v) + 0.16 * Math.sin(u * PI);
          if (j) put(s, i * J + j - 1, px, py, pz, x, y, z, 0.0042, 0);
          px = x; py = y; pz = z;
        }
      }
      for (i = LN * J; i < N; i++) s.W[i] = 0;
      s.box = [2.5, 2.15];
      s.rot = [0.1, -0.42, 0];
      s.update = function (s, t) {
        var beat = t / 3.1, pick = merged[(Math.floor(beat) * 7 + 3) % merged.length], f = beat % 1;
        var head = 1 - smooth(0.02, 0.5, f) * 1.1, out = smooth(0.86, 1, f);
        for (var a = 0; a < LN; a++) {
          var hit = ent[a] === pick;
          for (var b = 0; b < J; b++) {
            var on = hit ? smooth(head - 0.02, head + 0.02, (b + 0.5) / J) * (1 - out) : 0;
            s.A[a * J + b] = on;
            s.W[a * J + b] = 0.0042 + 0.013 * on;
          }
        }
      };
    },

    /* Legal audio: a transcript, sentence by sentence. The model can only return
       row numbers; the picked rows lift off the page word for word. */
    legal: function (s) {
      var R = 24, L = 5, M = Math.floor(N / (R * L)), r = random(31), words = [], i, j;
      var picks = [2, 7, 8, 14, 19];
      for (i = 0; i < R; i++) {
        var row = new Uint8Array(M), cell = 0, end = Math.floor(M * (i % 6 === 5 ? 0.35 + 0.2 * r() : 0.82 + 0.18 * r())), unit = M / 75;
        while (cell < end) { var w = Math.round((2 + r() * 7) * unit); for (j = cell; j < Math.min(end, cell + w); j++) row[j] = 1; cell += w + Math.max(1, Math.round(1.3 * unit)); }
        words.push(row);
      }
      s.box = [2.5, 2.25];
      s.rot = [0.1, 0.42, 0.02];
      s.update = function (s, t, hold) {
        var n = 0, X = 1.62, pitch = 0.086;
        for (var a = 0; a < R; a++) {
          var p = picks.indexOf(a), lift = p < 0 ? 0 : smooth(0.05 + p * 0.09, 0.3 + p * 0.09, hold);
          var y = 1 - pitch * (a + 0.5), z = lift * 0.5, dx = lift * 0.34;
          for (var l = 0; l < L; l++) {
            var yy = y + (l - 2) * 0.0115 * (1 + 0.25 * lift);
            for (var m = 0; m < M; m++) {
              var x = -X / 2 + X * m / M;
              put(s, n++, x + dx, yy, z, x + X / M * 0.94 + dx, yy, z, words[a][m] ? 0.0062 * (1 + 0.5 * lift) : 0, lift);
            }
          }
        }
        while (n < N) s.W[n++] = 0;
      };
    },

    /* Company Hub: every company on the site as a pile of its listings, heights
       to scale. Accent is the share rated hard. */
    hub: function (s) {
      var C = DATA.companies, total = 0, i, j, k;
      for (i = 0; i < C.length; i++) total += C[i][0] + C[i][1] + C[i][2];
      var piles = C.map(function (c) { var q = c[0] + c[1] + c[2]; return { n: Math.max(1, Math.round(q / total * N)), hard: c[2] / Math.max(1, q) }; });
      var sum = piles.reduce(function (a, p) { return a + p.n; }, 0);
      for (i = 0; sum !== N; i = (i + 1) % 24) { var d = sum > N ? -1 : 1; piles[i].n += d; sum += d; }
      var seat = [], taken = {}, unit = 1.42 / piles[0].n, rs = random(19);
      for (i = 0; i < 26; i++) { k = Math.min(C.length - 1, [9, 60, 104, 40, 150][i] || 175 + Math.floor(rs() * 440)); while (taken[k]) k++; seat[i] = k; taken[k] = 1; }
      for (i = 26, k = 0; i < C.length; i++) { while (taken[k]) k++; seat[i] = k; taken[k] = 1; }
      var X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), n = 0;
      for (i = 0; i < piles.length; i++) {
        var rad = 1.2 * Math.sqrt((seat[i] + 0.5) / C.length), th = seat[i] * 2.399963;
        for (j = 0; j < piles[i].n; j++) {
          X[n] = rad * Math.cos(th); Z[n] = rad * Math.sin(th); Y[n] = j * unit;
          s.A[n] = piles[i].n > 1 ? ((j + 0.5) / piles[i].n > 1 - piles[i].hard ? 1 : 0) : (piles[i].hard > 0.5 ? 1 : 0);
          n++;
        }
      }
      s.box = [2.78, 2.3];
      s.update = function (s, t, hold) {
        var up = 0.12 + 0.88 * smooth(0, 0.45, hold), a = 0.5 + t * 0.09, ca = Math.cos(a), sa = Math.sin(a), tilt = 0.5, ct = Math.cos(tilt), st = Math.sin(tilt);
        for (var i = 0; i < N; i++) {
          var x = X[i] * ca - Z[i] * sa, z = X[i] * sa + Z[i] * ca, y = Y[i] * up;
          s.P[i * 3] = x; s.P[i * 3 + 1] = y * ct + z * -st - 0.36; s.P[i * 3 + 2] = y * st + z * ct;
          s.Q[i * 3] = 0.024; s.Q[i * 3 + 1] = 0; s.Q[i * 3 + 2] = 0;
          s.W[i] = 0.0062;
        }
      };
    },

    /* ST-BEMD: the print split into layers, finest at the top, slowest trend at
       the bottom. Accent ellipses are the averaging window. */
    stbemd: function (s) {
      var n1 = Math.floor(N * 0.62), n2 = Math.floor(N * 0.2), n4 = 288, n3 = N - n1 - n2 - n4;
      var c = cutPrint(n1), i, j, k;
      var base = new Float32Array(N), X = s.P, Q = s.Q, layer = new Uint8Array(N);
      for (i = 0; i < n1; i++) { put(s, i, c[i][0] - c[i][2] * c.half, c[i][1] - c[i][3] * c.half, 0, c[i][0] + c[i][2] * c.half, c[i][1] + c[i][3] * c.half, 0, c[i][4] * 0.92, 0); layer[i] = 0; }
      var RINGS = 9, per = Math.floor(n2 / RINGS), n = n1;
      var edge = function (th, q) { var cs = Math.cos(th), sn = Math.sin(th), e = Math.pow(Math.pow(Math.abs(cs), 2.35) + Math.pow(Math.abs(sn), 2.35), -1 / 2.35); var wob = 1 + 0.05 * Math.sin(3 * th + q * 5) * (1 - q * 0.5); return [cs * e * 0.7 * q * wob, sn * e * 0.94 * q * wob]; };
      for (k = 0; k < RINGS; k++) for (j = 0; j < per; j++, n++) {
        var q = (k + 0.6) / (RINGS - 0.4), a = edge(j / per * 2 * PI, q), b = edge((j + 1) / per * 2 * PI, q);
        put(s, n, a[0], a[1], 0, b[0], b[1], 0, 0.012, 0); layer[n] = 1;
      }
      while (n < n1 + n2) { s.W[n] = 0; layer[n++] = 1; }
      var G = 11, seg = Math.floor(n3 / (2 * G)), trend = function (x, y) { return 0.17 * Math.cos(x * 2.1 + 0.3) * Math.cos(y * 1.5 - 0.2) - 0.08; };
      for (k = 0; k < 2 * G; k++) {
        var o = (k % G) / (G - 1) * 1.84 - 0.92, lim;
        for (j = 0; j < seg; j++, n++) {
          var u0 = j / seg * 2 - 1, u1 = (j + 1) / seg * 2 - 1, ax, ay, bx, by;
          if (k < G) { lim = 0.7 * Math.pow(1 - Math.pow(Math.abs(o), 2.35), 1 / 2.35); ax = u0 * lim; bx = u1 * lim; ay = by = o * 0.94; }
          else { lim = 0.94 * Math.pow(1 - Math.pow(Math.abs(o), 2.35), 1 / 2.35); ay = u0 * lim; by = u1 * lim; ax = bx = o * 0.7; }
          put(s, n, ax, ay, trend(ax, ay), bx, by, trend(bx, by), 0.0065, 0); layer[n] = 2;
        }
      }
      while (n < n1 + n2 + n3) { s.W[n] = 0; layer[n++] = 2; }
      var want = [[0.02, 0.62], [-0.36, 0.3], [0.38, 0.24], [0.18, -0.04], [-0.3, -0.22], [0.42, -0.36], [-0.06, -0.52], [-0.42, -0.6]];
      for (k = 0; k < 8; k++) {
        var best = 9, w = 0;
        for (i = 0; i < n1; i++) { var d = Math.hypot(c[i][0] - want[k][0], c[i][1] - want[k][1]); if (d < best) { best = d; w = i; } }
        var tx = c[w][2], ty = c[w][3], cx = c[w][0], cy = c[w][1];
        for (j = 0; j < 36; j++, n++) {
          var t0 = j / 36 * 2 * PI, t1 = (j + 1) / 36 * 2 * PI, A = 0.125, B = 0.048;
          put(s, n, cx + tx * A * Math.cos(t0) - ty * B * Math.sin(t0), cy + ty * A * Math.cos(t0) + tx * B * Math.sin(t0), 0,
            cx + tx * A * Math.cos(t1) - ty * B * Math.sin(t1), cy + ty * A * Math.cos(t1) + tx * B * Math.sin(t1), 0, 0.013, 1);
          layer[n] = 3;
        }
      }
      for (i = 0; i < N; i++) base[i] = X[i * 3 + 2];
      var w1 = s.W.slice(0, n1);
      s.box = [1.9, 2.8];
      s.update = function (s, t, hold) {
        var open = smooth(0.02, 0.5, hold), gap = 0.92 * open;
        s.rot = [mix(-0.25, -1.0, open), 0, mix(0, 0.42, open) + 0.05 * Math.sin(t * 0.35)];
        for (var i = 0; i < N; i++) {
          var l = layer[i];
          if (i < n1) s.W[i] = w1[i] * (1 - 0.56 * open);
          X[i * 3 + 2] = base[i] * (0.2 + 0.8 * open) + (l === 0 ? gap : l === 3 ? gap + 0.05 * open : l === 1 ? 0 : -gap);
        }
      };
    },

    /* A plain rule: every stroke lies down on one line. */
    rule: function (s) {
      for (var i = 0; i < N; i++) put(s, i, -1 + 2 * i / N, 0, 0, -1 + 2 * (i + 1.6) / N, 0, 0, 0, 0);
      s.box = [2, 0];
      s.px = 2;
    }
  };
  build.sign = function (s) { build.print(s); s.rot = [0.05, 0.22, -0.16]; };

  /* ---------- projection: shape units to CSS pixels ---------- */
  var newScreen = function () { return new Float32Array(N * 7); }; // x, y, dx, dy, width, accent, opacity
  var tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  var CAM = 4.4;
  var project = function (s, rect, t, hold, out) {
    if (s.update) s.update(s, t, hold);
    var S = Math.min(rect.width / s.box[0], s.box[1] ? rect.height / s.box[1] : Infinity);
    var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    s.view = { cx: cx, cy: cy, S: S };
    var rx = s.rot[0] + tilt.y * 0.16, ry = s.rot[1] + tilt.x * 0.24 + (still || s.px ? 0 : 0.05 * Math.sin(t * 0.4)), rz = s.rot[2];
    if (s.px) { rx = ry = 0; }
    var a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    // R = Rx * Ry * Rz
    var m0 = c * e, m1 = -c * f, m2 = d;
    var m3 = a * f + b * d * e, m4 = a * e - b * d * f, m5 = -b * c;
    var m6 = b * f - a * d * e, m7 = b * e + a * d * f, m8 = a * c;
    var P = s.P, Q = s.Q;
    for (var i = 0, k = 0, o = 0; i < N; i++, k += 3, o += 7) {
      var w = s.W[i], px = P[k], py = P[k + 1], pz = P[k + 2], qx = Q[k], qy = Q[k + 1], qz = Q[k + 2];
      var X = m0 * px + m1 * py + m2 * pz, Y = m3 * px + m4 * py + m5 * pz, Z = m6 * px + m7 * py + m8 * pz;
      var U = m0 * qx + m1 * qy + m2 * qz, V = m3 * qx + m4 * qy + m5 * qz, T = m6 * qx + m7 * qy + m8 * qz;
      var k0 = CAM / (CAM - Z + T), k1 = CAM / (CAM - Z - T);
      var x0 = (X - U) * k0, y0 = (Y - V) * k0, x1 = (X + U) * k1, y1 = (Y + V) * k1;
      out[o] = cx + (x0 + x1) * 0.5 * S;
      out[o + 1] = cy - (y0 + y1) * 0.5 * S;
      out[o + 2] = (x1 - x0) * 0.5 * S;
      out[o + 3] = -(y1 - y0) * 0.5 * S;
      out[o + 4] = s.px ? s.px : w * S * (k0 + k1) * 0.5;
      out[o + 5] = s.A[i];
      out[o + 6] = 1;
    }
  };

  /* ---------- blending two projected shapes ---------- */
  var delay = new Float32Array(N), sway = new Float32Array(N), rnd = random(77);
  for (var i0 = 0; i0 < N; i0++) { delay[i0] = 0.62 * i0 / N + 0.38 * rnd(); sway[i0] = rnd() * 2 - 1; }
  var bufA = newScreen(), bufB = newScreen(), bufOut = newScreen();
  var SPREAD = 0.55;
  var blend = function (sa, sb, t, H) {
    var oa = sa.order, ob = sb.order, narrow = CW < 821 || CW < CH, quiet = narrow ? 0.86 : 0.64, snap = narrow ? 3.6 : 1.5;
    for (var i = 0, o = 0; i < N; i++, o += 7) {
      var a = oa[i] * 7, b = ob[i] * 7;
      var e = clamp((t - delay[i] * SPREAD) / (1 - SPREAD), 0, 1);
      e = e * e * e * (e * (e * 6 - 15) + 10);
      var ax = bufA[a], ay = bufA[a + 1], bx = bufB[b], by = bufB[b + 1];
      var dx = bufB[b + 2], dy = bufB[b + 3], cx = bufA[a + 2], cy = bufA[a + 3];
      if (cx * dx + cy * dy < 0) { dx = -dx; dy = -dy; }
      var mid = Math.sin(e * PI), bow = mid * sway[i] * H * 0.09, vx = bx - ax, vy = by - ay, vl = Math.hypot(vx, vy) || 1;
      bufOut[o] = mix(ax, bx, e) - vy / vl * bow;
      bufOut[o + 1] = mix(ay, by, e) + vx / vl * bow;
      // in flight a stroke turns to face where it is going
      var fl = mid * 5, s = vx * dx + vy * dy < 0 ? -1 : 1;
      bufOut[o + 2] = mix(cx, dx, e) + s * vx / vl * fl;
      bufOut[o + 3] = mix(cy, dy, e) + s * vy / vl * fl;
      bufOut[o + 4] = mix(mix(bufA[a + 4], bufB[b + 4], e), 1.5, mid * 0.75);
      bufOut[o + 5] = mix(bufA[a + 5], bufB[b + 5], e);
      bufOut[o + 6] = 1 - quiet * Math.min(1, mid * snap);
    }
    return bufOut;
  };

  /* ---------- drawing ---------- */
  var canvas = document.createElement("canvas");
  canvas.className = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var CW = 0, CH = 0, dpr = 1, maxDpr = 2;
  var colors = {};
  var rgb = function (v) {
    v = v.trim().replace("#", "");
    if (v.length === 3) v = v.replace(/./g, "$&$&");
    var n = parseInt(v, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };
  var readColors = function () {
    var cs = getComputedStyle(root);
    colors.stroke = rgb(cs.getPropertyValue("--stroke"));
    colors.strokeInk = rgb(cs.getPropertyValue("--stroke-on-ink"));
    colors.accent = rgb(cs.getPropertyValue("--accent"));
    colors.accentInk = rgb(cs.getPropertyValue("--accent-on-ink"));
    neon = root.getAttribute("data-theme") === "dark";
  };
  // stroke direction to colour, for the black theme: along, rising, upright, falling
  var RING = [[0.85, 0.9, 1], [0.25, 0.68, 1], [0.5, 0.3, 1], [1, 0.36, 0.62]];
  var neon = false, flash = 0, lamp = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };

  var VS = "#version 300 es\nin vec2 c;in vec4 s;in vec3 w;uniform vec2 r;uniform float d,q,g,f;uniform vec4 m;uniform vec3 n0[4];out vec2 l;flat out vec4 v;flat out vec3 u;" +
    "void main(){float n=length(s.zw);vec2 t=n>1e-4?s.zw/n:vec2(1.,0.);float h=max(w.x*.5,.4/d);float p=1./d;" +
    "l=vec2(c.x*(g>0.?n:n+.35*p),c.y*(h+p+g));v=vec4(n,h,w.yz);if(w.x<.03||(q<1.5&&(w.y>.5)!=(q>.5))){gl_Position=vec4(2.,2.,0.,1.);return;}" +
    "vec2 z=s.xy+t*l.x+vec2(-t.y,t.x)*l.y;gl_Position=vec4(z.x/r.x*2.-1.,1.-z.y/r.y*2.,0.,1.);" +
    "float a=fract(-atan(t.y,t.x)/3.14159265+m.w)*4.;int i=int(a);u=mix(n0[i&3],n0[(i+1)&3],fract(a));" + // the ring of colours
    "vec2 k=s.xy-m.xy;u*=mix(.95,.68+.56*exp(-dot(k,k)/9e4),m.z)*(1.+f);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 l;flat in vec4 v;flat in vec3 u;uniform vec2 r;uniform float d,g,e0;uniform vec4 b;" +
    "uniform vec3 k0,k1,a0,a1;out vec4 o;void main(){float e=abs(l.y)-v.y;" +
    "if(g>0.){float x=max(e,0.)/g;o=vec4(mix(u,a1,clamp(v.z,0.,1.))*v.w*.13*exp(-4.*x*x)*(1.-x),0.);return;}" + // the halo only adds light
    "float a=clamp(.5-e*d,0.,1.);if(a<=0.)discard;a*=v.w;float y=r.y-gl_FragCoord.y/d;" +
    "bool i=(y>b.x&&y<b.y)||(y>b.z&&y<b.w);vec3 k=mix(mix(i?k1:k0,min(u+.12,1.),e0),i?a1:a0,clamp(v.z,0.,1.));o=vec4(k*a,a);}";

  var gl = null, loc = null, ibuf = null, ctx2d = null;
  var initGL = function () {
    gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: !/[?&]softgl/.test(location.search) });
    if (!gl) return false;
    var sh = function (type, src) { var x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("field: shader failed", gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    loc = {};
    ["r", "d", "q", "g", "f", "m", "n0", "e0", "b", "k0", "k1", "a0", "a1"].forEach(function (u) { loc[u] = gl.getUniformLocation(pr, u); });
    var quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var c = gl.getAttribLocation(pr, "c"), s = gl.getAttribLocation(pr, "s"), w = gl.getAttribLocation(pr, "w");
    gl.enableVertexAttribArray(c);
    gl.vertexAttribPointer(c, 2, gl.FLOAT, false, 0, 0);
    ibuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
    gl.bufferData(gl.ARRAY_BUFFER, N * 28, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(s);
    gl.vertexAttribPointer(s, 4, gl.FLOAT, false, 28, 0);
    gl.vertexAttribDivisor(s, 1);
    gl.enableVertexAttribArray(w);
    gl.vertexAttribPointer(w, 3, gl.FLOAT, false, 28, 16);
    gl.vertexAttribDivisor(w, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  };

  var inkEls = Array.prototype.slice.call(document.querySelectorAll("[data-ink]"));
  var bands = [-9e4, -9e4, -9e4, -9e4];
  var draw = function (buf) {
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!buf) return;
      gl.uniform2f(loc.r, CW, CH);
      gl.uniform1f(loc.d, dpr);
      gl.uniform4fv(loc.b, bands);
      gl.uniform3fv(loc.k0, colors.stroke);
      gl.uniform3fv(loc.k1, colors.strokeInk);
      gl.uniform3fv(loc.a0, colors.accent);
      gl.uniform3fv(loc.a1, colors.accentInk);
      gl.uniform1f(loc.e0, neon ? 1 : 0);
      gl.uniform1f(loc.f, flash);
      gl.uniform4f(loc.m, lamp.x, lamp.y, lamp.on, tilt.x * 0.07 - tilt.y * 0.04 + (still ? 0 : 0.025 * Math.sin(lastT * 0.35))); // the colours slide a little, like foil
      gl.uniform3fv(loc.n0, RING[0].concat(RING[1], RING[2], RING[3]));
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf);
      if (neon && glow) {
        gl.uniform1f(loc.g, 13 + 26 * flash);
        gl.uniform1f(loc.q, 2);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      }
      gl.uniform1f(loc.g, 0);
      for (var pass = 0; pass < 2; pass++) { // marked strokes go on top
        gl.uniform1f(loc.q, pass);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      }
      return;
    }
    var c = ctx2d;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, CW, CH);
    if (!buf) return;
    c.lineCap = "butt";
    var css = function (v) { return "rgb(" + v.map(function (x) { return Math.round(x * 255); }).join(",") + ")"; };
    var pal = [css(colors.stroke), css(colors.accent), css(colors.strokeInk), css(colors.accentInk)], ring = [];
    if (neon) for (var h = 0; h < 24; h++) {
      var from = RING[Math.floor(h / 6)], to = RING[(Math.floor(h / 6) + 1) % 4];
      ring.push(css(from.map(function (x, j) { return mix(x, to[j], (h % 6) / 6); })));
    }
    for (var top = 0; top < 2; top++) for (var i = 0; i < N * 7; i += 7) {
      if (buf[i + 4] < 0.03 || (buf[i + 5] > 0.5) !== (top === 1)) continue;
      var y = buf[i + 1], ink = (y > bands[0] && y < bands[1]) || (y > bands[2] && y < bands[3]);
      var l = Math.hypot(buf[i + 2], buf[i + 3]) || 1, e = 1 + 0.4 / l; // a hair longer, so joins close
      c.globalAlpha = buf[i + 6];
      c.strokeStyle = neon && !top ? ring[((Math.round(-Math.atan2(buf[i + 3], buf[i + 2]) / PI * 24) % 24) + 24) % 24] : pal[(ink ? 2 : 0) + top];
      c.lineWidth = Math.max(0.6, buf[i + 4]);
      c.beginPath();
      c.moveTo(buf[i] - buf[i + 2] * e, y - buf[i + 3] * e);
      c.lineTo(buf[i] + buf[i + 2] * e, y + buf[i + 3] * e);
      c.stroke();
    }
    c.globalAlpha = 1;
  };

  var resize = function () {
    CW = canvas.clientWidth; CH = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.round(CW * dpr);
    canvas.height = Math.round(CH * dpr);
  };

  /* ---------- which shape, and how far along ---------- */
  var stages = slots.map(function (el) {
    var pin = el.closest("[data-pin]");
    return { el: el, name: el.getAttribute("data-form"), pin: pin, free: !pin, hold: 0.85 };
  });
  var pos = -1; // continuous position along the stages
  var measure = function () {
    var H = window.innerHeight, target = 0, i;
    for (i = 0; i < stages.length; i++) {
      var st = stages[i];
      st.rect = st.el.getBoundingClientRect();
      if (st.pin) {
        var p = st.pin.getBoundingClientRect(), extra = p.height - H;
        st.free = extra < 40; // not pinned at this screen size
        st.hold = still || st.free ? 0.85 : clamp(-p.top / extra, 0, 1);
      }
    }
    for (i = 1; i < stages.length; i++) {
      var c = stages[i].rect.top + Math.min(stages[i].rect.height, H) / 2;
      var end = (!stages[i].free ? 0.56 : stages[i].pin ? 0.92 : 0.72) * H; // the last drawing must be finished by the time the page runs out
      if (i === stages.length - 1) end = Math.min(1.1 * H, Math.max(end, c - (root.scrollHeight - H - window.scrollY) + 0.26 * H));
      target += clamp((1.28 * H - c) / (1.28 * H - end), 0, 1);
      if (c > 1.28 * H) break;
    }
    for (i = 0; i < 2; i++) {
      var r = inkEls[i] && inkEls[i].getBoundingClientRect();
      bands[i * 2] = r ? r.top : -9e4; bands[i * 2 + 1] = r ? r.bottom : -9e4;
    }
    return target;
  };

  var onScreen = function (st) { return st.rect.width > 0 && st.rect.bottom > -CH * 0.25 && st.rect.top < CH * 1.25; };
  var t0 = performance.now(), lastT = 0, raf = 0, cleared = false, slow = 0, tired = false, glow = true;

  var frame = function (now) {
    raf = 0;
    var time = still ? 2.2 : (now - t0) / 1000, dt = clamp(time - lastT, 0, 0.6);
    lastT = time;
    if (intro < 1) intro = Math.min(1, intro + dt / 1.9);
    tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 5));
    tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 5));
    lens.on += (lens.want - lens.on) * (1 - Math.exp(-dt * 9));
    lamp.on += (lamp.want - lamp.on) * (1 - Math.exp(-dt * 3));
    lamp.x += (lamp.tx - lamp.x) * (1 - Math.exp(-dt * 7));
    lamp.y += (lamp.ty - lamp.y) * (1 - Math.exp(-dt * 7));
    flash = flash < 0.004 ? 0 : flash * Math.exp(-dt * 2.6);
    press.v = clamp(press.v + (press.on ? dt / 0.75 : -dt / 0.3), 0, 1);
    if (press.on && press.v >= 1) { press.on = false; press.go(); }

    var target = measure();
    if (pos < 0 || still) pos = still ? Math.round(target) : target;
    if (Math.abs(target - pos) > 1.4) pos = target + (target > pos ? -1 : 1);
    pos += (target - pos) * (1 - Math.exp(-dt * 8));
    if (Math.abs(target - pos) < 0.0008) pos = target;
    if (still) pos = Math.round(target);

    var k = Math.min(Math.floor(pos), stages.length - 1), f = pos - k, A = stages[k], B = stages[Math.min(k + 1, stages.length - 1)];
    if (onScreen(A) || (f > 0 && onScreen(B))) {
      cleared = false;
      var sa = getShape(A.name);
      project(sa, A.rect, time, A.hold, bufA);
      if (f > 0.001 && B !== A) {
        var sb = getShape(B.name);
        project(sb, B.rect, time, B.hold, bufB);
        draw(blend(sa, sb, f, CH));
      } else draw(bufA);
      root.setAttribute("data-shape", (f > 0.5 ? B : A).name);
    } else if (!cleared) { cleared = true; draw(null); }

    // Machines that cannot keep up first lose the halo, then get 1x pixels, then a
    // drawing that only moves when the page does.
    if (!still && dt > 0.034) slow += dt > 0.1 ? 4 : 1; else if (slow > 0) slow -= 0.5;
    if (slow > 45 && !tired) { slow = 0; if (neon && glow) glow = false; else if (maxDpr > 1) { maxDpr = 1; resize(); } else tired = true; }
    if (document.hidden) return;
    if (!still && (!tired || intro < 1 || pos !== target)) raf = requestAnimationFrame(frame);
  };
  var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };

  /* ---------- start ---------- */
  var start = function () {
    readColors();
    if (!initGL()) {
      gl = null;
      var fresh = canvas.cloneNode(false); // a canvas keeps the first context type it was asked for
      canvas.replaceWith(fresh);
      canvas = fresh;
      ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;
      maxDpr = 1.5;
    }
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; });
    canvas.addEventListener("webglcontextrestored", function () { initGL(); kick(); });
    resize();
    if (neon && !still) flash = 1.2;
    root.classList.add("has-field");
    kick();
    // build the shapes further down the page while nothing else is happening
    var todo = stages.map(function (s) { return s.name; });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 120); };
    (function next() { idle(function () { var n = todo.shift(); if (n) { getShape(n); next(); } }); })();
  };

  var rT;
  window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(function () { resize(); kick(); }, 80); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { lastT = (performance.now() - t0) / 1000; kick(); } });
  window.addEventListener("themechange", function () { readColors(); flash = neon && !still ? 1 : 0; kick(); });

  // lights.js asks where the thumbprint is, so the theme change can grow out of it
  window.FIELD = {
    print: function () {
      for (var i = 0; i < stages.length; i++) {
        var st = stages[i], s = shapes[st.name];
        if (!s || !s.touch || !s.view || root.getAttribute("data-shape") !== st.name) continue;
        var r = st.el.getBoundingClientRect();
        if (r.bottom > 80 && r.top < window.innerHeight - 80 && Math.abs(pos - i) < 0.06) return { x: s.view.cx, y: s.view.cy, S: s.view.S, rot: s.rot };
      }
      return null;
    }
  };
  window.addEventListener("scroll", kick, { passive: true });
  stillQuery.addEventListener("change", function () { still = stillQuery.matches; intro = 1; kick(); });

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    tilt.tx = e.clientX / window.innerWidth * 2 - 1;
    tilt.ty = e.clientY / window.innerHeight * 2 - 1;
    if (!lamp.want) { lamp.x = e.clientX; lamp.y = e.clientY; }
    lamp.tx = e.clientX; lamp.ty = e.clientY; lamp.want = 1;
  }, { passive: true });
  root.addEventListener("pointerleave", function () { lamp.want = 0; });

  // the print answers to the pointer
  stages.forEach(function (st) {
    if (st.name !== "print" && st.name !== "sign") return;
    var fig = st.el.closest("figure"), out = fig && fig.querySelector("[data-angle]"), idleText = out ? out.textContent : "";
    var local = function (e) {
      var s = getShape(st.name);
      if (!s.view) return null;
      return { x: (e.clientX - s.view.cx) / s.view.S / 1.07 , y: (s.view.cy - e.clientY) / s.view.S / 1.07 };
    };
    st.el.addEventListener("pointermove", function (e) {
      var p = local(e);
      if (!p) return;
      lens.x = p.x; lens.y = p.y; lens.want = 1;
      var a = getShape(st.name).at(p.x, p.y);
      if (out) out.textContent = a === null ? idleText : "Ridge direction here: " + a + "°";
      if (still) { lens.on = 1; kick(); }
    });
    // A tap sends a ripple. Holding, as on a phone's reader, switches the lights.
    var go = function () { if (out) out.textContent = idleText; window.dispatchEvent(new Event("lights")); }, timer = 0;
    st.el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      if (still) { timer = setTimeout(go, 750); return; }
      press.on = true; press.go = go;
    });
    var up = function (e) {
      clearTimeout(timer);
      var p = press.on && e.type === "pointerup" && local(e);
      press.on = false;
      if (p) { ripple.x = p.x; ripple.y = p.y; ripple.t = (performance.now() - t0) / 1000; }
    };
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (n) { st.el.addEventListener(n, up); });
    st.el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    var leave = function () { lens.want = 0; if (still) { lens.on = 0; kick(); } if (out) out.textContent = idleText; };
    st.el.addEventListener("pointerleave", leave);
    st.el.addEventListener("pointercancel", leave);
  });

  start();
})();
